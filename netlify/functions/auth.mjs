/**
 * Netlify Function (v2): User Authentication API
 * Endpoints:
 *   GET  /api/auth/me
 *   POST /api/auth/login
 *   POST /api/auth/signup
 *   POST /api/auth/logout
 */
import { getUser, login, signup, logout, verifyRequestOrigin } from '@netlify/identity';

function isOwnerEmail(email) {
  const owner = String(
    (typeof Netlify !== 'undefined' && Netlify.env && Netlify.env.get('ADMIN_EMAIL')) || ''
  )
    .trim()
    .toLowerCase();
  return Boolean(owner && email && String(email).trim().toLowerCase() === owner);
}

function serializeUser(user) {
  if (!user) return null;
  const roles = Array.isArray(user.roles) ? user.roles : [];
  const isAdmin = roles.includes('admin') || isOwnerEmail(user.email);
  return {
    id: user.id,
    email: user.email,
    name: (user.user_metadata && user.user_metadata.full_name) || user.email.split('@')[0],
    roles: isAdmin && !roles.includes('admin') ? roles.concat(['admin']) : roles,
    isAdmin
  };
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');

  if (req.method === 'GET' && path === '/api/auth/me') {
    try {
      const user = await getUser();
      return Response.json({ user: serializeUser(user) });
    } catch (_) {
      return Response.json({ user: null });
    }
  }

  if (req.method !== 'POST') {
    return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
  }

  try {
    verifyRequestOrigin(req);
  } catch (_) {
    return Response.json({ error: 'Geçersiz istek kaynağı (CSRF).' }, { status: 403 });
  }

  if (path === '/api/auth/logout') {
    try {
      await logout();
    } catch (_) {}
    return Response.json({ ok: true });
  }

  let body = {};
  try {
    body = await req.json();
  } catch (_) {
    return Response.json({ error: 'Geçersiz JSON gövdesi.' }, { status: 400 });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (path === '/api/auth/login') {
    if (!email || !password) {
      return Response.json({ error: 'E-posta ve parola zorunludur.' }, { status: 400 });
    }
    try {
      const user = await login(email, password);
      return Response.json({ ok: true, user: serializeUser(user) });
    } catch (err) {
      return Response.json(
        { error: (err && err.message) || 'E-posta veya parola hatalı.' },
        { status: 401 }
      );
    }
  }

  if (path === '/api/auth/signup') {
    const fullName = String(body.name || body.full_name || '').trim().slice(0, 80);
    if (!email || !email.includes('@')) {
      return Response.json({ error: 'Geçerli bir e-posta adresi girin.' }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json({ error: 'Parola en az 6 karakter olmalıdır.' }, { status: 400 });
    }
    try {
      const user = await signup(email, password, { full_name: fullName || email.split('@')[0] });
      const needsConfirm = !user || !user.confirmed_at;
      return Response.json({
        ok: true,
        needsConfirm,
        user: serializeUser(user),
        message: needsConfirm
          ? 'Kayıt alındı! E-posta kutunuzdaki onay bağlantısına tıkladıktan sonra giriş yapabilirsiniz.'
          : 'Hesabınız oluşturuldu ve giriş yapıldı.'
      });
    } catch (err) {
      return Response.json(
        { error: (err && err.message) || 'Kayıt oluşturulamadı.' },
        { status: 400 }
      );
    }
  }

  return Response.json({ error: 'Not Found' }, { status: 404 });
};

export const config = {
  path: ['/api/auth/me', '/api/auth/login', '/api/auth/signup', '/api/auth/logout']
};
