/* ==========================================================================
   Dijital Seyyah — Strict Auth Gate, Profile Dropdown & Contribution Studio (v84)
   - Guest clicks "Giriş Yap" -> opens ONLY a clean, focused Login / Signup gate.
   - Logged-in member clicks Avatar Pill -> opens a sleek Header Profile Dropdown.
   - Each action (Katkı Gönder, Topluluk Panosu, Admin Başvurusu) opens its own
     focused studio modal — zero clutter, strict auth-first UX.
   ========================================================================== */
(function () {
  'use strict';

  const GH_REPO = 'bahattinyunus/dijitalseyyah';
  const OWNER_EMAIL = 'bahattinyunuscetin1@gmail.com';
  const GOOGLE_CLIENT_ID_KEY = 'seyyah_google_client_id';
  // Public Google OAuth Web Client ID for Official Google Identity Services Sign-In
  const DEFAULT_GOOGLE_CLIENT_ID = '292892535270-10720ulhm7r70qgqtk425n7cmolac7oq.apps.googleusercontent.com';
  const LOCAL_USER_KEY = 'seyyah_member_profile_v1';
  const LOCAL_CONTRIBS_KEY = 'seyyah_member_contribs_v1';
  const LOCAL_APPS_KEY = 'seyyah_member_apps_v1';
  const MEMBER_VISITED_KEY = 'seyyah_member_visited_v1';
  const NOTES_KEY = 'dijital_seyyah_notes_v70';
  const FAVS_KEY = 'dijital_seyyah_favs_v70';

  function computeMemberRank(count) {
    if (count >= 81) return { title: 'Evliya Çelebi Nişanı', next: 81 };
    if (count >= 50) return { title: 'Büyük Seyyah', next: 81 };
    if (count >= 30) return { title: 'İrfan Yolcusu', next: 50 };
    if (count >= 15) return { title: 'Menzil Seyyahı', next: 30 };
    if (count >= 5) return { title: 'Anadolu Kâşifi', next: 15 };
    return { title: 'Yolcu Adayı', next: 5 };
  }

  function memberCodeFromEmail(email) {
    let h = 5381;
    const s = String(email || 'seyyah');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return 'SYH-' + String(h % 10000).padStart(4, '0');
  }

  function downloadMemberCardPng(user, visitedCount, favCount, contribCount) {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 630;
    const g = c.getContext('2d');
    if (!g) return;

    // Archival warm paper background + subtle frame
    g.fillStyle = '#fbfaf4';
    g.fillRect(0, 0, 1200, 630);
    g.strokeStyle = '#d8d0c1';
    g.lineWidth = 2;
    g.strokeRect(28, 28, 1144, 574);
    g.strokeStyle = '#9b7832';
    g.lineWidth = 1;
    g.strokeRect(38, 38, 1124, 554);

    // Top terracotta bar
    g.fillStyle = '#b84232';
    g.fillRect(38, 38, 1124, 8);

    // Eyebrow & Title
    g.fillStyle = '#9b7832';
    g.font = '700 18px "Plus Jakarta Sans", sans-serif';
    g.fillText('DİJİTAL SEYYAH · ANADOLU SEYAHATNAMESİ · ÜYE KİMLİK KARTI', 80, 108);

    g.fillStyle = '#141414';
    g.font = '700 54px Georgia, serif';
    g.fillText(String(user.name || 'Anadolu Seyyahı').slice(0, 28), 80, 184);

    const rank = computeMemberRank(visitedCount);
    g.fillStyle = '#b84232';
    g.font = '600 26px Georgia, serif';
    g.fillText(`Rütbe: ${rank.title}  ·  ${memberCodeFromEmail(user.email)}`, 80, 232);

    // Divider
    g.strokeStyle = '#d8d0c1';
    g.beginPath();
    g.moveTo(80, 272);
    g.lineTo(1120, 272);
    g.stroke();

    // 3 Stat blocks
    const stats = [
      { label: 'GEZİLEN İL', val: `${visitedCount} / 81`, sub: `%${((visitedCount / 81) * 100).toFixed(1)} Anadolu` },
      { label: 'FAVORİ MENZİL', val: String(favCount), sub: 'Kişisel Arşiv' },
      { label: 'AÇIK KAYNAK KATKI', val: String(contribCount), sub: 'Topluluk Önerisi' }
    ];
    stats.forEach((st, idx) => {
      const x = 80 + idx * 355;
      g.fillStyle = '#f3efe5';
      g.fillRect(x, 304, 325, 165);
      g.strokeStyle = '#d8d0c1';
      g.strokeRect(x, 304, 325, 165);

      g.fillStyle = '#6f685c';
      g.font = '700 16px "Plus Jakarta Sans", sans-serif';
      g.fillText(st.label, x + 26, 344);

      g.fillStyle = '#141414';
      g.font = '700 48px Georgia, serif';
      g.fillText(st.val, x + 26, 408);

      g.fillStyle = '#3f6e5c';
      g.font = '600 17px "Plus Jakarta Sans", sans-serif';
      g.fillText(st.sub, x + 26, 444);
    });

    // Footer colophon
    g.fillStyle = '#6f685c';
    g.font = '500 17px "Plus Jakarta Sans", sans-serif';
    g.fillText('bahattinyunus.github.io/dijitalseyyah  ·  Sefer Der Vatan', 80, 548);

    const link = document.createElement('a');
    link.download = `seyyah-kart-${memberCodeFromEmail(user.email).toLowerCase()}.png`;
    link.href = c.toDataURL('image/png');
    link.click();
  }

  function getGoogleClientId() {
    try {
      const stored = (localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || '').trim();
      if (stored) return stored;
    } catch (_) {}
    return DEFAULT_GOOGLE_CLIENT_ID;
  }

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
    if (window.google && window.google.accounts && window.google.accounts.id) {
      return Promise.resolve(true);
    }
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

  function readLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeLocal(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function buildGithubIssueUrl(title, body, label) {
    const params = new URLSearchParams({
      title: String(title || '').slice(0, 140),
      body: String(body || '').slice(0, 3500),
      labels: label || 'katki-talebi'
    });
    return `https://github.com/${GH_REPO}/issues/new?${params.toString()}`;
  }

  const OAUTH_META = {
    google: {
      label: 'Google ile Devam Et',
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"/></svg>'
    },
    github: {
      label: 'GitHub ile Devam Et',
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.26 5.67.42.36.79 1.07.79 2.15v3.19c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>'
    },
    gitlab: {
      label: 'GitLab ile Devam Et',
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#E24329" d="M22.65 14.39L12 22.13 1.35 14.39a.84.84 0 0 1-.3-.94l1.22-3.78 2.44-7.51A.42.42 0 0 1 4.82 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.49h8.1l2.44-7.51A.42.42 0 0 1 18.6 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.51L23 13.45a.84.84 0 0 1-.35.94z"/></svg>'
    },
    bitbucket: {
      label: 'Bitbucket ile Devam Et',
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#2684FF" d="M2.65 3C2.1 3 1.67 3.49 1.76 4.04l2.73 16.58c.08.49.5.85 1 .85h13.06c.38 0 .7-.27.76-.65l2.73-16.78C22.13 3.49 21.7 3 21.15 3H2.65zm11.44 12.16H9.96l-1.12-5.85h6.35l-1.1 5.85z"/></svg>'
    }
  };
  const ALL_OAUTH_PROVIDERS = ['google', 'github', 'gitlab', 'bitbucket'];

  const REQUEST_TYPES = [
    { value: 'add_place', label: 'Yeni Yer / Anıt Ekle' },
    { value: 'edit_province', label: 'İl Bilgisi Düzelt' },
    { value: 'add_cuisine', label: 'Yöresel Lezzet Ekle' },
    { value: 'add_library', label: 'Kütüphane Ofisi Öner' },
    { value: 'add_quote', label: 'İrfan / Alıntı Ekle' },
    { value: 'other', label: 'Diğer Öneri' }
  ];

  const TYPE_LABELS = Object.fromEntries(REQUEST_TYPES.map((t) => [t.value, t.label]));

  const REGIONS = [
    'Marmara Bölgesi',
    'Ege Bölgesi',
    'Akdeniz Bölgesi',
    'İç Anadolu Bölgesi',
    'Karadeniz Bölgesi',
    'Doğu Anadolu Bölgesi',
    'Güneydoğu Anadolu Bölgesi',
    'Tüm Anadolu (81 İl)'
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || 'S').slice(0, 2).toUpperCase();
  }

  function statusBadge(status) {
    if (status === 'approved') return '<span class="comm-badge is-ok">Yayında</span>';
    if (status === 'planned') return '<span class="comm-badge is-plan">Planlandı</span>';
    if (status === 'rejected') return '<span class="comm-badge is-no">Reddedildi</span>';
    return '<span class="comm-badge is-wait">İnceleniyor</span>';
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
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
      const err = new Error(data.error || `Sunucu hatası (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function init(api) {
    if (!api || document.getElementById('comm-backdrop')) return;

    let currentUser = null;
    let serverBackend = false; // auto-detected: true on Netlify, false on GitHub Pages (100% free mode)
    let identityMod = null;
    let oauthProviders = [];
    let isModalOpen = false;
    let isMenuOpen = false;
    let modalMode = 'auth'; // 'auth' | 'contrib' | 'board' | 'apply'
    let pendingIntent = null; // remembered target mode after login
    let boardView = 'public'; // 'public' | 'mine'
    let boardSort = 'top';
    let authMode = 'login';
    let preselectedProvinceKey = '';
    let myContribs = [];
    let boardContribs = [];
    let myApps = [];

    // -----------------------------------------------------------------------
    // 1. Header Auth Button + Signed-In Profile Dropdown
    // -----------------------------------------------------------------------
    const headerActions = document.querySelector('.header-actions');
    let accountWrap = document.getElementById('hdr-account-wrap');
    if (headerActions && !accountWrap) {
      accountWrap = document.createElement('div');
      accountWrap.id = 'hdr-account-wrap';
      accountWrap.className = 'hdr-account-wrap';
      accountWrap.innerHTML = `
        <button type="button" id="btn-header-account" class="btn-hdr-account" aria-haspopup="true" aria-expanded="false" title="Giriş Yap">
          <span class="comm-avatar-dot" id="btn-header-avatar" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </span>
          <span id="btn-header-account-label">Giriş Yap</span>
        </button>
        <div class="hdr-profile-menu" id="hdr-profile-menu" role="menu" hidden></div>
      `;
      const aiBtn = document.getElementById('btn-header-ai');
      if (aiBtn && aiBtn.nextSibling) {
        headerActions.insertBefore(accountWrap, aiBtn.nextSibling);
      } else {
        headerActions.insertBefore(accountWrap, headerActions.firstChild);
      }
    }

    const hdrBtn = document.getElementById('btn-header-account');
    const profileMenuEl = document.getElementById('hdr-profile-menu');

    function closeProfileMenu() {
      isMenuOpen = false;
      if (profileMenuEl) profileMenuEl.hidden = true;
      if (hdrBtn) hdrBtn.setAttribute('aria-expanded', 'false');
    }

    function openProfileMenu() {
      if (!currentUser || !profileMenuEl) return;
      isMenuOpen = true;
      const avatarHtml = currentUser.picture
        ? `<img src="${esc(currentUser.picture)}" alt="" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid var(--line);">`
        : `<span class="comm-avatar-badge" style="width:32px;height:32px;">${esc(initials(currentUser.name || currentUser.email))}</span>`;
      profileMenuEl.innerHTML = `
        <div class="hdr-pm-head">
          ${avatarHtml}
          <div class="hdr-pm-meta">
            <strong>${esc(currentUser.name)}</strong>
            <span>${esc(currentUser.email)}</span>
          </div>
          <span class="comm-role-tag ${currentUser.isAdmin ? 'is-admin' : ''}">${currentUser.isAdmin ? 'Yönetici' : 'Üye'}</span>
        </div>
        <div class="hdr-pm-list">
          <button type="button" class="hdr-pm-item hdr-pm-hub" data-pm-act="hub">
            <span>01</span>
            <div><strong>Seyyah Üye Paneli</strong><small>Kimlik kartı, 81 il mühürleri, favoriler &amp; notlar</small></div>
          </button>
          <button type="button" class="hdr-pm-item" data-pm-act="contrib">
            <span>02</span>
            <div><strong>Katkı / Düzenleme Talebi</strong><small>81 il arşivine yer, lezzet veya düzeltme öner</small></div>
          </button>
          <button type="button" class="hdr-pm-item" data-pm-act="board">
            <span>03</span>
            <div><strong>Topluluk Panosu &amp; Taleplerim</strong><small>Önerileri oyla, kendi taleplerini takip et</small></div>
          </button>
          ${
            currentUser.isAdmin
              ? `<a href="admin/" class="hdr-pm-item hdr-pm-admin">
                   <span>04</span>
                   <div><strong>Yönetim Merkezi ↗</strong><small>Onay kuyruğu, editör başvuruları &amp; sistem</small></div>
                 </a>`
              : `<button type="button" class="hdr-pm-item" data-pm-act="apply">
                   <span>04</span>
                   <div><strong>Editör / Yönetici Başvurusu</strong><small>Arşiv kuruluna katılmak için başvur</small></div>
                 </button>`
          }
        </div>
        <div class="hdr-pm-foot">
          <button type="button" class="hdr-pm-logout" id="hdr-pm-logout">Çıkış Yap</button>
        </div>
      `;

      profileMenuEl.querySelectorAll('[data-pm-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-pm-act');
          closeProfileMenu();
          openStudio(target);
        });
      });

      document.getElementById('hdr-pm-logout').addEventListener('click', async () => {
        closeProfileMenu();
        await handleLogout();
      });

      profileMenuEl.hidden = false;
      if (hdrBtn) hdrBtn.setAttribute('aria-expanded', 'true');
    }

    if (hdrBtn) {
      hdrBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!currentUser) {
          // STRICT AUTH GATE: Guest clicking profile/login ONLY sees the Login/Signup dialog!
          openAuthGate();
          return;
        }
        if (isMenuOpen) closeProfileMenu();
        else openProfileMenu();
      });
    }

    document.addEventListener('click', (e) => {
      if (isMenuOpen && accountWrap && !accountWrap.contains(e.target)) {
        closeProfileMenu();
      }
    });

    // -----------------------------------------------------------------------
    // 2. Refined Editorial Invitation Strip (Fasıl I & Fasıl VI)
    // -----------------------------------------------------------------------
    function renderEditorialStrips() {
      const mounts = [
        { parentId: 'atlas', id: 'comm-home-banner' },
        { parentId: 'analytics', id: 'comm-archive-banner' }
      ];
      mounts.forEach(({ parentId, id }) => {
        const parent = document.getElementById(parentId);
        if (!parent) return;
        let el = document.getElementById(id);
        if (!el) {
          el = document.createElement('div');
          el.id = id;
          el.className = 'comm-archive-banner';
          parent.appendChild(el);
        }
        if (currentUser) {
          el.innerHTML = `
            <div>
              <span class="comm-eyebrow">AÇIK KAYNAK TOPLULUK · HOŞ GELDİN, ${esc(currentUser.name).toUpperCase()}</span>
              <h3>Anadolu Seyahatnamesi’ne Katkıda Bulun</h3>
              <p>81 il için yeni yer, lezzet veya düzeltme talebi gönder, topluluk önerilerini oyla ya da editör ekibine başvur.</p>
            </div>
            <div class="comm-archive-actions">
              <button type="button" class="btn btn-ink" data-strip-act="hub">Üye Paneli</button>
              <button type="button" class="btn" data-strip-act="contrib">Katkı Talebi</button>
              <button type="button" class="btn" data-strip-act="board">Topluluk Panosu</button>
              ${
                currentUser.isAdmin
                  ? '<a href="admin/" class="btn">Yönetim Merkezi ↗</a>'
                  : '<button type="button" class="btn" data-strip-act="apply">Editör Başvurusu</button>'
              }
            </div>
          `;
        } else {
          el.innerHTML = `
            <div>
              <span class="comm-eyebrow">AÇIK KAYNAK TOPLULUK · 81 İL ARŞİVİ</span>
              <h3>Seyyah Topluluğuna Katıl</h3>
              <p>Giriş yaparak 81 il arşivine ekleme ve düzenleme talepleri gönderebilir, önerileri oylayabilir ve editör/admin başvurusu yapabilirsiniz.</p>
            </div>
            <div class="comm-archive-actions">
              <button type="button" class="btn btn-ink" data-strip-act="auth">Giriş Yap / Üye Ol</button>
              <button type="button" class="btn" data-strip-act="board">Onaylanan Katkılar</button>
            </div>
          `;
        }
        el.querySelectorAll('[data-strip-act]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const act = btn.getAttribute('data-strip-act');
            if (act === 'auth') openAuthGate();
            else openStudio(act);
          });
        });
      });
    }

    // -----------------------------------------------------------------------
    // 3. Modal Shell (Adapts compactly for Auth Gate vs Studio Views)
    // -----------------------------------------------------------------------
    const backdrop = document.createElement('div');
    backdrop.id = 'comm-backdrop';
    backdrop.className = 'comm-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Dijital Seyyah Üyelik ve Katkı');
    backdrop.innerHTML = '<div class="comm-modal" id="comm-modal"></div>';
    document.body.appendChild(backdrop);

    const modalEl = document.getElementById('comm-modal');

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (isMenuOpen) closeProfileMenu();
        if (isModalOpen) closeModal();
      }
    });

    function updateHeaderButton() {
      const lbl = document.getElementById('btn-header-account-label');
      const av = document.getElementById('btn-header-avatar');
      if (!lbl || !hdrBtn || !av) return;
      if (currentUser) {
        const shortName = String(currentUser.name || currentUser.email || 'Üye').split(' ')[0].slice(0, 14);
        lbl.textContent = `${shortName} ▾`;
        if (currentUser.picture) {
          av.classList.remove('is-initials');
          av.innerHTML = `<img src="${esc(currentUser.picture)}" alt="" style="width:22px;height:22px;border-radius:50%;object-fit:cover;display:block;">`;
        } else {
          av.textContent = initials(currentUser.name || currentUser.email);
          av.classList.add('is-initials');
        }
        hdrBtn.classList.add('is-signed-in');
        hdrBtn.title = `${currentUser.name} — Hesap Menüsü`;
      } else {
        lbl.textContent = 'Giriş Yap';
        av.classList.remove('is-initials');
        av.innerHTML =
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
        hdrBtn.classList.remove('is-signed-in');
        hdrBtn.title = 'Giriş Yap veya Kayıt Ol';
      }
      renderEditorialStrips();
    }

    async function refreshSession() {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          serverBackend = true;
          currentUser = data.user || null;
          updateHeaderButton();
          return;
        }
      } catch (_) {}
      // Free GitHub Pages / static fallback mode
      serverBackend = false;
      currentUser = readLocal(LOCAL_USER_KEY, null);
      updateHeaderButton();
    }

    async function handleLogout() {
      if (serverBackend) {
        try { await apiJson('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (_) {}
      }
      try { localStorage.removeItem(LOCAL_USER_KEY); } catch (_) {}
      currentUser = null;
      myContribs = [];
      myApps = [];
      updateHeaderButton();
      closeModal();
    }

    async function initNetlifyIdentityClient() {
      if (!location.protocol.startsWith('http')) return;
      try {
        identityMod = await import('https://esm.sh/@netlify/identity');
        if (identityMod && typeof identityMod.handleAuthCallback === 'function') {
          const cb = await identityMod.handleAuthCallback().catch(() => null);
          if (cb && cb.type === 'invite' && cb.token) {
            const pw = window.prompt('Davetiye ile hesabınızı tamamlamak için yeni bir parola belirleyin (en az 6 karakter):');
            if (pw && pw.length >= 6 && typeof identityMod.acceptInvite === 'function') {
              await identityMod.acceptInvite(cb.token, pw).catch(() => {});
            }
          }
          if (cb) await refreshSession();
        }
        if (identityMod && typeof identityMod.getSettings === 'function') {
          const settings = await identityMod.getSettings().catch(() => null);
          const ext = settings && settings.external ? settings.external : {};
          oauthProviders = ALL_OAUTH_PROVIDERS.filter((p) => Boolean(ext[p]));
          if (isModalOpen && modalMode === 'auth') renderAuthGateModal();
        }
      } catch (_) {
        identityMod = null;
      }
    }

    async function loadCommunityData() {
      if (!serverBackend) {
        // 100% Free GitHub Pages mode: read live public GitHub Issues + local user records
        myContribs = currentUser ? readLocal(LOCAL_CONTRIBS_KEY, []) : [];
        myApps = currentUser ? readLocal(LOCAL_APPS_KEY, []) : [];
        try {
          const res = await fetch(`https://api.github.com/repos/${GH_REPO}/issues?state=all&per_page=25`);
          if (res.ok) {
            const issues = await res.json();
            boardContribs = (Array.isArray(issues) ? issues : [])
              .filter((it) => !it.pull_request)
              .map((it) => ({
                id: it.number,
                title: it.title,
                details: String(it.body || '').slice(0, 260),
                user_name: (it.user && it.user.login) || 'Seyyah',
                province_name: 'GitHub',
                request_type: 'other',
                status: it.state === 'closed' ? 'approved' : 'planned',
                votes_count: (it.reactions && it.reactions['+1']) || 0,
                created_at: it.created_at,
                html_url: it.html_url
              }));
            return;
          }
        } catch (_) {}
        boardContribs = [];
        return;
      }

      try {
        const pub = await apiJson(`/api/contributions?sort=${encodeURIComponent(boardSort)}`, { method: 'GET' });
        boardContribs = Array.isArray(pub.items) ? pub.items : [];
      } catch (_) {
        boardContribs = [];
      }

      if (currentUser) {
        try {
          const mine = await apiJson('/api/contributions?mine=1', { method: 'GET' });
          myContribs = Array.isArray(mine.items) ? mine.items : [];
        } catch (_) {
          myContribs = [];
        }
        try {
          const apps = await apiJson('/api/admin-applications?mine=1', { method: 'GET' });
          myApps = Array.isArray(apps.items) ? apps.items : [];
        } catch (_) {
          myApps = [];
        }
      } else {
        myContribs = [];
        myApps = [];
      }
    }

    function openAuthGate(afterMode) {
      pendingIntent = afterMode || null;
      modalMode = 'auth';
      authMode = 'login';
      isModalOpen = true;
      modalEl.classList.add('is-compact');
      backdrop.classList.add('open');
      renderModal();
    }

    function openStudio(mode, provinceKey) {
      if (provinceKey) preselectedProvinceKey = provinceKey;
      // Strict gate: member hub, saved, contrib & apply require login first!
      if (!currentUser && (mode === 'hub' || mode === 'saved' || mode === 'contrib' || mode === 'apply')) {
        openAuthGate(mode);
        return;
      }
      modalMode = mode || (currentUser ? 'hub' : 'board');
      isModalOpen = true;
      modalEl.classList.remove('is-compact');
      modalEl.classList.toggle('is-wide', Boolean(currentUser));
      backdrop.classList.add('open');
      renderModal();
      loadCommunityData().then(() => {
        if (isModalOpen && modalMode !== 'auth') {
          renderModal();
        }
      });
    }

    function closeModal() {
      isModalOpen = false;
      backdrop.classList.remove('open');
    }

    async function toggleVote(id) {
      if (!serverBackend) {
        const item = boardContribs.find((c) => Number(c.id) === Number(id));
        if (item && item.html_url) {
          window.open(item.html_url, '_blank', 'noopener');
        }
        return;
      }
      if (!currentUser) {
        openAuthGate('board');
        return;
      }
      try {
        const res = await apiJson(`/api/contributions/${id}/vote`, { method: 'POST', body: '{}' });
        const item = boardContribs.find((c) => Number(c.id) === Number(id));
        if (item) {
          item.votes_count = res.votes_count;
          item.user_voted = res.voted;
        }
        renderModal();
      } catch (_) {}
    }

    // -----------------------------------------------------------------------
    // 4. Focused Modal Renderers
    // -----------------------------------------------------------------------
    function renderModal() {
      if (modalMode === 'auth') {
        modalEl.classList.remove('is-wide');
        renderAuthGateModal();
        return;
      }

      const provinces = (api.state && api.state.list ? api.state.list : [])
        .slice()
        .sort((a, b) => a.plate - b.plate);

      const memberTabs = currentUser
        ? `
          <nav class="comm-tabs comm-hub-tabs" role="tablist">
            <button type="button" class="comm-tab ${modalMode === 'hub' ? 'active' : ''}" data-hub-tab="hub">Seyyah Kartım &amp; 81 İl</button>
            <button type="button" class="comm-tab ${modalMode === 'saved' ? 'active' : ''}" data-hub-tab="saved">Favoriler &amp; Defter</button>
            <button type="button" class="comm-tab ${modalMode === 'contrib' ? 'active' : ''}" data-hub-tab="contrib">Katkı Talebi</button>
            <button type="button" class="comm-tab ${modalMode === 'board' ? 'active' : ''}" data-hub-tab="board">Topluluk Panosu</button>
            <button type="button" class="comm-tab ${modalMode === 'apply' ? 'active' : ''}" data-hub-tab="apply">${currentUser.isAdmin ? 'Yönetim' : 'Editör Başvurusu'}</button>
          </nav>
        `
        : '';

      const headAvatar =
        currentUser && currentUser.picture
          ? `<img src="${esc(currentUser.picture)}" alt="" class="hub-head-avatar">`
          : currentUser
          ? `<span class="comm-avatar-badge hub-head-avatar">${esc(initials(currentUser.name || currentUser.email))}</span>`
          : '';

      modalEl.innerHTML = `
        <header class="comm-head">
          <div style="display:flex;align-items:center;gap:12px;">
            ${headAvatar}
            <div>
              <p class="comm-eyebrow">${currentUser ? `SEYYAH ÜYE PANELİ · ${esc(memberCodeFromEmail(currentUser.email))}` : 'AÇIK KAYNAK TOPLULUK PANOSU'}</p>
              <h3>${currentUser ? esc(currentUser.name) : 'Onaylanan Topluluk Katkıları'}</h3>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${currentUser && currentUser.isAdmin ? '<a href="admin/" class="btn btn-sm btn-ink">Yönetim Paneli ↗</a>' : ''}
            <button type="button" class="comm-close" id="comm-close-btn" aria-label="Kapat">&times;</button>
          </div>
        </header>
        ${memberTabs}
        <div class="comm-body" id="comm-body"></div>
      `;
      document.getElementById('comm-close-btn').addEventListener('click', closeModal);
      modalEl.querySelectorAll('[data-hub-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          modalMode = btn.getAttribute('data-hub-tab');
          renderModal();
        });
      });

      const body = document.getElementById('comm-body');
      if (modalMode === 'hub') renderMemberHubBody(body, provinces);
      else if (modalMode === 'saved') renderMemberSavedBody(body, provinces);
      else if (modalMode === 'contrib') renderContribBody(body, provinces);
      else if (modalMode === 'board') renderBoardBody(body);
      else if (modalMode === 'apply') renderApplyBody(body);
    }

    function renderMemberHubBody(body, provinces) {
      const visitedSet = new Set(readLocal(MEMBER_VISITED_KEY, []));
      const favs = readLocal(FAVS_KEY, []);
      const notesMap = readLocal(NOTES_KEY, {});
      const notesCount = Object.keys(notesMap).filter((k) => notesMap[k] && String(notesMap[k]).trim()).length;
      const visitedCount = visitedSet.size;
      const pct = ((visitedCount / 81) * 100).toFixed(1);
      const rank = computeMemberRank(visitedCount);

      body.innerHTML = `
        <div class="hub-hero-card">
          <div class="hub-hero-top">
            <div>
              <span class="hub-rank-pill">${esc(rank.title)}</span>
              <h4>${esc(currentUser.name)} — Kişisel Anadolu Pasaportu</h4>
              <p>${esc(currentUser.email)} · ${currentUser.isAdmin ? 'Yönetici Hesabı' : 'Doğrulanmış Üye'}</p>
            </div>
            <button type="button" class="btn btn-ink btn-sm" id="hub-dl-card">Seyyah Kartımı İndir (PNG)</button>
          </div>
          <div class="hub-kpi-grid">
            <div class="hub-kpi"><span>Gezdiğim İller</span><strong>${visitedCount} / 81</strong><em>%${pct} · Sonraki hedef: ${rank.next}</em></div>
            <div class="hub-kpi"><span>Favori İllerim</span><strong>${Array.isArray(favs) ? favs.length : 0}</strong><em>Yıldızlı menziller</em></div>
            <div class="hub-kpi"><span>Not Defterim</span><strong>${notesCount}</strong><em>Kayıtlı il notu</em></div>
            <div class="hub-kpi"><span>Katkı Taleplerim</span><strong>${myContribs.length}</strong><em>Açık kaynak öneri</em></div>
          </div>
        </div>

        <div class="hub-stamp-head">
          <div>
            <h4>Kişisel 01–81 İl Mühür Panon</h4>
            <p>Kendi gezdiğin illere tıklayarak kişisel seyahat haritanı ve Seyyah Rütbeni anında güncelle.</p>
          </div>
          ${visitedCount > 0 ? '<button type="button" class="btn btn-sm" id="hub-clear-stamps">Mühürleri Sıfırla</button>' : ''}
        </div>
        <div class="hub-stamp-grid">
          ${provinces
            .map((p) => {
              const on = visitedSet.has(p.key);
              return `<button type="button" class="hub-stamp ${on ? 'is-on' : ''}" data-stamp-key="${esc(p.key)}" title="${esc(p.name)} (${esc(p.region)})">
                <b>${String(p.plate).padStart(2, '0')}</b>
                <span>${esc(p.name)}</span>
              </button>`;
            })
            .join('')}
        </div>
      `;

      document.getElementById('hub-dl-card').addEventListener('click', () => {
        downloadMemberCardPng(currentUser, visitedCount, Array.isArray(favs) ? favs.length : 0, myContribs.length);
      });

      const clrBtn = document.getElementById('hub-clear-stamps');
      if (clrBtn) {
        clrBtn.addEventListener('click', () => {
          writeLocal(MEMBER_VISITED_KEY, []);
          renderMemberHubBody(body, provinces);
        });
      }

      body.querySelectorAll('[data-stamp-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-stamp-key');
          const cur = new Set(readLocal(MEMBER_VISITED_KEY, []));
          if (cur.has(key)) cur.delete(key);
          else cur.add(key);
          writeLocal(MEMBER_VISITED_KEY, Array.from(cur));
          renderMemberHubBody(body, provinces);
        });
      });
    }

    function renderMemberSavedBody(body, provinces) {
      const favKeys = Array.isArray(readLocal(FAVS_KEY, [])) ? readLocal(FAVS_KEY, []) : [];
      const notesMap = readLocal(NOTES_KEY, {});
      const provByKey = Object.fromEntries(provinces.map((p) => [p.key, p]));

      const favItems = favKeys.map((k) => provByKey[k]).filter(Boolean);
      const noteEntries = Object.entries(notesMap).filter(([, v]) => v && String(v).trim());

      body.innerHTML = `
        <h4 class="comm-sec-title">Favori İllerim (${favItems.length})</h4>
        ${
          favItems.length
            ? `<div class="hub-fav-grid">${favItems
                .map(
                  (p) => `
                <article class="hub-fav-card">
                  <img src="${esc(p.banner_rel || 'assets/banner.jpg')}" alt="${esc(p.name)}">
                  <div class="hub-fav-body">
                    <strong>${String(p.plate).padStart(2, '0')} · ${esc(p.name)}</strong>
                    <span>${esc(p.region)}</span>
                    <div class="hub-fav-actions">
                      <button type="button" class="btn btn-sm btn-ink" data-open-prov="${esc(p.key)}">Dosyayı Aç</button>
                      <button type="button" class="btn btn-sm" data-unfav="${esc(p.key)}">Çıkar</button>
                    </div>
                  </div>
                </article>`
                )
                .join('')}</div>`
            : '<p class="comm-empty" style="margin-bottom:16px;">Henüz favori il eklemediniz. Herhangi bir ilin detay dosyasında yıldız simgesine tıklayarak buraya ekleyebilirsiniz.</p>'
        }

        <h4 class="comm-sec-title" style="margin-top:20px;">Kişisel Seyahat Notlarım (${noteEntries.length})</h4>
        ${
          noteEntries.length
            ? `<div class="comm-cards">${noteEntries
                .map(([k, txt]) => {
                  const p = provByKey[k];
                  return `
                    <article class="comm-item">
                      <div class="comm-item-top">
                        <strong>${p ? `${String(p.plate).padStart(2, '0')} · ${esc(p.name)}` : esc(k)}</strong>
                        ${p ? `<button type="button" class="btn btn-sm" data-open-prov="${esc(k)}">İl Dosyası →</button>` : ''}
                      </div>
                      <p style="margin-top:6px;">${esc(txt)}</p>
                    </article>`;
                })
                .join('')}</div>`
            : '<p class="comm-empty">Henüz kayıtlı il notunuz yok. İl dosyalarının altındaki kişisel not defterine yazdığınız notlar burada toplanır.</p>'
        }
      `;

      body.querySelectorAll('[data-open-prov]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-open-prov');
          closeModal();
          if (typeof api.openDossier === 'function') api.openDossier(k);
        });
      });

      body.querySelectorAll('[data-unfav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-unfav');
          const next = favKeys.filter((x) => x !== k);
          writeLocal(FAVS_KEY, next);
          renderMemberSavedBody(body, provinces);
        });
      });
    }

    function renderAuthGateModal() {
      const googleClientId = !serverBackend ? getGoogleClientId() : '';
      const oauthHtml = oauthProviders.length
        ? `
          <div class="comm-oauth-grid">
            ${oauthProviders
              .map((p) => {
                const m = OAUTH_META[p] || { label: `${p} ile Devam Et`, svg: '' };
                return `<button type="button" class="comm-oauth-card" data-oauth="${esc(p)}">${m.svg}<span>${esc(m.label)}</span></button>`;
              })
              .join('')}
          </div>
          <div class="comm-divider"><span>veya e-posta ile</span></div>
        `
        : googleClientId
        ? `
          <div class="comm-oauth-grid">
            <div id="comm-google-gis-btn" style="display:flex;justify-content:center;min-height:42px;"></div>
          </div>
          <div class="comm-divider"><span>veya e-posta ile</span></div>
        `
        : '';

      const intentHint =
        pendingIntent === 'contrib'
          ? 'Katkı / düzenleme talebi göndermek için önce giriş yapın.'
          : pendingIntent === 'apply'
          ? 'Admin / editör başvurusu yapmak için önce giriş yapın.'
          : 'Dijital Seyyah hesabınızla giriş yapın veya ücretsiz üye olun.';

      modalEl.innerHTML = `
        <header class="comm-head comm-head-auth">
          <div>
            <p class="comm-eyebrow">DİJİTAL SEYYAH HESABI</p>
            <h3>${authMode === 'signup' ? 'Yeni Hesap Oluştur' : 'Giriş Yap'}</h3>
          </div>
          <button type="button" class="comm-close" id="comm-close-btn" aria-label="Kapat">&times;</button>
        </header>
        <div class="comm-body">
          <p class="comm-lead">${esc(intentHint)}</p>
          ${oauthHtml}
          <div class="comm-segmented" role="tablist">
            <button type="button" class="${authMode === 'login' ? 'active' : ''}" data-auth-mode="login">Giriş Yap</button>
            <button type="button" class="${authMode === 'signup' ? 'active' : ''}" data-auth-mode="signup">Kayıt Ol</button>
          </div>
          <form id="comm-auth-form" class="comm-form">
            ${
              authMode === 'signup'
                ? `
              <label class="comm-label">
                <span>Ad Soyad</span>
                <input type="text" id="comm-name" class="comm-input" placeholder="Örn. Ahmet Yılmaz" required>
              </label>`
                : ''
            }
            <label class="comm-label">
              <span>E-posta</span>
              <input type="email" id="comm-email" class="comm-input" placeholder="ornek@eposta.com" autocomplete="email" required>
            </label>
            <label class="comm-label">
              <span>Parola</span>
              <input type="password" id="comm-pass" class="comm-input" placeholder="En az 6 karakter" autocomplete="${authMode === 'signup' ? 'new-password' : 'current-password'}" minlength="6" required>
            </label>
            <div class="comm-msg" id="comm-auth-msg"></div>
            <button type="submit" class="btn btn-ink" id="comm-auth-submit" style="width:100%;height:42px;">
              ${authMode === 'signup' ? 'Ücretsiz Hesap Oluştur' : 'Giriş Yap'}
            </button>
          </form>
        </div>
      `;

      document.getElementById('comm-close-btn').addEventListener('click', closeModal);
      modalEl.querySelectorAll('[data-auth-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          authMode = btn.getAttribute('data-auth-mode');
          renderAuthGateModal();
        });
      });

      modalEl.querySelectorAll('[data-oauth]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const provider = btn.getAttribute('data-oauth');
          if (identityMod && typeof identityMod.oauthLogin === 'function') {
            identityMod.oauthLogin(provider);
          }
        });
      });

      // Render official Google Identity Services button on GitHub Pages when Client ID is configured
      const gisSlot = document.getElementById('comm-google-gis-btn');
      if (gisSlot && googleClientId) {
        loadGoogleGisScript().then((ok) => {
          if (!ok || !document.getElementById('comm-google-gis-btn')) return;
          try {
            window.google.accounts.id.initialize({
              client_id: googleClientId,
              callback: async (response) => {
                const claims = decodeJwtPayload(response && response.credential);
                if (!claims || !claims.email) return;
                const isOwner = String(claims.email || '').trim().toLowerCase() === OWNER_EMAIL;
                currentUser = {
                  id: `google-${claims.sub || claims.email}`,
                  email: claims.email,
                  name: claims.name || claims.email.split('@')[0],
                  picture: claims.picture || '',
                  provider: 'google',
                  roles: isOwner ? ['member', 'admin'] : ['member'],
                  isAdmin: isOwner
                };
                writeLocal(LOCAL_USER_KEY, currentUser);
                updateHeaderButton();
                await loadCommunityData();
                if (pendingIntent) {
                  const target = pendingIntent;
                  pendingIntent = null;
                  openStudio(target);
                } else {
                  closeModal();
                }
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

      document.getElementById('comm-auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const msgEl = document.getElementById('comm-auth-msg');
        const submitBtn = document.getElementById('comm-auth-submit');
        msgEl.className = 'comm-msg';
        msgEl.textContent = '';
        submitBtn.disabled = true;

        const payload = {
          email: document.getElementById('comm-email').value,
          password: document.getElementById('comm-pass').value
        };
        if (authMode === 'signup') payload.name = document.getElementById('comm-name').value;

        try {
          if (!serverBackend) {
            // Free GitHub Pages member session (stored locally; contributions submit to real GitHub Issues)
            const cleanEmail = String(payload.email || '').trim().toLowerCase();
            const cleanName = String(payload.name || cleanEmail.split('@')[0] || 'Seyyah').trim();
            const isOwner = cleanEmail === OWNER_EMAIL;
            currentUser = {
              id: `local-${cleanEmail}`,
              email: cleanEmail,
              name: cleanName,
              roles: isOwner ? ['member', 'admin'] : ['member'],
              isAdmin: isOwner
            };
            writeLocal(LOCAL_USER_KEY, currentUser);
            updateHeaderButton();
            await loadCommunityData();
            if (pendingIntent) {
              const target = pendingIntent;
              pendingIntent = null;
              openStudio(target);
            } else {
              closeModal();
            }
            return;
          }

          const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
          const res = await apiJson(endpoint, { method: 'POST', body: JSON.stringify(payload) });
          if (res.needsConfirm) {
            msgEl.className = 'comm-msg is-ok';
            msgEl.textContent = res.message || 'E-posta onay bağlantısı gönderildi.';
            submitBtn.disabled = false;
            return;
          }
          currentUser = res.user || null;
          if (!currentUser) await refreshSession();
          updateHeaderButton();
          await loadCommunityData();
          if (pendingIntent) {
            const target = pendingIntent;
            pendingIntent = null;
            openStudio(target);
          } else {
            closeModal();
          }
        } catch (err) {
          msgEl.className = 'comm-msg is-err';
          msgEl.textContent = err.message || 'Giriş yapılamadı.';
          submitBtn.disabled = false;
        }
      });
    }

    function renderContribBody(body, provinces) {
      const selectedKey = preselectedProvinceKey || (provinces[0] && provinces[0].key) || '';
      body.innerHTML = `
        <p class="comm-lead">
          81 il arşivine yeni bir mekân, lezzet, kütüphane notu veya düzeltme önerin. Editör onayından sonra topluluk panosunda ve arşivde yayınlanır.
        </p>
        <form id="comm-contrib-form" class="comm-form">
          <div class="comm-grid-2">
            <label class="comm-label">
              <span>Talep Türü</span>
              <select id="comm-c-type" class="comm-input">
                ${REQUEST_TYPES.map((t) => `<option value="${esc(t.value)}">${esc(t.label)}</option>`).join('')}
              </select>
            </label>
            <label class="comm-label">
              <span>İlgili İl</span>
              <select id="comm-c-prov" class="comm-input">
                ${provinces
                  .map(
                    (p) =>
                      `<option value="${esc(p.key)}" data-pname="${esc(p.name)}" ${p.key === selectedKey ? 'selected' : ''}>${String(p.plate).padStart(2, '0')} · ${esc(p.name)}</option>`
                  )
                  .join('')}
              </select>
            </label>
          </div>
          <label class="comm-label">
            <span>Öneri Başlığı</span>
            <input type="text" id="comm-c-title" class="comm-input" placeholder="Örn. Sille Antik Kenti veya Yeni Kütüphane Notu" maxlength="140" required>
          </label>
          <label class="comm-label">
            <span>Detaylı Açıklama / Düzeltme İçeriği</span>
            <textarea id="comm-c-details" class="comm-textarea" rows="4" placeholder="Eklenmesini veya düzeltilmesini istediğiniz bilgiyi, adres/not detaylarını yazın…" maxlength="2000" required></textarea>
          </label>
          <label class="comm-label">
            <span>Kaynak Bağlantısı (İsteğe Bağlı)</span>
            <input type="url" id="comm-c-url" class="comm-input" placeholder="https://…">
          </label>
          <div class="comm-msg" id="comm-c-msg"></div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="button" class="btn" id="comm-c-cancel">Vazgeç</button>
            <button type="submit" class="btn btn-ink" id="comm-c-submit">Katkı Talebini Gönder</button>
          </div>
        </form>
      `;

      document.getElementById('comm-c-cancel').addEventListener('click', closeModal);
      document.getElementById('comm-contrib-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const msgEl = document.getElementById('comm-c-msg');
        const submitBtn = document.getElementById('comm-c-submit');
        msgEl.className = 'comm-msg';
        msgEl.textContent = '';
        submitBtn.disabled = true;

        const provSel = document.getElementById('comm-c-prov');
        const opt = provSel.options[provSel.selectedIndex];

        const payload = {
          request_type: document.getElementById('comm-c-type').value,
          province_key: provSel.value,
          province_name: opt ? opt.getAttribute('data-pname') : provSel.value,
          title: document.getElementById('comm-c-title').value,
          details: document.getElementById('comm-c-details').value,
          source_url: document.getElementById('comm-c-url').value
        };

        try {
          if (!serverBackend) {
            const issueTitle = `[${payload.province_name}] ${payload.title}`;
            const issueBody = [
              `### Açık Kaynak Katkı Talebi`,
              `- **Gönderen:** ${currentUser ? `${currentUser.name} (${currentUser.email})` : 'Üye'}`,
              `- **İl:** ${payload.province_name} (\`${payload.province_key}\`)`,
              `- **Talep Türü:** ${TYPE_LABELS[payload.request_type] || payload.request_type}`,
              payload.source_url ? `- **Kaynak:** ${payload.source_url}` : '',
              '',
              '### Detaylar',
              payload.details
            ]
              .filter(Boolean)
              .join('\n');

            const ghUrl = buildGithubIssueUrl(issueTitle, issueBody, 'katki-talebi');
            const localList = readLocal(LOCAL_CONTRIBS_KEY, []);
            localList.unshift({
              id: Date.now(),
              ...payload,
              status: 'pending',
              votes_count: 1,
              created_at: new Date().toISOString(),
              gh_url: ghUrl
            });
            writeLocal(LOCAL_CONTRIBS_KEY, localList.slice(0, 40));
            myContribs = localList;
            window.open(ghUrl, '_blank', 'noopener');
            msgEl.className = 'comm-msg is-ok';
            msgEl.textContent = 'Talebiniz kaydedildi ve GitHub katkı sayfası yeni sekmede açıldı! "Submit new issue" butonuna basarak doğrudan arşive iletebilirsiniz.';
            document.getElementById('comm-c-title').value = '';
            document.getElementById('comm-c-details').value = '';
            document.getElementById('comm-c-url').value = '';
            return;
          }

          await apiJson('/api/contributions', {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          await loadCommunityData();
          msgEl.className = 'comm-msg is-ok';
          msgEl.textContent = 'Talebiniz alındı! Durumunu "Topluluk Panosu & Taleplerim" ekranından takip edebilirsiniz.';
          document.getElementById('comm-c-title').value = '';
          document.getElementById('comm-c-details').value = '';
          document.getElementById('comm-c-url').value = '';
        } catch (err) {
          msgEl.className = 'comm-msg is-err';
          msgEl.textContent = err.message || 'Talep gönderilemedi.';
        } finally {
          submitBtn.disabled = false;
        }
      });
    }

    function renderBoardBody(body) {
      const showMine = currentUser && boardView === 'mine';
      body.innerHTML = `
        <div class="comm-board-bar">
          <div class="comm-subtabs" style="margin:0;">
            <button type="button" class="btn btn-sm ${!showMine ? 'btn-ink' : ''}" data-bview="public">Onaylananlar (${boardContribs.length})</button>
            ${currentUser ? `<button type="button" class="btn btn-sm ${showMine ? 'btn-ink' : ''}" data-bview="mine">Taleplerim (${myContribs.length})</button>` : ''}
          </div>
          <div class="comm-subtabs" style="margin:0;">
            ${
              !showMine
                ? `<button type="button" class="btn btn-sm ${boardSort === 'top' ? 'btn-ink' : ''}" data-bsort="top">Popüler</button>
                   <button type="button" class="btn btn-sm ${boardSort === 'newest' ? 'btn-ink' : ''}" data-bsort="newest">Yeni</button>`
                : ''
            }
            <button type="button" class="btn btn-sm btn-ink" id="comm-board-new">+ Katkı Öner</button>
          </div>
        </div>
        <div class="comm-cards">
          ${
            showMine
              ? myContribs.length
                ? myContribs
                    .map(
                      (c) => `
                    <article class="comm-item">
                      <div class="comm-item-top">
                        <strong>${esc(c.title)}</strong>
                        ${statusBadge(c.status)}
                      </div>
                      <div class="comm-item-meta">${esc(c.province_name)} · ${esc(TYPE_LABELS[c.request_type] || c.request_type)} · ▲ ${Number(c.votes_count) || 0} oy · ${esc(formatDate(c.created_at))}</div>
                      <p>${esc(c.details)}</p>
                      ${c.admin_note ? `<div class="comm-admin-note"><strong>Editör Notu:</strong> ${esc(c.admin_note)}</div>` : ''}
                    </article>`
                    )
                    .join('')
                : '<p class="comm-empty">Henüz gönderdiğiniz bir talep yok.</p>'
              : boardContribs.length
              ? boardContribs
                  .map(
                    (c) => `
                  <article class="comm-board-card">
                    <button type="button" class="comm-vote-btn ${c.user_voted ? 'is-voted' : ''}" data-vote-id="${c.id}" title="Desteklemek için oy ver">
                      <span class="comm-vote-arrow">▲</span>
                      <strong>${Number(c.votes_count) || 0}</strong>
                    </button>
                    <div class="comm-board-content">
                      <div class="comm-item-top">
                        <strong>${esc(c.title)}</strong>
                        ${statusBadge(c.status)}
                      </div>
                      <div class="comm-item-meta">${esc(c.province_name)} · ${esc(TYPE_LABELS[c.request_type] || c.request_type)} · ${esc(c.user_name)} · ${esc(formatDate(c.created_at))}</div>
                      <p>${esc(c.details)}</p>
                    </div>
                  </article>`
                  )
                  .join('')
              : '<p class="comm-empty">Henüz topluluk panosunda yayınlanmış katkı yok. İlk öneriyi siz gönderebilirsiniz!</p>'
          }
        </div>
      `;

      body.querySelectorAll('[data-bview]').forEach((btn) => {
        btn.addEventListener('click', () => {
          boardView = btn.getAttribute('data-bview');
          renderBoardBody(body);
        });
      });

      body.querySelectorAll('[data-bsort]').forEach((btn) => {
        btn.addEventListener('click', () => {
          boardSort = btn.getAttribute('data-bsort');
          loadCommunityData().then(() => { if (isModalOpen && modalMode === 'board') renderModal(); });
        });
      });

      document.getElementById('comm-board-new').addEventListener('click', () => openStudio('contrib'));
      body.querySelectorAll('[data-vote-id]').forEach((btn) => {
        btn.addEventListener('click', () => toggleVote(btn.getAttribute('data-vote-id')));
      });
    }

    function renderApplyBody(body) {
      if (currentUser && currentUser.isAdmin) {
        body.innerHTML = `
          <div class="comm-admin-box">
            <h4>Yönetici Yetkiniz Aktif</h4>
            <p>Dijital Seyyah editör/yönetici ekibindesiniz. Gelen talepleri Yönetim Panelinden inceleyebilirsiniz.</p>
            <a href="admin/" class="btn btn-ink">Yönetim Panelini Aç ↗</a>
          </div>
        `;
        return;
      }

      const hasPending = myApps.some((a) => a.status === 'pending');

      body.innerHTML = `
        <p class="comm-lead">
          81 il arşivini güncel tutmak, topluluk katkılarını incelemek ve editör/admin olarak görev almak için başvurun.
        </p>
        ${
          hasPending
            ? '<div class="comm-msg is-ok" style="margin-bottom:12px;">İncelemede olan bir yönetici başvurunuz bulunuyor. Sonuçlandığında burada görünecektir.</div>'
            : `
          <form id="comm-apply-form" class="comm-form">
            <label class="comm-label">
              <span>En Hakim Olduğunuz Bölge</span>
              <select id="comm-a-region" class="comm-input">
                ${REGIONS.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
              </select>
            </label>
            <label class="comm-label">
              <span>Seyahat / İçerik / Açık Kaynak Deneyiminiz</span>
              <textarea id="comm-a-exp" class="comm-textarea" rows="3" placeholder="Gezdiğiniz iller, yazı/fotoğraf veya açık kaynak deneyiminiz…" maxlength="1000" required></textarea>
            </label>
            <label class="comm-label">
              <span>Neden Editör / Admin Olmak İstiyorsunuz?</span>
              <textarea id="comm-a-mot" class="comm-textarea" rows="3" placeholder="Dijital Seyyah projesine nasıl katkı sağlamak istersiniz?" maxlength="1500" required></textarea>
            </label>
            <div class="comm-msg" id="comm-a-msg"></div>
            <button type="submit" class="btn btn-ink" id="comm-a-submit">Admin Başvurusu Gönder</button>
          </form>
        `
        }
        ${
          myApps.length
            ? `
          <h4 class="comm-sec-title" style="margin-top:16px;">Başvuru Geçmişim</h4>
          <div class="comm-cards">
            ${myApps
              .map(
                (a) => `
              <article class="comm-item">
                <div class="comm-item-top">
                  <strong>${esc(a.favorite_region || 'Anadolu Editörü')}</strong>
                  ${statusBadge(a.status)}
                </div>
                <div class="comm-item-meta">${esc(formatDate(a.created_at))}</div>
                <p>${esc(a.motivation)}</p>
                ${a.admin_note ? `<div class="comm-admin-note"><strong>Yönetici Notu:</strong> ${esc(a.admin_note)}</div>` : ''}
              </article>`
              )
              .join('')}
          </div>`
            : ''
        }
      `;

      const form = document.getElementById('comm-apply-form');
      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const msgEl = document.getElementById('comm-a-msg');
          const submitBtn = document.getElementById('comm-a-submit');
          msgEl.className = 'comm-msg';
          msgEl.textContent = '';
          submitBtn.disabled = true;

          const appPayload = {
            favorite_region: document.getElementById('comm-a-region').value,
            experience: document.getElementById('comm-a-exp').value,
            motivation: document.getElementById('comm-a-mot').value
          };

          try {
            if (!serverBackend) {
              const issueTitle = `[Admin Başvurusu] ${currentUser ? currentUser.name : 'Üye'} — ${appPayload.favorite_region}`;
              const issueBody = [
                `### Editör / Admin Başvurusu`,
                `- **Aday:** ${currentUser ? `${currentUser.name} (${currentUser.email})` : 'Üye'}`,
                `- **Hakim Olduğu Bölge:** ${appPayload.favorite_region}`,
                '',
                '### Seyahat & Açık Kaynak Deneyimi',
                appPayload.experience,
                '',
                '### Motivasyon',
                appPayload.motivation
              ].join('\n');
              const ghUrl = buildGithubIssueUrl(issueTitle, issueBody, 'admin-basvurusu');
              const localApps = readLocal(LOCAL_APPS_KEY, []);
              localApps.unshift({
                id: Date.now(),
                ...appPayload,
                status: 'pending',
                created_at: new Date().toISOString()
              });
              writeLocal(LOCAL_APPS_KEY, localApps.slice(0, 10));
              myApps = localApps;
              window.open(ghUrl, '_blank', 'noopener');
              renderModal();
              return;
            }

            await apiJson('/api/admin-applications', {
              method: 'POST',
              body: JSON.stringify(appPayload)
            });
            await loadCommunityData();
            renderModal();
          } catch (err) {
            msgEl.className = 'comm-msg is-err';
            msgEl.textContent = err.message || 'Başvuru gönderilemedi.';
            submitBtn.disabled = false;
          }
        });
      }
    }

    // Hook api.openDossier to add a clean "Katkı / Düzenleme Öner" button inside each city dossier
    if (typeof api.openDossier === 'function') {
      const prevOpen = api.openDossier;
      api.openDossier = function (key) {
        const ret = prevOpen.apply(this, arguments);
        try {
          const modal = document.getElementById('dossier-modal');
          const heroText = modal && modal.querySelector('.dossier-hero-text');
          if (heroText && !modal.querySelector('.dossier-contrib-btn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dossier-ai-btn dossier-contrib-btn';
            btn.style.marginLeft = '8px';
            btn.innerHTML = '✎ Katkı / Düzenleme Öner';
            btn.addEventListener('click', () => {
              api.closeDossier();
              openStudio('contrib', key);
            });
            heroText.appendChild(btn);
          }
        } catch (_) {}
        return ret;
      };
    }

    renderEditorialStrips();
    refreshSession();
    initNetlifyIdentityClient();

    window.SEYYAH_COMMUNITY = {
      openAuth: openAuthGate,
      open: openStudio,
      close: closeModal,
      getUser: () => currentUser
    };
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.community = { init };
})();
