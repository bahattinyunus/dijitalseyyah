/**
 * Netlify Function (v2): Open-Source Style Contribution Requests (Add / Edit)
 * Endpoints:
 *   GET   /api/contributions         (public approved | ?mine=1 | ?all=1 [admin])
 *   POST  /api/contributions         (authenticated member)
 *   PATCH /api/contributions/:id     (admin only: approve / reject)
 */
import { getUser } from '@netlify/identity';
import { getDatabase } from '@netlify/database';

const ALLOWED_TYPES = new Set([
  'add_place',
  'edit_province',
  'add_cuisine',
  'add_library',
  'add_quote',
  'other'
]);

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
    CREATE TABLE IF NOT EXISTS contribution_requests (
      id BIGSERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      user_name TEXT NOT NULL,
      request_type TEXT NOT NULL,
      province_key TEXT NOT NULL,
      province_name TEXT NOT NULL,
      title TEXT NOT NULL,
      details TEXT NOT NULL,
      source_url TEXT DEFAULT '',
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

  if (req.method === 'GET') {
    const mine = url.searchParams.get('mine') === '1';
    const all = url.searchParams.get('all') === '1';
    const statusFilter = String(url.searchParams.get('status') || '').trim();

    if (mine) {
      const user = await getUser().catch(() => null);
      if (!user) return Response.json({ error: 'Giriş yapmanız gerekiyor.' }, { status: 401 });
      const rows = await db.sql`
        SELECT id, request_type, province_key, province_name, title, details, source_url,
               status, admin_note, created_at, reviewed_at
        FROM contribution_requests
        WHERE user_id = ${user.id}
        ORDER BY created_at DESC
        LIMIT 50
      `;
      return Response.json({ items: rows });
    }

    if (all) {
      const user = await getUser().catch(() => null);
      if (!user) return Response.json({ error: 'Yönetici girişi gerekiyor.' }, { status: 401 });
      if (!isAdminUser(user)) return Response.json({ error: 'Bu işlem için admin yetkisi gerekir.' }, { status: 403 });

      const rows =
        statusFilter && ['pending', 'approved', 'rejected'].includes(statusFilter)
          ? await db.sql`
              SELECT id, user_id, user_email, user_name, request_type, province_key, province_name,
                     title, details, source_url, status, admin_note, reviewed_by, created_at, reviewed_at
              FROM contribution_requests
              WHERE status = ${statusFilter}
              ORDER BY created_at DESC
              LIMIT 150
            `
          : await db.sql`
              SELECT id, user_id, user_email, user_name, request_type, province_key, province_name,
                     title, details, source_url, status, admin_note, reviewed_by, created_at, reviewed_at
              FROM contribution_requests
              ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
              LIMIT 150
            `;
      return Response.json({ items: rows });
    }

    const approved = await db.sql`
      SELECT id, user_name, request_type, province_key, province_name, title, details, source_url, created_at
      FROM contribution_requests
      WHERE status = 'approved'
      ORDER BY reviewed_at DESC NULLS LAST, created_at DESC
      LIMIT 40
    `;
    return Response.json({ items: approved });
  }

  if (req.method === 'POST') {
    const user = await getUser().catch(() => null);
    if (!user) {
      return Response.json({ error: 'Katkı göndermek için önce giriş yapmalısınız.' }, { status: 401 });
    }

    let body = {};
    try {
      body = await req.json();
    } catch (_) {
      return Response.json({ error: 'Geçersiz istek.' }, { status: 400 });
    }

    const requestType = ALLOWED_TYPES.has(body.request_type) ? body.request_type : 'add_place';
    const provinceKey = String(body.province_key || '').trim().slice(0, 80);
    const provinceName = String(body.province_name || '').trim().slice(0, 80);
    const title = String(body.title || '').trim().slice(0, 140);
    const details = String(body.details || '').trim().slice(0, 2000);
    const sourceUrl = String(body.source_url || '').trim().slice(0, 400);

    if (!provinceKey || !provinceName) {
      return Response.json({ error: 'Lütfen bir il seçin.' }, { status: 400 });
    }
    if (title.length < 4 || details.length < 10) {
      return Response.json({ error: 'Başlık en az 4, açıklama en az 10 karakter olmalıdır.' }, { status: 400 });
    }
    if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
      return Response.json({ error: 'Kaynak linki http:// veya https:// ile başlamalıdır.' }, { status: 400 });
    }

    const userName = (user.user_metadata && user.user_metadata.full_name) || user.email.split('@')[0];

    const inserted = await db.sql`
      INSERT INTO contribution_requests (
        user_id, user_email, user_name, request_type, province_key, province_name, title, details, source_url
      ) VALUES (
        ${user.id}, ${user.email}, ${userName}, ${requestType}, ${provinceKey}, ${provinceName}, ${title}, ${details}, ${sourceUrl}
      )
      RETURNING id, request_type, province_key, province_name, title, status, created_at
    `;

    return Response.json({ ok: true, item: inserted[0] }, { status: 201 });
  }

  if (req.method === 'PATCH') {
    const user = await getUser().catch(() => null);
    if (!user) return Response.json({ error: 'Yönetici girişi gerekiyor.' }, { status: 401 });
    if (!isAdminUser(user)) return Response.json({ error: 'Admin yetkisi gerekiyor.' }, { status: 403 });

    const id = Number(context.params && context.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ error: 'Geçersiz talep ID.' }, { status: 400 });
    }

    let body = {};
    try {
      body = await req.json();
    } catch (_) {
      return Response.json({ error: 'Geçersiz JSON.' }, { status: 400 });
    }

    const status = String(body.status || '').trim();
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return Response.json({ error: 'Geçersiz durum.' }, { status: 400 });
    }
    const adminNote = String(body.admin_note || '').trim().slice(0, 500);

    const updated = await db.sql`
      UPDATE contribution_requests
      SET status = ${status},
          admin_note = ${adminNote},
          reviewed_by = ${user.email},
          reviewed_at = NOW()
      WHERE id = ${id}
      RETURNING id, status, admin_note, reviewed_by, reviewed_at
    `;

    if (!updated.length) {
      return Response.json({ error: 'Talep bulunamadı.' }, { status: 404 });
    }

    return Response.json({ ok: true, item: updated[0] });
  }

  return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
};

export const config = {
  path: ['/api/contributions', '/api/contributions/:id']
};
