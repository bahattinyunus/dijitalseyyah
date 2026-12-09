/* ==========================================================================
   Dijital Seyyah — Enterprise Admin Command Center (v83)
   Architecture synthesized from 3 open-source projects:
     - tabler/tabler (MIT): vertical sidebar, KPI cards, dense status tables
     - sveltia/sveltia-cms (MIT): 3-stage editorial Kanban (pending -> planned -> approved)
     - getfider/fider: community voting & moderation queues + Markdown export
   ========================================================================== */
(function () {
  'use strict';

  const AUTH_SALT = 'dijital-seyyah-v15-salt';
  const AUTH_DIGEST = 'f395248b5e6e762e29e4a39072cd95c978ac5525eff489ae71bdf86e801f6f7f';
  const SESSION_KEY = 'dijital_seyyah_admin_auth_ok';
  const OWNER_EMAIL = 'bahattinyunuscetin1@gmail.com';
  const DEFAULT_GOOGLE_CLIENT_ID = '292892535270-10720ulhm7r70qgqtk425n7cmolac7oq.apps.googleusercontent.com';
  const LOCAL_MEMBER_KEY = 'seyyah_member_profile_v1';

  function decodeJwtPayload(token) {
    try {
      const part = String(token || '').split('.')[1];
      if (!part) return null;
      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(json);
    } catch (_) {
      return null;
    }
  }

  let gisPromise = null;
  function loadGoogleGisScript() {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve(true);
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve(Boolean(window.google && window.google.accounts && window.google.accounts.id));
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
    return gisPromise;
  }

  const KEYS = {
    geminiKey: 'dijital_seyyah_gemini_api_key',
    geminiModel: 'dijital_seyyah_gemini_model',
    googleClientId: 'seyyah_google_client_id',
    visitOverrides: 'seyyah_visit_overrides_v1',
    notes: 'dijital_seyyah_notes_v70',
    favs: 'dijital_seyyah_favs_v70',
    theme: 'anadolu_atlas_theme'
  };

  const GH_REPO = 'bahattinyunus/dijitalseyyah';
  const DEFAULT_MODEL = 'gemini-flash-lite-latest';
  const MODEL_OPTIONS = [
    { value: 'gemini-flash-lite-latest', label: 'Gemini Flash Lite (Önerilen)' },
    { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite' },
    { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
    { value: 'gemini-flash-latest', label: 'Gemini Flash Latest' }
  ];

  const TYPE_LABELS = {
    add_place: 'Yeni Yer / Anıt',
    edit_province: 'İl Düzeltme',
    add_cuisine: 'Yöresel Lezzet',
    add_library: 'Kütüphane Ofisi',
    add_quote: 'İrfan / Alıntı',
    other: 'Diğer'
  };

  const TAB_TITLES = {
    overview: 'Genel Bakış & İstatistikler',
    contributions: 'Editöryal Katkı İş Akışı',
    applications: 'Admin / Editör Başvuruları',
    ai: 'Seyyah AI & Gemini Motoru',
    provinces: '81 İl Ziyaret Yönetimi',
    system: 'Sistem, Yedekleme & Önbellek'
  };

  let isLocalUnlocked = false;
  try {
    isLocalUnlocked =
      sessionStorage.getItem(SESSION_KEY) === AUTH_DIGEST ||
      localStorage.getItem(SESSION_KEY) === AUTH_DIGEST;
  } catch (_) {}

  let identityUser = null;
  let serverBackend = false;
  let activeTab = 'overview';
  let contribView = 'kanban'; // 'kanban' | 'list'
  let contribStatusFilter = 'all';
  let provQuery = '';
  let provFilter = 'all';
  let contribItems = [];
  let appItems = [];
  let serverQueueError = '';

  function isUnlocked() {
    return Boolean((identityUser && identityUser.isAdmin) || isLocalUnlocked);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normTr(str) {
    return String(str || '')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'ı')
      .toLowerCase()
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .trim();
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('tr-TR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  }

  async function apiJson(url, opts) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      ...opts
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(text);
      const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  async function verifyLocalCredentials(username, password) {
    const cleanUser = String(username || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const cleanPass = String(password || '').trim();
    const digest = await sha256Hex(`${AUTH_SALT}:${cleanUser}:${cleanPass}`);
    return digest === AUTH_DIGEST;
  }

  function toast(msg) {
    const el = document.getElementById('adm-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function hasApiKey() {
    try { return Boolean((localStorage.getItem(KEYS.geminiKey) || '').trim()); } catch (_) { return false; }
  }

  function getModel() {
    try { return (localStorage.getItem(KEYS.geminiModel) || DEFAULT_MODEL).trim() || DEFAULT_MODEL; } catch (_) { return DEFAULT_MODEL; }
  }

  function getProvincesList() {
    const map = (window.TRAVEL_DATA && window.TRAVEL_DATA.provinces) || {};
    const overrides = readJson(KEYS.visitOverrides, {});
    return Object.entries(map)
      .map(([key, p]) => {
        const hasOv = Object.prototype.hasOwnProperty.call(overrides, key);
        return {
          key,
          name: p.name,
          plate: Number(p.plate) || 0,
          region: p.region || '',
          baseVisited: Boolean(p.visited),
          visited: hasOv ? Boolean(overrides[key]) : Boolean(p.visited),
          overridden: hasOv
        };
      })
      .sort((a, b) => a.plate - b.plate);
  }

  function downloadFile(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem(KEYS.theme, 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem(KEYS.theme, 'dark');
    }
  }

  async function refreshIdentitySession() {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        serverBackend = true;
        identityUser = data.user || null;
        return;
      }
    } catch (_) {}
    serverBackend = false;
    // Auto-recognize verified Google owner session from main site (seamless SSO)
    const savedMember = readJson(LOCAL_MEMBER_KEY, null);
    if (
      savedMember &&
      savedMember.provider === 'google' &&
      String(savedMember.email || '').trim().toLowerCase() === OWNER_EMAIL
    ) {
      identityUser = {
        id: savedMember.id || 'google-owner',
        email: savedMember.email,
        name: savedMember.name || 'Bahattin Yunus',
        picture: savedMember.picture || '',
        roles: ['member', 'admin'],
        isAdmin: true
      };
      return;
    }
    identityUser = null;
  }

  async function loadServerQueues() {
    serverQueueError = '';
    if (!serverBackend) {
      // 100% Free GitHub Pages mode: load live open/closed GitHub Issues
      try {
        const res = await fetch(`https://api.github.com/repos/${GH_REPO}/issues?state=all&per_page=50`);
        if (res.ok) {
          const issues = (await res.json()).filter((it) => !it.pull_request);
          contribItems = issues
            .filter((it) => !(it.labels || []).some((l) => l.name === 'admin-basvurusu'))
            .map((it) => ({
              id: it.number,
              title: it.title,
              details: String(it.body || '').slice(0, 500),
              user_name: (it.user && it.user.login) || 'GitHub',
              user_email: 'github.com',
              province_name: 'GitHub Issue',
              request_type: 'other',
              status: it.state === 'closed' ? 'approved' : 'pending',
              votes_count: (it.reactions && it.reactions['+1']) || 0,
              created_at: it.created_at,
              html_url: it.html_url
            }));
          appItems = issues
            .filter((it) => (it.labels || []).some((l) => l.name === 'admin-basvurusu') || /admin başvurusu/i.test(it.title))
            .map((it) => ({
              id: it.number,
              user_name: (it.user && it.user.login) || 'Aday',
              user_email: 'github.com',
              favorite_region: 'GitHub Başvurusu',
              experience: String(it.body || '').slice(0, 400),
              motivation: it.title,
              status: it.state === 'closed' ? 'approved' : 'pending',
              created_at: it.created_at,
              html_url: it.html_url
            }));
          return;
        }
      } catch (_) {}
      return;
    }

    if (!identityUser || !identityUser.isAdmin) {
      contribItems = [];
      appItems = [];
      return;
    }
    try {
      const [cRes, aRes] = await Promise.all([
        apiJson('/api/contributions?all=1', { method: 'GET' }),
        apiJson('/api/admin-applications', { method: 'GET' })
      ]);
      contribItems = Array.isArray(cRes.items) ? cRes.items : [];
      appItems = Array.isArray(aRes.items) ? aRes.items : [];
    } catch (err) {
      serverQueueError = err.message || 'Sunucu kuyruğu yüklenemedi.';
    }
  }

  async function updateContributionStatus(id, status, adminNote) {
    await apiJson(`/api/contributions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, admin_note: adminNote || '' })
    });
    await loadServerQueues();
  }

  function exportApprovedMarkdown() {
    const approved = contribItems.filter((c) => c.status === 'approved');
    if (!approved.length) {
      toast('Dışa aktarılacak onaylı katkı bulunmuyor.');
      return;
    }
    const md = [
      '# Dijital Seyyah — Onaylanan Topluluk Katkıları',
      `> Dışa aktarım tarihi: ${new Date().toISOString()}`,
      '',
      ...approved.map(
        (c) =>
          `## ${c.province_name} — ${c.title}\n- **Tür:** ${TYPE_LABELS[c.request_type] || c.request_type}\n- **Katkı Sahibi:** ${c.user_name} (${c.user_email})\n- **Oylar:** ▲ ${c.votes_count || 0}\n${c.source_url ? `- **Kaynak:** ${c.source_url}\n` : ''}\n${c.details}\n`
      )
    ].join('\n');
    downloadFile('onaylanan-topluluk-katkilari.md', md, 'text/markdown;charset=utf-8');
    toast(`${approved.length} onaylı katkı Markdown olarak indirildi.`);
  }

  function render() {
    const mount = document.getElementById('adm-app');
    if (!mount) return;

    if (!isUnlocked()) {
      renderLoginGate(mount);
      return;
    }

    const list = getProvincesList();
    const visitedCount = list.filter((p) => p.visited).length;
    const overrideCount = list.filter((p) => p.overridden).length;
    const pendingContribs = contribItems.filter((c) => c.status === 'pending').length;
    const pendingApps = appItems.filter((a) => a.status === 'pending').length;
    const keyed = hasApiKey();

    mount.innerHTML = `
      <aside class="adm-sidebar" id="adm-sidebar">
        <div class="adm-sb-brand">
          <img src="../assets/logo.png" alt="Dijital Seyyah" onerror="this.src='../assets/logo.svg'">
          <div>
            <strong>Dijital Seyyah</strong>
            <span>Yönetim Merkezi v83</span>
          </div>
        </div>
        <nav class="adm-sb-nav" aria-label="Yönetim Menüsü">
          <div class="adm-sb-group">GENEL</div>
          <button type="button" class="adm-sb-item ${activeTab === 'overview' ? 'active' : ''}" data-adm-tab="overview">
            <span>◈</span> Genel Bakış
          </button>

          <div class="adm-sb-group">EDİTÖRYAL &amp; TOPLULUK</div>
          <button type="button" class="adm-sb-item ${activeTab === 'contributions' ? 'active' : ''}" data-adm-tab="contributions">
            <span>✎</span> Katkı Talepleri
            ${pendingContribs ? `<span class="adm-sb-badge">${pendingContribs}</span>` : ''}
          </button>
          <button type="button" class="adm-sb-item ${activeTab === 'applications' ? 'active' : ''}" data-adm-tab="applications">
            <span>★</span> Admin Başvuruları
            ${pendingApps ? `<span class="adm-sb-badge">${pendingApps}</span>` : ''}
          </button>

          <div class="adm-sb-group">ATLAS &amp; SİSTEM</div>
          <button type="button" class="adm-sb-item ${activeTab === 'ai' ? 'active' : ''}" data-adm-tab="ai">
            <span>✦</span> Seyyah AI &amp; Gemini
          </button>
          <button type="button" class="adm-sb-item ${activeTab === 'provinces' ? 'active' : ''}" data-adm-tab="provinces">
            <span>🗺</span> 81 İl Yönetimi
          </button>
          <button type="button" class="adm-sb-item ${activeTab === 'system' ? 'active' : ''}" data-adm-tab="system">
            <span>⚙</span> Sistem &amp; Yedek
          </button>
        </nav>
        <div class="adm-sb-foot">
          Oturum: <strong>${esc(identityUser ? identityUser.email : 'Yerel Yönetici')}</strong>
        </div>
      </aside>

      <div class="adm-main">
        <header class="adm-topbar">
          <div class="adm-topbar-left">
            <button type="button" class="btn btn-sm adm-mobile-menu" id="adm-sb-toggle">☰ Menü</button>
            <h1 class="adm-topbar-title">${esc(TAB_TITLES[activeTab] || 'Yönetim Merkezi')}</h1>
          </div>
          <div class="adm-top-actions">
            <button type="button" class="btn btn-sm" id="adm-theme-btn">Tema</button>
            <a href="../" class="btn btn-sm">← Canlı Site</a>
            <button type="button" class="btn btn-sm" id="adm-logout-btn">Çıkış</button>
          </div>
        </header>
        <main class="adm-shell" id="adm-panel-body"></main>
      </div>
    `;

    document.getElementById('adm-theme-btn').addEventListener('click', toggleTheme);
    document.getElementById('adm-sb-toggle').addEventListener('click', () => {
      document.getElementById('adm-sidebar').classList.toggle('is-open');
    });
    document.getElementById('adm-logout-btn').addEventListener('click', async () => {
      isLocalUnlocked = false;
      identityUser = null;
      try {
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(LOCAL_MEMBER_KEY);
        await apiJson('/api/auth/logout', { method: 'POST', body: '{}' });
      } catch (_) {}
      toast('Oturum kapatıldı.');
      render();
    });

    mount.querySelectorAll('[data-adm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-adm-tab');
        render();
      });
    });

    const body = document.getElementById('adm-panel-body');
    if (activeTab === 'overview') {
      renderOverview(body, { list, visitedCount, overrideCount, keyed, pendingContribs, pendingApps });
    } else if (activeTab === 'contributions') {
      renderContributionsTab(body);
    } else if (activeTab === 'applications') {
      renderApplicationsTab(body);
    } else if (activeTab === 'ai') {
      renderAiTab(body, { keyed });
    } else if (activeTab === 'provinces') {
      renderProvincesTab(body, list);
    } else if (activeTab === 'system') {
      renderSystemTab(body);
    }
  }

  function renderLoginGate(mount) {
    mount.innerHTML = `
      <div class="adm-main">
        <header class="adm-topbar">
          <div class="adm-topbar-left">
            <strong style="font-family:var(--serif);font-size:1.1rem;">Dijital Seyyah · Yönetim Merkezi</strong>
          </div>
          <div class="adm-top-actions">
            <button type="button" class="btn btn-sm" id="adm-theme-btn">Tema</button>
            <a href="../" class="btn btn-sm">← Canlı Siteye Dön</a>
          </div>
        </header>
        <section class="adm-gate">
          <div class="adm-gate-eyebrow">YETKİLİ GİRİŞİ · GOOGLE YÖNETİCİ &amp; SHA-256</div>
          <h2>Yönetim Paneline Giriş</h2>
          <p>Yönetici Google hesabınızla tek tıkla veya yerel yönetici parolanızla giriş yapabilirsiniz.</p>
          <div id="adm-google-gis-btn" style="display:flex;justify-content:center;min-height:42px;margin-bottom:14px;"></div>
          <div style="text-align:center;font-size:0.72rem;color:var(--muted);margin-bottom:12px;">veya parola ile</div>
          <form id="adm-login-form">
            <div class="adm-field">
              <label for="adm-user">Yönetici E-posta veya Kullanıcı Adı</label>
              <input type="text" id="adm-user" class="adm-input" autocomplete="username" required>
            </div>
            <div class="adm-field">
              <label for="adm-pass">Parola</label>
              <input type="password" id="adm-pass" class="adm-input" autocomplete="current-password" required>
            </div>
            <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--muted);margin-bottom:10px;cursor:pointer;">
              <input type="checkbox" id="adm-remember" checked> Bu tarayıcıda oturumu hatırla
            </label>
            <div class="adm-err" id="adm-err"></div>
            <button type="submit" class="btn btn-ink" style="width:100%;">Giriş Yap</button>
          </form>
        </section>
      </div>
    `;

    document.getElementById('adm-theme-btn').addEventListener('click', toggleTheme);

    // Official Google Sign-In button directly on Admin Login Gate
    const gisSlot = document.getElementById('adm-google-gis-btn');
    const googleCid = (localStorage.getItem(KEYS.googleClientId) || '').trim() || DEFAULT_GOOGLE_CLIENT_ID;
    if (gisSlot && googleCid) {
      loadGoogleGisScript().then((ok) => {
        if (!ok || !document.getElementById('adm-google-gis-btn')) return;
        try {
          window.google.accounts.id.initialize({
            client_id: googleCid,
            callback: async (response) => {
              const claims = decodeJwtPayload(response && response.credential);
              const email = String((claims && claims.email) || '').trim().toLowerCase();
              const errEl = document.getElementById('adm-err');
              if (email !== OWNER_EMAIL) {
                if (errEl) errEl.textContent = 'Bu Google hesabının yönetici yetkisi bulunmuyor.';
                return;
              }
              identityUser = {
                id: `google-${claims.sub || email}`,
                email,
                name: claims.name || 'Bahattin Yunus',
                picture: claims.picture || '',
                roles: ['member', 'admin'],
                isAdmin: true
              };
              writeJson(LOCAL_MEMBER_KEY, { ...identityUser, provider: 'google' });
              await loadServerQueues();
              toast('Google yönetici oturumu açıldı!');
              render();
            }
          });
          window.google.accounts.id.renderButton(gisSlot, {
            type: 'standard',
            theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'filled_black' : 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'pill',
            locale: 'tr',
            width: 340
          });
        } catch (_) {}
      });
    }

    document.getElementById('adm-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = document.getElementById('adm-user').value.trim();
      const p = document.getElementById('adm-pass').value;
      const rem = document.getElementById('adm-remember').checked;
      const errEl = document.getElementById('adm-err');
      errEl.textContent = '';

      if (u.includes('@')) {
        try {
          const res = await apiJson('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: u, password: p })
          });
          if (res.user && res.user.isAdmin) {
            identityUser = res.user;
            await loadServerQueues();
            toast('Netlify Identity yönetici oturumu açıldı.');
            render();
            return;
          }
          errEl.textContent = 'Bu hesapta yönetici (admin) rolü bulunmuyor.';
          return;
        } catch (err) {
          errEl.textContent = err.message || 'E-posta veya parola hatalı.';
          return;
        }
      }

      const ok = await verifyLocalCredentials(u, p);
      if (!ok) {
        errEl.textContent = 'Kullanıcı adı veya parola hatalı.';
        return;
      }
      isLocalUnlocked = true;
      try {
        sessionStorage.setItem(SESSION_KEY, AUTH_DIGEST);
        if (rem) localStorage.setItem(SESSION_KEY, AUTH_DIGEST);
      } catch (_) {}
      toast('Yönetim paneli açıldı.');
      render();
    });
  }

  function renderIdentityPrompt(body) {
    body.innerHTML = `
      <div class="adm-card">
        <h3>Sunucu Onay Kuyruğu İçin Netlify Identity Yönetici Girişi</h3>
        <p class="adm-card-lead">
          Katkı taleplerini ve admin başvurularını veritabanında onaylayabilmek için <code>admin</code> rolüne sahip Netlify Identity hesabınızla giriş yapın.
        </p>
        <form id="adm-id-inline-form" style="max-width:420px;display:flex;flex-direction:column;gap:10px;">
          <input type="email" id="adm-id-email" class="adm-input" placeholder="Yönetici e-posta adresiniz" required>
          <input type="password" id="adm-id-pass" class="adm-input" placeholder="Parolanız" required>
          <div class="adm-err" id="adm-id-err"></div>
          <button type="submit" class="btn btn-ink">Netlify Identity ile Bağlan</button>
        </form>
      </div>
    `;
    document.getElementById('adm-id-inline-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('adm-id-err');
      errEl.textContent = '';
      try {
        const res = await apiJson('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: document.getElementById('adm-id-email').value,
            password: document.getElementById('adm-id-pass').value
          })
        });
        if (!res.user || !res.user.isAdmin) {
          errEl.textContent = 'Bu hesapta admin rolü tanımlı değil.';
          return;
        }
        identityUser = res.user;
        await loadServerQueues();
        toast('Sunucu yönetici oturumu bağlandı.');
        render();
      } catch (err) {
        errEl.textContent = err.message || 'Giriş başarısız.';
      }
    });
  }

  function renderOverview(body, info) {
    const pct = info.list.length ? ((info.visitedCount / info.list.length) * 100).toFixed(1) : '0.0';
    const regMap = {};
    info.list.forEach((p) => {
      const r = p.region || 'Diğer';
      if (!regMap[r]) regMap[r] = { total: 0, visited: 0 };
      regMap[r].total += 1;
      if (p.visited) regMap[r].visited += 1;
    });

    body.innerHTML = `
      <div class="adm-kpis">
        <div class="adm-kpi">
          <span>Bekleyen Katkı</span>
          <strong>${info.pendingContribs}</strong>
          <em>Toplam ${contribItems.length} topluluk talebi</em>
        </div>
        <div class="adm-kpi">
          <span>Admin Başvurusu</span>
          <strong>${info.pendingApps}</strong>
          <em>İnceleme bekleyen editör adayı</em>
        </div>
        <div class="adm-kpi">
          <span>Anadolu Keşif Oranı</span>
          <strong>${info.visitedCount} / 81</strong>
          <em>%${pct} tamamlandı</em>
          <div class="adm-kpi-bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="adm-kpi">
          <span>Aktif AI Motoru</span>
          <strong>${info.keyed ? 'BYOK' : 'Oto'}</strong>
          <em>${esc(getModel())}</em>
        </div>
      </div>

      <div class="adm-card">
        <h3>7 Bölge İlerleme Panosu</h3>
        <p class="adm-card-lead">Canlı ziyaret durumu ve yerel düzenlemelerle anlık hesaplanır.</p>
        <div class="adm-reg-list">
          ${Object.entries(regMap)
            .map(([rName, s]) => {
              const rPct = s.total ? Math.round((s.visited / s.total) * 100) : 0;
              return `
                <div class="adm-reg-row">
                  <div class="adm-reg-top"><span>${esc(rName)}</span><span>${s.visited}/${s.total} (%${rPct})</span></div>
                  <div class="adm-kpi-bar" style="margin-top:0;"><i style="width:${rPct}%"></i></div>
                </div>`;
            })
            .join('')}
        </div>
      </div>

      <div class="adm-card">
        <h3>Hızlı Eylemler</h3>
        <div class="adm-row">
          <button type="button" class="btn btn-ink" id="adm-go-contribs">Editöryal Kanban Panosu</button>
          <button type="button" class="btn" id="adm-go-apps">Admin Başvurularını İncele</button>
          <button type="button" class="btn" id="adm-go-ai">Seyyah AI Test Et</button>
          <button type="button" class="btn" id="adm-go-md">Onaylananları .md İndir</button>
        </div>
      </div>
    `;
    document.getElementById('adm-go-contribs').addEventListener('click', () => { activeTab = 'contributions'; render(); });
    document.getElementById('adm-go-apps').addEventListener('click', () => { activeTab = 'applications'; render(); });
    document.getElementById('adm-go-ai').addEventListener('click', () => { activeTab = 'ai'; render(); });
    document.getElementById('adm-go-md').addEventListener('click', exportApprovedMarkdown);
  }

  function renderContributionsTab(body) {
    if (serverBackend && (!identityUser || !identityUser.isAdmin)) {
      renderIdentityPrompt(body);
      return;
    }

    const pending = contribItems.filter((c) => c.status === 'pending');
    const planned = contribItems.filter((c) => c.status === 'planned');
    const approved = contribItems.filter((c) => c.status === 'approved');
    const filtered = contribItems.filter((c) => contribStatusFilter === 'all' || c.status === contribStatusFilter);

    const renderKanbanCard = (c) => `
      <article class="adm-kb-card">
        <div class="adm-row" style="justify-content:space-between;">
          <strong>#${c.id} · ${esc(c.title)}</strong>
          <span class="adm-badge">▲ ${Number(c.votes_count) || 0}</span>
        </div>
        <div class="adm-kb-meta">${esc(c.province_name)} · ${esc(TYPE_LABELS[c.request_type] || c.request_type)} · ${esc(c.user_name)}</div>
        <p style="line-height:1.45;color:var(--ink-soft);">${esc(c.details)}</p>
        <div class="adm-kb-actions">
          ${
            c.html_url
              ? `<a href="${esc(c.html_url)}" target="_blank" rel="noopener" class="btn btn-sm btn-ink">GitHub’da İncele ↗</a>`
              : `${c.status !== 'planned' ? `<button type="button" class="btn btn-sm" data-c-act="planned" data-c-id="${c.id}">Planla</button>` : ''}
                 ${c.status !== 'approved' ? `<button type="button" class="btn btn-sm btn-ink" data-c-act="approved" data-c-id="${c.id}">Yayınla ✓</button>` : ''}
                 ${c.status !== 'rejected' ? `<button type="button" class="btn btn-sm" data-c-act="rejected" data-c-id="${c.id}">Reddet</button>` : ''}`
          }
        </div>
      </article>
    `;

    body.innerHTML = `
      <div class="adm-card">
        <div class="adm-row" style="justify-content:space-between;margin-bottom:12px;">
          <div>
            <h3>Editöryal İş Akışı (Sveltia Kanban &amp; Fider Oylama)</h3>
            <p class="adm-card-lead" style="margin-bottom:0;">Gelen talepleri İnceleniyor → Planlandı → Yayında aşamalarına taşıyın veya Markdown olarak dışa aktarın.</p>
          </div>
          <div class="adm-row">
            <button type="button" class="btn btn-sm ${contribView === 'kanban' ? 'btn-ink' : ''}" data-cview="kanban">Kanban</button>
            <button type="button" class="btn btn-sm ${contribView === 'list' ? 'btn-ink' : ''}" data-cview="list">Detaylı Liste</button>
            <button type="button" class="btn btn-sm" id="adm-c-md">.md İndir</button>
            <button type="button" class="btn btn-sm" id="adm-c-refresh">Yenile ↻</button>
          </div>
        </div>

        ${serverQueueError ? `<div class="adm-err">${esc(serverQueueError)}</div>` : ''}

        ${
          contribView === 'kanban'
            ? `
          <div class="adm-kanban">
            <div class="adm-kb-col">
              <div class="adm-kb-head"><span>İnceleniyor</span><span class="adm-badge warn">${pending.length}</span></div>
              ${pending.length ? pending.map(renderKanbanCard).join('') : '<p class="adm-kb-meta">Bekleyen talep yok.</p>'}
            </div>
            <div class="adm-kb-col">
              <div class="adm-kb-head"><span>Planlandı</span><span class="adm-badge plan">${planned.length}</span></div>
              ${planned.length ? planned.map(renderKanbanCard).join('') : '<p class="adm-kb-meta">Planlanan talep yok.</p>'}
            </div>
            <div class="adm-kb-col">
              <div class="adm-kb-head"><span>Yayında / Onaylı</span><span class="adm-badge ok">${approved.length}</span></div>
              ${approved.length ? approved.map(renderKanbanCard).join('') : '<p class="adm-kb-meta">Yayınlanan katkı yok.</p>'}
            </div>
          </div>`
            : `
          <div class="adm-row" style="margin-bottom:14px;">
            <button type="button" class="btn btn-sm ${contribStatusFilter === 'all' ? 'btn-ink' : ''}" data-cf="all">Tümü (${contribItems.length})</button>
            <button type="button" class="btn btn-sm ${contribStatusFilter === 'pending' ? 'btn-ink' : ''}" data-cf="pending">Bekleyen (${pending.length})</button>
            <button type="button" class="btn btn-sm ${contribStatusFilter === 'planned' ? 'btn-ink' : ''}" data-cf="planned">Planlandı (${planned.length})</button>
            <button type="button" class="btn btn-sm ${contribStatusFilter === 'approved' ? 'btn-ink' : ''}" data-cf="approved">Yayında (${approved.length})</button>
            <button type="button" class="btn btn-sm ${contribStatusFilter === 'rejected' ? 'btn-ink' : ''}" data-cf="rejected">Reddedilen</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${
              filtered.length
                ? filtered
                    .map(
                      (c) => `
                  <article style="padding:14px;border-radius:10px;border:1px solid var(--line);background:var(--paper);">
                    <div class="adm-row" style="justify-content:space-between;margin-bottom:6px;">
                      <strong>#${c.id} · ${esc(c.title)} (▲ ${Number(c.votes_count) || 0})</strong>
                      <span class="adm-badge ${c.status === 'approved' ? 'ok' : c.status === 'planned' ? 'plan' : c.status === 'pending' ? 'warn' : 'no'}">${c.status}</span>
                    </div>
                    <div style="font-size:0.75rem;color:var(--muted);margin-bottom:8px;">
                      ${esc(c.province_name)} · ${esc(TYPE_LABELS[c.request_type] || c.request_type)} · ${esc(c.user_name)} (${esc(c.user_email)}) · ${esc(formatDate(c.created_at))}
                    </div>
                    <p style="font-size:0.84rem;line-height:1.5;margin-bottom:8px;">${esc(c.details)}</p>
                    <div class="adm-row">
                      <input type="text" class="adm-input" id="adm-cnote-${c.id}" placeholder="Editör notu…" value="${esc(c.admin_note || '')}">
                      <button type="button" class="btn btn-sm" data-c-act="planned" data-c-id="${c.id}">Planla</button>
                      <button type="button" class="btn btn-sm btn-ink" data-c-act="approved" data-c-id="${c.id}">Yayınla ✓</button>
                      <button type="button" class="btn btn-sm" data-c-act="rejected" data-c-id="${c.id}">Reddet ✕</button>
                    </div>
                  </article>`
                    )
                    .join('')
                : '<p style="font-size:0.84rem;color:var(--muted);">Bu filtrede talep yok.</p>'
            }
          </div>`
        }
      </div>
    `;

    document.getElementById('adm-c-md').addEventListener('click', exportApprovedMarkdown);
    document.getElementById('adm-c-refresh').addEventListener('click', async () => {
      await loadServerQueues();
      render();
      toast('Katkı iş akışı yenilendi.');
    });

    body.querySelectorAll('[data-cview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        contribView = btn.getAttribute('data-cview');
        renderContributionsTab(body);
      });
    });

    body.querySelectorAll('[data-cf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        contribStatusFilter = btn.getAttribute('data-cf');
        renderContributionsTab(body);
      });
    });

    body.querySelectorAll('[data-c-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-c-id');
        const status = btn.getAttribute('data-c-act');
        const noteEl = document.getElementById(`adm-cnote-${id}`);
        btn.disabled = true;
        try {
          await updateContributionStatus(id, status, noteEl ? noteEl.value : '');
          toast(`Talep güncellendi: ${status}`);
          render();
        } catch (err) {
          toast(err.message || 'İşlem başarısız.');
          btn.disabled = false;
        }
      });
    });
  }

  function renderApplicationsTab(body) {
    if (serverBackend && (!identityUser || !identityUser.isAdmin)) {
      renderIdentityPrompt(body);
      return;
    }

    body.innerHTML = `
      <div class="adm-card">
        <div class="adm-row" style="justify-content:space-between;margin-bottom:12px;">
          <div>
            <h3>Admin / Editör Başvuruları</h3>
            <p class="adm-card-lead" style="margin-bottom:0;">Onayladığınız adaylara Netlify Identity üzerinden otomatik olarak <code>admin</code> rolü tanımlanır.</p>
          </div>
          <button type="button" class="btn btn-sm" id="adm-a-refresh">Yenile ↻</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;">
          ${
            appItems.length
              ? appItems
                  .map(
                    (a) => `
                <article style="padding:14px;border-radius:10px;border:1px solid var(--line);background:var(--paper);">
                  <div class="adm-row" style="justify-content:space-between;margin-bottom:6px;">
                    <strong>${esc(a.user_name)} (${esc(a.user_email)})</strong>
                    <span class="adm-badge ${a.status === 'approved' ? 'ok' : a.status === 'pending' ? 'warn' : 'no'}">${a.status === 'approved' ? 'Admin Onaylandı' : a.status === 'rejected' ? 'Reddedildi' : 'İnceleniyor'}</span>
                  </div>
                  <div style="font-size:0.75rem;color:var(--muted);margin-bottom:8px;">
                    Bölge: <strong>${esc(a.favorite_region || 'Belirtilmedi')}</strong> · ${esc(formatDate(a.created_at))}
                  </div>
                  <p style="font-size:0.83rem;margin-bottom:6px;"><strong>Deneyim:</strong> ${esc(a.experience)}</p>
                  <p style="font-size:0.83rem;margin-bottom:10px;"><strong>Motivasyon:</strong> ${esc(a.motivation)}</p>
                  <div class="adm-row">
                    ${
                      a.html_url
                        ? `<a href="${esc(a.html_url)}" target="_blank" rel="noopener" class="btn btn-sm btn-ink">GitHub’da İncele / Onayla ↗</a>`
                        : `<input type="text" class="adm-input" id="adm-anote-${a.id}" placeholder="Adaya not…" value="${esc(a.admin_note || '')}">
                           <button type="button" class="btn btn-sm btn-ink" data-a-act="approved" data-a-id="${a.id}">Admin Yap &amp; Onayla ✓</button>
                           <button type="button" class="btn btn-sm" data-a-act="rejected" data-a-id="${a.id}">Reddet ✕</button>`
                    }
                  </div>
                </article>`
                  )
                  .join('')
              : '<p style="font-size:0.84rem;color:var(--muted);">Henüz yönetici başvurusu bulunmuyor.</p>'
          }
        </div>
      </div>
    `;

    document.getElementById('adm-a-refresh').addEventListener('click', async () => {
      await loadServerQueues();
      render();
      toast('Başvuru listesi yenilendi.');
    });

    body.querySelectorAll('[data-a-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-a-id');
        const status = btn.getAttribute('data-a-act');
        const noteEl = document.getElementById(`adm-anote-${id}`);
        btn.disabled = true;
        try {
          const res = await apiJson(`/api/admin-applications/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status, admin_note: noteEl ? noteEl.value : '' })
          });
          await loadServerQueues();
          toast(
            status === 'approved'
              ? res.rolePromoted
                ? 'Başvuru onaylandı ve kullanıcıya admin rolü verildi!'
                : 'Başvuru onaylandı!'
              : 'Başvuru reddedildi.'
          );
          render();
        } catch (err) {
          toast(err.message || 'İşlem başarısız.');
          btn.disabled = false;
        }
      });
    });
  }

  function renderAiTab(body, info) {
    const curModel = getModel();
    body.innerHTML = `
      <div class="adm-card">
        <h3>Seyyah AI &amp; Gemini Motor Yönetimi</h3>
        <div class="adm-note">
          <strong>Çalışma Mimarisi (Sadece Yönetici Görür):</strong><br>
          Netlify üzerinde <code>/.netlify/functions/seyyah-ai</code> aracılığıyla ortam değişkenindeki <code>GEMINI_API_KEY</code> ile otomatik Gemini AI çalışır.
          Statik yayında yerleşik <strong>81 İl Bilgi Grafiği</strong> anında yanıt verir; dilerseniz aşağıdan kendi ücretsiz Gemini API anahtarınızı yalnızca bu tarayıcıda saklayarak doğrudan canlı Gemini yanıtı ve SSE akışı alabilirsiniz.
        </div>

        <div class="adm-field">
          <label for="adm-gemini-key">Gemini API Anahtarı (Write-Only — Güvenlik gereği kaydedildikten sonra geri gösterilmez)</label>
          <div class="adm-row">
            <input type="password" id="adm-gemini-key" class="adm-input" placeholder="Yeni Gemini API anahtarı yapıştırın (AIza…)" autocomplete="off" spellcheck="false">
            <button type="button" class="btn btn-ink" id="adm-key-save">Kaydet</button>
            <button type="button" class="btn" id="adm-key-clear" ${info.keyed ? '' : 'hidden'}>Anahtarı Sil</button>
          </div>
        </div>

        <div class="adm-row" style="margin-top:12px;">
          <div style="min-width:240px;flex:1;">
            <label for="adm-model-sel" style="display:block;font-size:0.76rem;font-weight:600;color:var(--ink-soft);margin-bottom:5px;">Tercih Edilen Gemini Modeli</label>
            <select id="adm-model-sel" class="adm-select">
              ${MODEL_OPTIONS.map((m) => `<option value="${esc(m.value)}" ${m.value === curModel ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
            </select>
          </div>
          <span class="adm-badge ${info.keyed ? 'ok' : 'warn'}" style="margin-top:20px;">
            ${info.keyed ? '● Kişisel Gemini Anahtarı Kayıtlı' : '○ Anahtar Yok (Netlify Oto / Bilgi Grafiği)'}
          </span>
        </div>
      </div>

      <div class="adm-card">
        <h3>Canlı AI Bağlantı &amp; Telemetri Testi</h3>
        <div class="adm-row">
          <button type="button" class="btn btn-ink" id="adm-ai-test">Bağlantıyı Test Et</button>
          <button type="button" class="btn" id="adm-ai-cache-clear">AI Önbelleğini Temizle</button>
        </div>
        <div class="adm-log" id="adm-ai-test-log">Henüz test çalıştırılmadı.</div>
      </div>
    `;

    document.getElementById('adm-key-save').addEventListener('click', () => {
      const inp = document.getElementById('adm-gemini-key');
      const val = String(inp.value || '').trim();
      if (!val) { toast('Lütfen geçerli bir API anahtarı girin.'); return; }
      try { localStorage.setItem(KEYS.geminiKey, val); } catch (_) {}
      inp.value = '';
      toast('Gemini API anahtarı tarayıcıya kaydedildi.');
      render();
    });

    const clearBtn = document.getElementById('adm-key-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        try { localStorage.removeItem(KEYS.geminiKey); } catch (_) {}
        toast('Gemini API anahtarı silindi.');
        render();
      });
    }

    document.getElementById('adm-model-sel').addEventListener('change', (e) => {
      try { localStorage.setItem(KEYS.geminiModel, e.target.value); } catch (_) {}
      toast(`Model güncellendi: ${e.target.value}`);
    });

    document.getElementById('adm-ai-cache-clear').addEventListener('click', () => {
      if (window.SEYYAH_AI && typeof window.SEYYAH_AI.clearCache === 'function') window.SEYYAH_AI.clearCache();
      toast('AI LRU önbelleği temizlendi.');
    });

    document.getElementById('adm-ai-test').addEventListener('click', async () => {
      const log = document.getElementById('adm-ai-test-log');
      log.textContent = 'Test çalışıyor…';
      if (!window.SEYYAH_AI) { log.textContent = 'Hata: window.SEYYAH_AI yüklenemedi.'; return; }
      try {
        const res = await window.SEYYAH_AI.ask({
          prompt: 'Konya hakkında tek cümlelik kısa bir selamlama yaz.',
          allowLocalFallback: true,
          ctx: { data: window.TRAVEL_DATA || {} }
        });
        const src = res.source === 'netlify' ? 'Netlify Serverless Proxy' : res.offline ? '81 İl Bilgi Grafiği (Çevrimdışı)' : 'Doğrudan Gemini API';
        log.textContent = `Durum: BAŞARILI\nKaynak: ${src}\nModel: ${res.model}\nGecikme: ${res.latencyMs} ms\n\nYanıt:\n${res.text}`;
      } catch (err) {
        log.textContent = `Hata: ${err && err.message ? err.message : 'Bilinmeyen hata'}`;
      }
    });
  }

  function renderProvincesTab(body, list) {
    const q = normTr(provQuery);
    const filtered = list.filter((p) => {
      if (provFilter === 'visited' && !p.visited) return false;
      if (provFilter === 'pending' && p.visited) return false;
      if (!q) return true;
      return normTr(p.name).includes(q) || String(p.plate).padStart(2, '0').includes(q) || normTr(p.region).includes(q);
    });

    body.innerHTML = `
      <div class="adm-card">
        <h3>81 İl Ziyaret Yönetimi</h3>
        <p class="adm-card-lead">Değişiklikler ana sitedeki harita, bölge oranları ve pasaport ile anında senkronize olur.</p>
        <div class="adm-row">
          <input type="search" id="adm-prov-search" class="adm-input" placeholder="İl adı, plaka veya bölge ara…" value="${esc(provQuery)}">
          <button type="button" class="btn btn-sm ${provFilter === 'all' ? 'btn-ink' : ''}" data-pf="all">Tümü (${list.length})</button>
          <button type="button" class="btn btn-sm ${provFilter === 'visited' ? 'btn-ink' : ''}" data-pf="visited">Gezilen</button>
          <button type="button" class="btn btn-sm ${provFilter === 'pending' ? 'btn-ink' : ''}" data-pf="pending">Bekleyen</button>
          <button type="button" class="btn btn-sm" id="adm-prov-export">JSON İndir</button>
          <button type="button" class="btn btn-sm" id="adm-prov-reset">Sıfırla</button>
        </div>
        <div class="adm-prov-grid">
          ${filtered
            .map(
              (p) => `
            <div class="adm-prov-item ${p.visited ? 'is-visited' : ''}">
              <div>
                <strong>${String(p.plate).padStart(2, '0')} · ${esc(p.name)}</strong>
                <small>${esc(p.region)}${p.overridden ? ' · Düzenlendi' : ''}</small>
              </div>
              <button type="button" class="btn btn-sm ${p.visited ? 'btn-ink' : ''}" data-toggle-prov="${esc(p.key)}">
                ${p.visited ? 'Gezildi ✓' : 'Bekliyor'}
              </button>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('adm-prov-search').addEventListener('input', (e) => {
      provQuery = e.target.value;
      renderProvincesTab(body, getProvincesList());
      const nextInp = document.getElementById('adm-prov-search');
      if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length); }
    });

    body.querySelectorAll('[data-pf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        provFilter = btn.getAttribute('data-pf');
        renderProvincesTab(body, getProvincesList());
      });
    });

    body.querySelectorAll('[data-toggle-prov]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-toggle-prov');
        const overrides = readJson(KEYS.visitOverrides, {});
        const item = list.find((x) => x.key === key);
        if (!item) return;
        const nextVal = !item.visited;
        if (nextVal === item.baseVisited) delete overrides[key];
        else overrides[key] = nextVal;
        writeJson(KEYS.visitOverrides, overrides);
        toast(`${item.name}: ${nextVal ? 'Gezildi' : 'Bekliyor'}`);
        render();
      });
    });

    document.getElementById('adm-prov-export').addEventListener('click', () => {
      downloadFile('dijital-seyyah-ziyaret-overrides.json', JSON.stringify(readJson(KEYS.visitOverrides, {}), null, 2), 'application/json');
      toast('Ziyaret kayıtları indirildi.');
    });

    document.getElementById('adm-prov-reset').addEventListener('click', () => {
      localStorage.removeItem(KEYS.visitOverrides);
      toast('Tüm ziyaret değişiklikleri varsayılana sıfırlandı.');
      render();
    });
  }

  function renderSystemTab(body) {
    const savedGid = (localStorage.getItem(KEYS.googleClientId) || '').trim();
    body.innerHTML = `
      <div class="adm-card">
        <h3>Google ile Giriş (GitHub Pages — %100 Ücretsiz)</h3>
        <p class="adm-card-lead">
          Google Cloud Console’dan oluşturduğunuz <strong>OAuth 2.0 Web Client ID</strong> (<code>xxxx.apps.googleusercontent.com</code>) değerini buraya kaydederek hemen test edebilirsiniz. Tüm ziyaretçilerde görünmesi için koda ekletmeniz yeterlidir.
        </p>
        <div class="adm-row">
          <input type="text" id="adm-google-cid" class="adm-input" placeholder="1234567890-xxxx.apps.googleusercontent.com" value="${esc(savedGid)}">
          <button type="button" class="btn btn-ink" id="adm-google-save">Kaydet</button>
          <button type="button" class="btn" id="adm-google-clear">Temizle</button>
        </div>
      </div>

      <div class="adm-card">
        <h3>Sistem, Yedekleme &amp; Önbellek</h3>
        <p class="adm-card-lead">Tarayıcıdaki yerel verileri, onaylanan topluluk katkılarını dışa aktarın veya Service Worker önbelleğini sıfırlayın.</p>
        <div class="adm-row">
          <button type="button" class="btn btn-ink" id="adm-backup-all">Tam Yedek İndir (JSON)</button>
          <button type="button" class="btn" id="adm-sys-md">Onaylanan Katkılar (.md)</button>
          <button type="button" class="btn" id="adm-sw-clear">Service Worker Önbelleğini Temizle</button>
        </div>
      </div>
    `;

    document.getElementById('adm-google-save').addEventListener('click', () => {
      const val = String(document.getElementById('adm-google-cid').value || '').trim();
      if (!val || !val.includes('.apps.googleusercontent.com')) {
        toast('Geçerli bir Google Client ID girin (.apps.googleusercontent.com).');
        return;
      }
      localStorage.setItem(KEYS.googleClientId, val);
      toast('Google Client ID kaydedildi! Ana sitede Giriş Yap ekranını açabilirsiniz.');
    });

    document.getElementById('adm-google-clear').addEventListener('click', () => {
      localStorage.removeItem(KEYS.googleClientId);
      document.getElementById('adm-google-cid').value = '';
      toast('Google Client ID temizlendi.');
    });

    document.getElementById('adm-backup-all').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        visitOverrides: readJson(KEYS.visitOverrides, {}),
        notes: readJson(KEYS.notes, {}),
        favs: readJson(KEYS.favs, []),
        geminiModel: getModel()
      };
      downloadFile('dijital-seyyah-tam-yedek.json', JSON.stringify(payload, null, 2), 'application/json');
      toast('Tam yedek indirildi (API anahtarı güvenliğiniz için hariç tutuldu).');
    });

    document.getElementById('adm-sys-md').addEventListener('click', exportApprovedMarkdown);

    document.getElementById('adm-sw-clear').addEventListener('click', async () => {
      try {
        if ('caches' in window) {
          const names = await caches.keys();
          await Promise.all(names.map((n) => caches.delete(n)));
        }
        toast('Tüm tarayıcı önbellekleri temizlendi.');
      } catch (_) {
        toast('Önbellek temizlenirken hata oluştu.');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (localStorage.getItem(KEYS.theme) === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    await refreshIdentitySession();
    if (!serverBackend || (identityUser && identityUser.isAdmin)) {
      await loadServerQueues();
    }
    render();
  });
})();
