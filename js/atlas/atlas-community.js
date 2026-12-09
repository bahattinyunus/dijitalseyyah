/* ==========================================================================
   Dijital Seyyah — Topluluk Girişi, Açık Kaynak Katkı Talepleri & Admin Başvurusu (v82)
   Powered by Netlify Identity (@netlify/identity) & Netlify Database (@netlify/database).
   - Visitor-friendly Login / Signup / OAuth (Google, GitHub when enabled)
   - Authenticated Add / Edit Contribution Requests for all 81 provinces
   - Authenticated Admin / Editor Application form & live status tracker
   - City Dossier quick "Katkı / Düzenleme Öner" button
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

  function statusBadge(status) {
    if (status === 'approved') return '<span class="comm-badge is-ok">Onaylandı</span>';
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
    let activeTab = 'contrib'; // 'contrib' | 'list' | 'apply' | 'auth'
    let authMode = 'login'; // 'login' | 'signup'
    let preselectedProvinceKey = '';
    let myContribs = [];
    let approvedContribs = [];
    let myApps = [];

    // 1. Header Account / Contribute Button
    const headerActions = document.querySelector('.header-actions');
    let hdrBtn = document.getElementById('btn-header-account');
    if (headerActions && !hdrBtn) {
      hdrBtn = document.createElement('button');
      hdrBtn.type = 'button';
      hdrBtn.id = 'btn-header-account';
      hdrBtn.className = 'btn-hdr-account';
      hdrBtn.title = 'Giriş Yap veya Katkı Gönder';
      hdrBtn.innerHTML =
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' +
        '<span id="btn-header-account-label">Giriş / Katkı</span>';
      hdrBtn.addEventListener('click', () => openModal(currentUser ? 'contrib' : 'auth'));
      const aiBtn = document.getElementById('btn-header-ai');
      if (aiBtn && aiBtn.nextSibling) {
        headerActions.insertBefore(hdrBtn, aiBtn.nextSibling);
      } else {
        headerActions.insertBefore(hdrBtn, headerActions.firstChild);
      }
    }

    // 2. Modal DOM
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
      if (!lbl || !hdrBtn) return;
      if (currentUser) {
        const shortName = String(currentUser.name || currentUser.email || 'Üye').split(' ')[0].slice(0, 14);
        lbl.textContent = shortName;
        hdrBtn.classList.add('is-signed-in');
        hdrBtn.title = `${currentUser.name} — Katkı Gönder & Profil`;
      } else {
        lbl.textContent = 'Giriş / Katkı';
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
        const pub = await apiJson('/api/contributions', { method: 'GET' });
        approvedContribs = Array.isArray(pub.items) ? pub.items : [];
      } catch (_) {
        approvedContribs = [];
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
      activeTab = tab || (currentUser ? 'contrib' : 'auth');
      if (!currentUser && (activeTab === 'contrib' || activeTab === 'apply')) {
        activeTab = 'auth';
      }
      isOpen = true;
      backdrop.classList.add('open');
      renderModal();
      loadCommunityData().then(() => {
        if (isOpen && (activeTab === 'list' || activeTab === 'apply')) {
          renderModal();
        }
      });
    }

    function closeModal() {
      isOpen = false;
      backdrop.classList.remove('open');
    }

    function renderModal() {
      const provinces = (api.state && api.state.list ? api.state.list : [])
        .slice()
        .sort((a, b) => a.plate - b.plate);

      const userBar = currentUser
        ? `
          <div class="comm-user-bar">
            <div class="comm-user-info">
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
            <button type="button" class="comm-tab ${activeTab === 'contrib' ? 'active' : ''}" data-comm-tab="contrib">Katkı / Düzenleme Öner</button>
            <button type="button" class="comm-tab ${activeTab === 'list' ? 'active' : ''}" data-comm-tab="list">Taleplerim (${myContribs.length})</button>
            <button type="button" class="comm-tab ${activeTab === 'apply' ? 'active' : ''}" data-comm-tab="apply">Admin Başvurusu</button>
          </nav>
        `
        : `
          <nav class="comm-tabs" role="tablist">
            <button type="button" class="comm-tab ${activeTab === 'auth' ? 'active' : ''}" data-comm-tab="auth">Giriş / Kayıt</button>
            <button type="button" class="comm-tab ${activeTab === 'list' ? 'active' : ''}" data-comm-tab="list">Onaylanan Katkılar (${approvedContribs.length})</button>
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
          try {
            await apiJson('/api/auth/logout', { method: 'POST', body: '{}' });
          } catch (_) {}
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
          if (activeTab === 'list' || activeTab === 'apply') {
            loadCommunityData().then(() => { if (isOpen) renderModal(); });
          }
        });
      });

      const body = document.getElementById('comm-body');
      if (activeTab === 'auth' || (!currentUser && activeTab !== 'list')) {
        renderAuthTab(body);
      } else if (activeTab === 'contrib') {
        renderContribTab(body, provinces);
      } else if (activeTab === 'list') {
        renderListTab(body);
      } else if (activeTab === 'apply') {
        renderApplyTab(body);
      }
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
          Üye olarak 81 il için yeni yer, lezzet, kütüphane veya düzeltme talebi gönderebilir; editör/yönetici ekibine başvurabilirsiniz.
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
        if (authMode === 'signup') {
          payload.name = document.getElementById('comm-name').value;
        }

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
          Açık kaynak ruhuyla 81 il arşivine katkıda bulunun. Gönderdiğiniz talepler yönetici onayından sonra yayına alınır.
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

        const payload = {
          request_type: document.getElementById('comm-c-type').value,
          province_key: provSel.value,
          province_name: opt ? opt.getAttribute('data-pname') : provSel.value,
          title: document.getElementById('comm-c-title').value,
          details: document.getElementById('comm-c-details').value,
          source_url: document.getElementById('comm-c-url').value
        };

        try {
          await apiJson('/api/contributions', { method: 'POST', body: JSON.stringify(payload) });
          await loadCommunityData();
          msgEl.className = 'comm-msg is-ok';
          msgEl.textContent = 'Talebiniz alındı! Yönetici incelemesinden sonra durumu "Taleplerim" sekmesinde güncellenecektir.';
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

    function renderListTab(body) {
      const mineHtml = currentUser
        ? `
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
                    <div class="comm-item-meta">${esc(c.province_name)} · ${esc(TYPE_LABELS[c.request_type] || c.request_type)} · ${esc(formatDate(c.created_at))}</div>
                    <p>${esc(c.details)}</p>
                    ${c.admin_note ? `<div class="comm-admin-note"><strong>Yönetici Notu:</strong> ${esc(c.admin_note)}</div>` : ''}
                  </article>`
                  )
                  .join('')}</div>`
              : '<p class="comm-empty">Henüz bir ekleme veya düzenleme talebi göndermediniz.</p>'
          }
        `
        : '';

      const pubHtml = `
        <h4 class="comm-sec-title" style="margin-top:${currentUser ? '18px' : '0'};">Onaylanan Topluluk Katkıları (${approvedContribs.length})</h4>
        ${
          approvedContribs.length
            ? `<div class="comm-cards">${approvedContribs
                .map(
                  (c) => `
                <article class="comm-item">
                  <div class="comm-item-top">
                    <strong>${esc(c.title)}</strong>
                    <span class="comm-badge is-ok">${esc(c.province_name)}</span>
                  </div>
                  <div class="comm-item-meta">${esc(c.user_name)} · ${esc(TYPE_LABELS[c.request_type] || c.request_type)} · ${esc(formatDate(c.created_at))}</div>
                  <p>${esc(c.details)}</p>
                </article>`
                )
                .join('')}</div>`
            : '<p class="comm-empty">Henüz onaylanmış topluluk katkısı bulunmuyor. İlk katkıyı siz gönderebilirsiniz!</p>'
        }
      `;

      body.innerHTML = mineHtml + pubHtml;
    }

    function renderApplyTab(body) {
      if (currentUser && currentUser.isAdmin) {
        body.innerHTML = `
          <div class="comm-admin-box">
            <h4>Yönetici Yetkiniz Aktif</h4>
            <p>Zaten Dijital Seyyah yönetici ekibindesiniz. Gelen katkı taleplerini ve yeni admin başvurularını Yönetim Panelinden inceleyebilirsiniz.</p>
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
