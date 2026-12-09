/* ==========================================================================
   Dijital Seyyah — Topluluk Girişi, Açık Kaynak Katkı Panosu & Admin Başvurusu (v83)
   Synthesized from:
     - getfider/fider (community contribution board, upvoting, status lifecycle)
     - sveltia/sveltia-cms (editorial workflow: pending -> planned -> approved)
     - Netlify Identity + Netlify Postgres (@netlify/identity, @netlify/database)
   ========================================================================== */
(function () {
  'use strict';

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
    let identityMod = null;
    let oauthProviders = [];
    let isOpen = false;
    let activeTab = 'board'; // 'board' | 'contrib' | 'mine' | 'apply' | 'auth'
    let boardSort = 'top'; // 'top' | 'newest'
    let authMode = 'login';
    let preselectedProvinceKey = '';
    let myContribs = [];
    let boardContribs = [];
    let myApps = [];

    // 1. Header Account / Contribute Pill
    const headerActions = document.querySelector('.header-actions');
    let hdrBtn = document.getElementById('btn-header-account');
    if (headerActions && !hdrBtn) {
      hdrBtn = document.createElement('button');
      hdrBtn.type = 'button';
      hdrBtn.id = 'btn-header-account';
      hdrBtn.className = 'btn-hdr-account';
      hdrBtn.title = 'Giriş Yap veya Katkı Gönder';
      hdrBtn.innerHTML =
        '<span class="comm-avatar-dot" id="btn-header-avatar" aria-hidden="true">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' +
        '</span>' +
        '<span id="btn-header-account-label">Giriş / Katkı</span>';
      hdrBtn.addEventListener('click', () => openModal(currentUser ? 'board' : 'auth'));
      const aiBtn = document.getElementById('btn-header-ai');
      if (aiBtn && aiBtn.nextSibling) {
        headerActions.insertBefore(hdrBtn, aiBtn.nextSibling);
      } else {
        headerActions.insertBefore(hdrBtn, headerActions.firstChild);
      }
    }

    // 2. Prominent Open-Source Community Callout on Fasıl I (#atlas) + Fasıl VI (#analytics)
    const atlasSec = document.getElementById('atlas');
    if (atlasSec && !document.getElementById('comm-home-banner')) {
      const homeBanner = document.createElement('div');
      homeBanner.id = 'comm-home-banner';
      homeBanner.className = 'comm-archive-banner';
      homeBanner.innerHTML = `
        <div>
          <span class="comm-eyebrow">AÇIK KAYNAK TOPLULUK · ÜYELİK &amp; KATKI</span>
          <h3>Giriş Yap, 81 İl Arşivine Katkıda Bulun veya Admin Başvurusu Yap</h3>
          <p>Üye olduktan sonra yeni yer, lezzet, kütüphane veya düzeltme talebi gönderebilir; topluluk önerilerini oylayabilir ya da editör/admin ekibine başvurabilirsiniz.</p>
        </div>
        <div class="comm-archive-actions">
          <button type="button" class="btn btn-ink" id="btn-home-auth">Giriş Yap / Kayıt Ol</button>
          <button type="button" class="btn" id="btn-home-contrib">+ Katkı / Düzenleme Talebi</button>
          <button type="button" class="btn" id="btn-home-apply">Admin Başvurusu</button>
          <button type="button" class="btn" id="btn-home-board">Topluluk Panosu</button>
        </div>
      `;
      atlasSec.appendChild(homeBanner);
      document.getElementById('btn-home-auth').addEventListener('click', () => openModal(currentUser ? 'board' : 'auth'));
      document.getElementById('btn-home-contrib').addEventListener('click', () => openModal(currentUser ? 'contrib' : 'auth'));
      document.getElementById('btn-home-apply').addEventListener('click', () => openModal(currentUser ? 'apply' : 'auth'));
      document.getElementById('btn-home-board').addEventListener('click', () => openModal('board'));
    }

    const analyticsSec = document.getElementById('analytics');
    if (analyticsSec && !document.getElementById('comm-archive-banner')) {
      const banner = document.createElement('div');
      banner.id = 'comm-archive-banner';
      banner.className = 'comm-archive-banner';
      banner.innerHTML = `
        <div>
          <span class="comm-eyebrow">AÇIK KAYNAK TOPLULUK · 81 İL ARŞİVİ</span>
          <h3>Anadolu Seyahatnamesi’ne Katkıda Bulunun</h3>
          <p>Üye olarak 81 il için yeni yer, lezzet, kütüphane veya düzeltme talebi gönderin, topluluk önerilerini oylayın ya da editör ekibine başvurun.</p>
        </div>
        <div class="comm-archive-actions">
          <button type="button" class="btn btn-ink" id="btn-banner-contrib">Katkı / Düzenleme Öner</button>
          <button type="button" class="btn" id="btn-banner-board">Topluluk Panosu</button>
          <button type="button" class="btn" id="btn-banner-apply">Editör / Admin Başvurusu</button>
        </div>
      `;
      analyticsSec.appendChild(banner);
      document.getElementById('btn-banner-contrib').addEventListener('click', () => openModal(currentUser ? 'contrib' : 'auth'));
      document.getElementById('btn-banner-board').addEventListener('click', () => openModal('board'));
      document.getElementById('btn-banner-apply').addEventListener('click', () => openModal(currentUser ? 'apply' : 'auth'));
    }

    // 3. Modal DOM
    const backdrop = document.createElement('div');
    backdrop.id = 'comm-backdrop';
    backdrop.className = 'comm-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Seyyah Topluluk & Katkı Merkezi');
    backdrop.innerHTML = '<div class="comm-modal" id="comm-modal"></div>';
    document.body.appendChild(backdrop);

    const modalEl = document.getElementById('comm-modal');

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) closeModal();
    });

    function updateHeaderButton() {
      const lbl = document.getElementById('btn-header-account-label');
      const av = document.getElementById('btn-header-avatar');
      if (!lbl || !hdrBtn || !av) return;
      if (currentUser) {
        const shortName = String(currentUser.name || currentUser.email || 'Üye').split(' ')[0].slice(0, 14);
        lbl.textContent = shortName;
        av.textContent = initials(currentUser.name || currentUser.email);
        av.classList.add('is-initials');
        hdrBtn.classList.add('is-signed-in');
        hdrBtn.title = `${currentUser.name} — Katkı Panosu & Profil`;
      } else {
        lbl.textContent = 'Giriş / Katkı';
        av.classList.remove('is-initials');
        av.innerHTML =
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
        hdrBtn.classList.remove('is-signed-in');
        hdrBtn.title = 'Giriş Yap veya Katkı Gönder';
      }
    }

    async function refreshSession() {
      try {
        const data = await apiJson('/api/auth/me', { method: 'GET' });
        currentUser = data.user || null;
      } catch (_) {
        currentUser = null;
      }
      updateHeaderButton();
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
          oauthProviders = ['google', 'github'].filter((p) => Boolean(ext[p]));
        }
      } catch (_) {
        identityMod = null;
      }
    }

    async function loadCommunityData() {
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

    function openModal(tab, provinceKey) {
      if (provinceKey) preselectedProvinceKey = provinceKey;
      activeTab = tab || (currentUser ? 'board' : 'auth');
      if (!currentUser && (activeTab === 'contrib' || activeTab === 'mine' || activeTab === 'apply')) {
        activeTab = 'auth';
      }
      isOpen = true;
      backdrop.classList.add('open');
      renderModal();
      loadCommunityData().then(() => {
        if (isOpen && (activeTab === 'board' || activeTab === 'mine' || activeTab === 'apply')) {
          renderModal();
        }
      });
    }

    function closeModal() {
      isOpen = false;
      backdrop.classList.remove('open');
    }

    async function toggleVote(id) {
      if (!currentUser) {
        activeTab = 'auth';
        renderModal();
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

    function renderModal() {
      const provinces = (api.state && api.state.list ? api.state.list : [])
        .slice()
        .sort((a, b) => a.plate - b.plate);

      const userBar = currentUser
        ? `
          <div class="comm-user-bar">
            <div class="comm-user-info">
              <span class="comm-avatar-badge">${esc(initials(currentUser.name || currentUser.email))}</span>
              <strong>${esc(currentUser.name)}</strong>
              <span>${esc(currentUser.email)}</span>
              <span class="comm-role-tag ${currentUser.isAdmin ? 'is-admin' : ''}">${currentUser.isAdmin ? 'Yönetici' : 'Üye'}</span>
            </div>
            <div class="comm-user-actions">
              ${currentUser.isAdmin ? '<a href="admin/" class="btn btn-sm btn-ink">Yönetim Paneli ↗</a>' : ''}
              <button type="button" class="btn btn-sm" id="comm-logout-btn">Çıkış</button>
            </div>
          </div>
        `
        : '';

      const tabsHtml = currentUser
        ? `
          <nav class="comm-tabs" role="tablist">
            <button type="button" class="comm-tab ${activeTab === 'board' ? 'active' : ''}" data-comm-tab="board">Topluluk Panosu (${boardContribs.length})</button>
            <button type="button" class="comm-tab ${activeTab === 'contrib' ? 'active' : ''}" data-comm-tab="contrib">+ Katkı Öner</button>
            <button type="button" class="comm-tab ${activeTab === 'mine' ? 'active' : ''}" data-comm-tab="mine">Taleplerim (${myContribs.length})</button>
            <button type="button" class="comm-tab ${activeTab === 'apply' ? 'active' : ''}" data-comm-tab="apply">Admin Başvurusu</button>
          </nav>
        `
        : `
          <nav class="comm-tabs" role="tablist">
            <button type="button" class="comm-tab ${activeTab === 'auth' ? 'active' : ''}" data-comm-tab="auth">Giriş / Kayıt</button>
            <button type="button" class="comm-tab ${activeTab === 'board' ? 'active' : ''}" data-comm-tab="board">Topluluk Panosu (${boardContribs.length})</button>
          </nav>
        `;

      modalEl.innerHTML = `
        <header class="comm-head">
          <div>
            <p class="comm-eyebrow">AÇIK KAYNAK TOPLULUK · ANADOLU SEYAHATNAMESİ</p>
            <h3>Seyyah Katkı &amp; Üyelik Merkezi</h3>
          </div>
          <button type="button" class="comm-close" id="comm-close-btn" aria-label="Kapat">&times;</button>
        </header>
        ${userBar}
        ${tabsHtml}
        <div class="comm-body" id="comm-body"></div>
      `;

      document.getElementById('comm-close-btn').addEventListener('click', closeModal);
      const logoutBtn = document.getElementById('comm-logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
          try { await apiJson('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (_) {}
          currentUser = null;
          myContribs = [];
          myApps = [];
          updateHeaderButton();
          activeTab = 'auth';
          renderModal();
        });
      }

      modalEl.querySelectorAll('[data-comm-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.getAttribute('data-comm-tab');
          renderModal();
          if (activeTab === 'board' || activeTab === 'mine' || activeTab === 'apply') {
            loadCommunityData().then(() => { if (isOpen) renderModal(); });
          }
        });
      });

      const body = document.getElementById('comm-body');
      if (activeTab === 'auth' || (!currentUser && activeTab !== 'board')) {
        renderAuthTab(body);
      } else if (activeTab === 'board') {
        renderBoardTab(body);
      } else if (activeTab === 'contrib') {
        renderContribTab(body, provinces);
      } else if (activeTab === 'mine') {
        renderMineTab(body);
      } else if (activeTab === 'apply') {
        renderApplyTab(body);
      }
    }

    function renderBoardTab(body) {
      body.innerHTML = `
        <div class="comm-board-bar">
          <div class="comm-subtabs" style="margin:0;">
            <button type="button" class="btn btn-sm ${boardSort === 'top' ? 'btn-ink' : ''}" data-bsort="top">En Çok Oy Alanlar</button>
            <button type="button" class="btn btn-sm ${boardSort === 'newest' ? 'btn-ink' : ''}" data-bsort="newest">En Yeniler</button>
          </div>
          <button type="button" class="btn btn-sm btn-ink" id="comm-board-new">+ Yeni Katkı Öner</button>
        </div>
        <div class="comm-cards">
          ${
            boardContribs.length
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

      body.querySelectorAll('[data-bsort]').forEach((btn) => {
        btn.addEventListener('click', () => {
          boardSort = btn.getAttribute('data-bsort');
          loadCommunityData().then(() => { if (isOpen) renderModal(); });
        });
      });

      document.getElementById('comm-board-new').addEventListener('click', () => {
        activeTab = currentUser ? 'contrib' : 'auth';
        renderModal();
      });

      body.querySelectorAll('[data-vote-id]').forEach((btn) => {
        btn.addEventListener('click', () => toggleVote(btn.getAttribute('data-vote-id')));
      });
    }

    function renderAuthTab(body) {
      const oauthHtml = oauthProviders.length
        ? `
          <div class="comm-oauth-row">
            ${oauthProviders
              .map(
                (p) =>
                  `<button type="button" class="btn comm-oauth-btn" data-oauth="${esc(p)}">${p === 'google' ? 'Google ile Devam Et' : 'GitHub ile Devam Et'}</button>`
              )
              .join('')}
          </div>
          <div class="comm-divider"><span>veya e-posta ile</span></div>
        `
        : '';

      body.innerHTML = `
        <p class="comm-lead">
          Üye olarak 81 il için yeni yer, lezzet, kütüphane veya düzeltme talebi gönderebilir, topluluk önerilerini oylayabilir ve editör ekibine başvurabilirsiniz.
        </p>
        ${oauthHtml}
        <div class="comm-subtabs">
          <button type="button" class="btn btn-sm ${authMode === 'login' ? 'btn-ink' : ''}" data-auth-mode="login">Giriş Yap</button>
          <button type="button" class="btn btn-sm ${authMode === 'signup' ? 'btn-ink' : ''}" data-auth-mode="signup">Kayıt Ol</button>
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
          <button type="submit" class="btn btn-ink" id="comm-auth-submit" style="width:100%;">
            ${authMode === 'signup' ? 'Hesap Oluştur' : 'Giriş Yap'}
          </button>
        </form>
      `;

      body.querySelectorAll('[data-auth-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          authMode = btn.getAttribute('data-auth-mode');
          renderAuthTab(body);
        });
      });

      body.querySelectorAll('[data-oauth]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const provider = btn.getAttribute('data-oauth');
          if (identityMod && typeof identityMod.oauthLogin === 'function') {
            identityMod.oauthLogin(provider);
          }
        });
      });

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
          activeTab = 'contrib';
          renderModal();
        } catch (err) {
          msgEl.className = 'comm-msg is-err';
          msgEl.textContent = err.message || 'Giriş yapılamadı.';
          submitBtn.disabled = false;
        }
      });
    }

    function renderContribTab(body, provinces) {
      const selectedKey = preselectedProvinceKey || (provinces[0] && provinces[0].key) || '';
      body.innerHTML = `
        <p class="comm-lead">
          Açık kaynak ruhuyla 81 il arşivine katkıda bulunun. Gönderdiğiniz talepler editör onayından geçtikten sonra topluluk panosunda ve arşivde yayınlanır.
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
          <button type="submit" class="btn btn-ink" id="comm-c-submit">Katkı Talebini Gönder</button>
        </form>
      `;

      document.getElementById('comm-contrib-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const msgEl = document.getElementById('comm-c-msg');
        const submitBtn = document.getElementById('comm-c-submit');
        msgEl.className = 'comm-msg';
        msgEl.textContent = '';
        submitBtn.disabled = true;

        const provSel = document.getElementById('comm-c-prov');
        const opt = provSel.options[provSel.selectedIndex];

        try {
          await apiJson('/api/contributions', {
            method: 'POST',
            body: JSON.stringify({
              request_type: document.getElementById('comm-c-type').value,
              province_key: provSel.value,
              province_name: opt ? opt.getAttribute('data-pname') : provSel.value,
              title: document.getElementById('comm-c-title').value,
              details: document.getElementById('comm-c-details').value,
              source_url: document.getElementById('comm-c-url').value
            })
          });
          await loadCommunityData();
          msgEl.className = 'comm-msg is-ok';
          msgEl.textContent = 'Talebiniz alındı! Durumunu "Taleplerim" sekmesinden canlı takip edebilirsiniz.';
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

    function renderMineTab(body) {
      body.innerHTML = `
        <h4 class="comm-sec-title">Gönderdiğim Talepler (${myContribs.length})</h4>
        ${
          myContribs.length
            ? `<div class="comm-cards">${myContribs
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
                .join('')}</div>`
            : '<p class="comm-empty">Henüz bir ekleme veya düzenleme talebi göndermediniz.</p>'
        }
      `;
    }

    function renderApplyTab(body) {
      if (currentUser && currentUser.isAdmin) {
        body.innerHTML = `
          <div class="comm-admin-box">
            <h4>Yönetici Yetkiniz Aktif</h4>
            <p>Dijital Seyyah editör/yönetici ekibindesiniz. Gelen katkı taleplerini ve yeni admin başvurularını Yönetim Panelinden inceleyebilirsiniz.</p>
            <a href="admin/" class="btn btn-ink">Yönetim Panelini Aç ↗</a>
          </div>
        `;
        return;
      }

      const hasPending = myApps.some((a) => a.status === 'pending');

      body.innerHTML = `
        <p class="comm-lead">
          Anadolu Seyahatnamesi’nin 81 il arşivini güncel tutmak, gelen katkıları incelemek ve editör/yönetici olarak görev almak için başvurabilirsiniz.
        </p>
        ${
          hasPending
            ? '<div class="comm-msg is-ok" style="margin-bottom:12px;">İncelemede olan bir yönetici başvurunuz mevcut. Sonuçlandığında aşağıda görüntülenecektir.</div>'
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

          try {
            await apiJson('/api/admin-applications', {
              method: 'POST',
              body: JSON.stringify({
                favorite_region: document.getElementById('comm-a-region').value,
                experience: document.getElementById('comm-a-exp').value,
                motivation: document.getElementById('comm-a-mot').value
              })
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
              openModal(currentUser ? 'contrib' : 'auth', key);
            });
            heroText.appendChild(btn);
          }
        } catch (_) {}
        return ret;
      };
    }

    refreshSession();
    initNetlifyIdentityClient();

    window.SEYYAH_COMMUNITY = {
      open: openModal,
      close: closeModal,
      getUser: () => currentUser
    };
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.community = { init };
})();
