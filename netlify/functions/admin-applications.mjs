/**
 * Netlify Function (v2): Admin / Editor Applications
 * Endpoints:
 *   GET   /api/admin-applications      (?mine=1 [member] | all [admin])
 *   POST  /api/admin-applications      (authenticated member)
 *   PATCH /api/admin-applications/:id  (admin only: approve -> grants "admin" role in Identity)
 */
import { getUser, admin } from '@netlify/identity';
import { getDatabase } from '@netlify/database';

function isAdminUser(user) {
  if (!user) return false;
  const roles = Array.isArray(user.roles) ? user.roles : [];
  if (roles.includes('admin')) return true;
  const owner = String(
    (typeof Netlify !== 'undefined' && Netlify.env && Netlify.env.get('ADMIN_EMAIL')) || ''
  )
    .trim()
    .toLowerCase();
  return Boolean(owner && user.email && user.email.trim().toLowerCase() === owner);
}

async function ensureSchema(db) {
  await db.sql`
    CREATE TABLE IF NOT EXISTS admin_applications (
      id BIGSERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      user_name TEXT NOT NULL,
      favorite_region TEXT DEFAULT '',
      experience TEXT NOT NULL,
      motivation TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note TEXT DEFAULT '',
      reviewed_by TEXT DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reviewed_at TIMESTAMPTZ
    )
  `;
}

export default async (req, context) => {
  const db = getDatabase();
  const url = new URL(req.url);

  try {
    await ensureSchema(db);
  } catch (err) {
    return Response.json(
      { error: 'Veritabanı bağlantısı kurulamadı.', detail: err && err.message },
      { status: 503 }
    );
  }

  const user = await getUser().catch(() => null);
  if (!user) {
    return Response.json({ error: 'Bu işlem için giriş yapmanız gerekiyor.' }, { status: 401 });
  }

  if (req.method === 'GET') {
    const mine = url.searchParams.get('mine') === '1';
    if (mine) {
      const rows = await db.sql`
        SELECT id, favorite_region, experience, motivation, status, admin_note, created_at, reviewed_at
        FROM admin_applications
        WHERE user_id = ${user.id}
        ORDER BY created_at DESC
        LIMIT 10
      `;
      return Response.json({ items: rows });
    }

    if (!isAdminUser(user)) {
      return Response.json({ error: 'Admin yetkisi gerekiyor.' }, { status: 403 });
    }

    const rows = await db.sql`
      SELECT id, user_id, user_email, user_name, favorite_region, experience, motivation,
             status, admin_note, reviewed_by, created_at, reviewed_at
      FROM admin_applications
      ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
      LIMIT 100
    `;
    return Response.json({ items: rows });
  }

  if (req.method === 'POST') {
    if (isAdminUser(user)) {
      return Response.json({ error: 'Zaten yönetici yetkisine sahipsiniz.' }, { status: 400 });
    }

    const existing = await db.sql`
      SELECT id FROM admin_applications
      WHERE user_id = ${user.id} AND status = 'pending'
      LIMIT 1
    `;
    if (existing.length > 0) {
      return Response.json(
        { error: 'Halihazırda incelemede olan bir yönetici başvurunuz bulunuyor.' },
        { status: 409 }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch (_) {
      return Response.json({ error: 'Geçersiz istek.' }, { status: 400 });
    }

    const favoriteRegion = String(body.favorite_region || '').trim().slice(0, 80);
    const experience = String(body.experience || '').trim().slice(0, 1000);
    const motivation = String(body.motivation || '').trim().slice(0, 1500);

    if (experience.length < 10 || motivation.length < 15) {
      return Response.json(
        { error: 'Lütfen deneyiminizi (en az 10 karakter) ve motivasyonunuzu (en az 15 karakter) açıklayın.' },
        { status: 400 }
      );
    }

    const userName = (user.user_metadata && user.user_metadata.full_name) || user.email.split('@')[0];

    const inserted = await db.sql`
      INSERT INTO admin_applications (
        user_id, user_email, user_name, favorite_region, experience, motivation
      ) VALUES (
        ${user.id}, ${user.email}, ${userName}, ${favoriteRegion}, ${experience}, ${motivation}
      )
      RETURNING id, status, created_at
    `;

    return Response.json({ ok: true, item: inserted[0] }, { status: 201 });
  }

  if (req.method === 'PATCH') {
    if (!isAdminUser(user)) {
      return Response.json({ error: 'Admin yetkisi gerekiyor.' }, { status: 403 });
    }

    const id = Number(context.params && context.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ error: 'Geçersiz başvuru ID.' }, { status: 400 });
    }

    let body = {};
    try {
      body = await req.json();
    } catch (_) {
      return Response.json({ error: 'Geçersiz JSON.' }, { status: 400 });
    }

    const status = String(body.status || '').trim();
    if (!['approved', 'rejected'].includes(status)) {
      return Response.json({ error: 'Geçersiz durum.' }, { status: 400 });
    }
    const adminNote = String(body.admin_note || '').trim().slice(0, 500);

    const updated = await db.sql`
      UPDATE admin_applications
      SET status = ${status},
          admin_note = ${adminNote},
          reviewed_by = ${user.email},
          reviewed_at = NOW()
      WHERE id = ${id}
      RETURNING id, user_id, user_email, status, admin_note, reviewed_by, reviewed_at
    `;

    if (!updated.length) {
      return Response.json({ error: 'Başvuru bulunamadı.' }, { status: 404 });
    }

    let rolePromoted = false;
    if (status === 'approved' && updated[0].user_id) {
      try {
        await admin.updateUser(updated[0].user_id, {
          app_metadata: { roles: ['member', 'admin'] }
        });
        rolePromoted = true;
      } catch (_) {
        rolePromoted = false;
      }
    }

    return Response.json({ ok: true, item: updated[0], rolePromoted });
  }

  return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
};

export const config = {
  path: ['/api/admin-applications', '/api/admin-applications/:id']
};
