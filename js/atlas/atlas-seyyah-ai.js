/* ==========================================================================
   Dijital Seyyah — Seyyah AI · Anadolu Rehberi & Tefekkür Asistanı (v81)
   Clean, visitor-facing Archival Editorial AI Copilot.
   All technical/API/model settings live strictly in the Admin Panel (/admin/).
   ========================================================================== */
(function () {
  'use strict';

  const KEY_STORAGE = 'dijital_seyyah_gemini_api_key';

  const MODES = [
    {
      id: 'guide',
      label: 'Rehber',
      systemAddendum:
        'Üslup: Pratik, sıcak ve ilham verici Anadolu seyahat rehberi. 5 Gün Kuralı, GSB Seyahatsever KYK yurtları ve gezilecek yerler odaklı yanıt ver.'
    },
    {
      id: 'irfan',
      label: 'İrfan',
      systemAddendum:
        'Üslup: Evliya Çelebi, Ahmet Hamdi Tanpınar ve Yunus Emre geleneğinden beslenen zarif, tefekkür odaklı, şehirlerin ruhunu ve manevi mimarlarını öne çıkaran edebi anlatım.'
    },
    {
      id: 'culture',
      label: 'Sofra & Kütüphane',
      systemAddendum:
        'Üslup: Yöresel mutfak, tescilli lezzetler ve İl Halk Kütüphanesi çalışma ofisleri (sabah kodlama / akşam keşif ritmi) odaklı somut öneriler ver.'
    },
    {
      id: 'route',
      label: 'Rota',
      systemAddendum:
        'Üslup: 2-Opt sefer mühendisi gibi düşün; gezilmemiş illeri, özellikle Mezopotamya (0/9 Güneydoğu) hedefini ve yakın komşu koridorlarını mesafe bilinciyle öner.'
    },
    {
      id: 'ecosystem',
      label: 'Külliyat & GitHub',
      systemAddendum:
        'Üslup: Bahattin Yunus ÇETİN’in (ODTÜ, Hacettepe, KTÜ, TEI Havacılık Motorları, SHGM İHA-1, 428 public repo, 2418+ yıldız) mühendislik külliyatını ve VisionMaster, ARAT OMEGA, PoseidonEye, EN50600, Kutadgu Bilig, University Courses gibi amiral projelerini açıklayan uzman rehber.'
    }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime() {
    try {
      return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function hasStoredKey() {
    try {
      if (window.SEYYAH_AI && typeof window.SEYYAH_AI.hasKey === 'function') {
        return window.SEYYAH_AI.hasKey();
      }
      return Boolean((localStorage.getItem(KEY_STORAGE) || '').trim());
    } catch (_) {
      return false;
    }
  }

  function renderReplyHtml(rawText) {
    if (window.SEYYAH_AI && typeof window.SEYYAH_AI.renderMarkdown === 'function') {
      return window.SEYYAH_AI.renderMarkdown(rawText, esc);
    }
    return esc(rawText)
      .replace(/^###\s+(.+)$/gm, '<h4 class="seyyah-md-h3">$1</h4>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\r?\n/g, '<br>');
  }

  function openAdminPortal() {
    window.location.href = 'admin/';
  }

  function init(api) {
    if (!api || document.getElementById('atlas-ai-root')) return;

    // Silent #admin redirect so /#admin and /admin/ both open the Admin Panel
    function checkAdminHash() {
      if (window.location.hash === '#admin') {
        openAdminPortal();
      }
    }
    window.addEventListener('hashchange', checkAdminHash);
    checkAdminHash();

    let isOpen = false;
    let isLoading = false;
    let activeMode = 'guide';
    let activeCityKey = null;
    let messages = [];
    let msgCounter = 0;

    function buildAiCtx() {
      return {
        data: {
          provinces: api.state ? api.state.provinces : (window.TRAVEL_DATA && window.TRAVEL_DATA.provinces) || {},
          custom_route: (window.TRAVEL_DATA && window.TRAVEL_DATA.custom_route) || []
        },
        state: {
          selectedCityKey: activeCityKey
        }
      };
    }

    function getActiveCity() {
      if (!activeCityKey || !api.state || !api.state.provinces) return null;
      return api.state.provinces[activeCityKey] || null;
    }

    function getActiveChapter() {
      if (typeof api.getActiveChapter === 'function') {
        return api.getActiveChapter() || 'atlas';
      }
      return 'atlas';
    }

    function buildSystemPrompt() {
      const modeObj = MODES.find((m) => m.id === activeMode) || MODES[0];
      const aiCtx = buildAiCtx();
      const baseContext =
        window.SEYYAH_AI && typeof window.SEYYAH_AI.buildAnatoliaContext === 'function'
          ? window.SEYYAH_AI.buildAnatoliaContext(aiCtx)
          : '';

      const lines = [
        'Sen "Dijital Seyyah: Anadolu Seyahatnamesi" (Bahattin Yunus, 81 il, 7 bölge, 5 Gün Kuralı & İl Halk Kütüphaneleri) projesinin yapay zekâ rehberisin.',
        'Türkçe, zarif, doğru, somut ve okunabilir yanıtlar ver. Şehir adlarını **kalın** yaz (en fazla 220 kelime).',
        modeObj.systemAddendum
      ];
      if (baseContext) {
        lines.push('', baseContext);
      }
      if (window.BAHAT_REPO_DOSSIERS && window.BAHAT_REPO_DOSSIERS.architect) {
        const arch = window.BAHAT_REPO_DOSSIERS.architect;
        const topRepoSummary = Object.entries(window.BAHAT_REPO_DOSSIERS.dossiers || {})
          .slice(0, 12)
          .map(([k, v]) => `${k} (${v.subtitle})`)
          .join('; ');
        lines.push(
          '',
          `Mimar Künyesi: ${arch.name} (@${arch.handle}), Ankara. Eğitim: ODTÜ CEIT, Hacettepe, KTÜ Yazılım Müh., TEI Havacılık Motorları, SHGM İHA-1, 300+ sertifika, 428 public repo (350 özgün, 2418+ yıldız, 9898+ takipçi).`,
          `Öne Çıkan Amiral Depolar: ${topRepoSummary}.`
        );
      }
      const city = getActiveCity();
      if (city) {
        lines.push(
          '',
          `Kullanıcının şu an incelediği il: ${city.name} (Plaka ${String(city.plate).padStart(2, '0')}, ${city.region}, ${city.visited ? 'Gezildi' : 'Keşif Bekliyor'}).`
        );
      }
      return lines.join('\n');
    }

    function getContextChips() {
      const city = getActiveCity();
      if (city) {
        const n = city.name;
        if (ch === 'ecosystem') {
        return [
          { label: '428 Repo & Amiral Projeler', prompt: 'Bahattin Yunus Çetin’in GitHub’daki öne çıkan yapay zekâ, savunma ve sistem projeleri nelerdir?' },
          { label: 'Kutadgu Bilig & UAOS', prompt: 'kutadgu-bilig ve university-courses depolarının kapsamı ve felsefesi nedir?' },
          { label: 'Akademik Geçmiş & TEI/İHA', prompt: 'Bahattin Yunus’un ODTÜ, Hacettepe, KTÜ, TEI ve 300+ sertifika geçmişini özetle.' }
        ];
      }

      return [
          { label: `${n}: Gizli Hazineler`, prompt: `${n} şehrinin tarihî dokusu, manevi mirası ve mutlaka görülmesi gereken durakları nelerdir?` },
          { label: `${n}: Sofra & Kütüphane`, prompt: `${n} şehrinde ne yenir ve İl Halk Kütüphanesi çalışma ortamı nasıldır?` },
          { label: `${n} Çıkışlı 3 Durak`, prompt: `${n} çıkışlı, yakın illeri bağlayan 3 duraklı anlamlı bir Anadolu rotası öner.` }
        ];
      }

      const ch = getActiveChapter();
      if (ch === 'philosophy') {
        if (ch === 'ecosystem') {
        return [
          { label: '428 Repo & Amiral Projeler', prompt: 'Bahattin Yunus Çetin’in GitHub’daki öne çıkan yapay zekâ, savunma ve sistem projeleri nelerdir?' },
          { label: 'Kutadgu Bilig & UAOS', prompt: 'kutadgu-bilig ve university-courses depolarının kapsamı ve felsefesi nedir?' },
          { label: 'Akademik Geçmiş & TEI/İHA', prompt: 'Bahattin Yunus’un ODTÜ, Hacettepe, KTÜ, TEI ve 300+ sertifika geçmişini özetle.' }
        ];
      }

      return [
          { label: 'Sefer Der Vatan Nedir?', prompt: 'Anadolu irfanında Sefer Der Vatan ve yolculuk felsefesi ne anlama gelir?' },
          { label: 'Manevi Mimarlar Rotası', prompt: 'Yunus Emre, Mevlânâ ve Hacı Bektaş-ı Velî izinde 3 duraklı bir irfan rotası öner.' },
          { label: 'Tanpınar & Şehir Hafızası', prompt: 'Ahmet Hamdi Tanpınar perspektifinden Anadolu şehirlerini okumak için hangi illerden başlamalı?' }
        ];
      }
      if (ch === 'heritage') {
        if (ch === 'ecosystem') {
        return [
          { label: '428 Repo & Amiral Projeler', prompt: 'Bahattin Yunus Çetin’in GitHub’daki öne çıkan yapay zekâ, savunma ve sistem projeleri nelerdir?' },
          { label: 'Kutadgu Bilig & UAOS', prompt: 'kutadgu-bilig ve university-courses depolarının kapsamı ve felsefesi nedir?' },
          { label: 'Akademik Geçmiş & TEI/İHA', prompt: 'Bahattin Yunus’un ODTÜ, Hacettepe, KTÜ, TEI ve 300+ sertifika geçmişini özetle.' }
        ];
      }

      return [
          { label: 'En İyi Kütüphane İlleri', prompt: '5 Gün Kuralı ile çalışabileceğim en iyi İl Halk Kütüphanesi şehirleri hangileri?' },
          { label: 'Anadolu Lezzet Rotası', prompt: 'Türkiye’de mutlaka denenmesi gereken 4 yöresel lezzet şehrini öner.' },
          { label: 'UNESCO & Kervansaraylar', prompt: 'Anadolu’da mutlaka görülmesi gereken UNESCO mirası ve Selçuklu kervansaray şehirleri hangileri?' }
        ];
      }
      if (ch === 'expedition') {
        if (ch === 'ecosystem') {
        return [
          { label: '428 Repo & Amiral Projeler', prompt: 'Bahattin Yunus Çetin’in GitHub’daki öne çıkan yapay zekâ, savunma ve sistem projeleri nelerdir?' },
          { label: 'Kutadgu Bilig & UAOS', prompt: 'kutadgu-bilig ve university-courses depolarının kapsamı ve felsefesi nedir?' },
          { label: 'Akademik Geçmiş & TEI/İHA', prompt: 'Bahattin Yunus’un ODTÜ, Hacettepe, KTÜ, TEI ve 300+ sertifika geçmişini özetle.' }
        ];
      }

      return [
          { label: 'Mezopotamya (0/9) Planı', prompt: 'Henüz gezilmemiş Güneydoğu Anadolu (Mezopotamya) illeri için 4 duraklı bir sefer rotası çıkar.' },
          { label: '5 Gün Kuralı İpuçları', prompt: 'GSB Seyahatsever 5 Gün Kuralı ile sabah kütüphane akşam keşif ritmini nasıl kurmalıyım?' },
          { label: 'Ankara Çıkışlı Rota', prompt: 'Ankara çıkışlı gezilmemiş illerden 3 duraklı verimli bir koridor öner.' }
        ];
      }

      if (ch === 'ecosystem') {
        return [
          { label: '428 Repo & Amiral Projeler', prompt: 'Bahattin Yunus Çetin’in GitHub’daki öne çıkan yapay zekâ, savunma ve sistem projeleri nelerdir?' },
          { label: 'Kutadgu Bilig & UAOS', prompt: 'kutadgu-bilig ve university-courses depolarının kapsamı ve felsefesi nedir?' },
          { label: 'Akademik Geçmiş & TEI/İHA', prompt: 'Bahattin Yunus’un ODTÜ, Hacettepe, KTÜ, TEI ve 300+ sertifika geçmişini özetle.' }
        ];
      }

      return [
        { label: 'Gezilmemiş 3 İl Öner', prompt: 'Henüz gezmediğim illerden keşif önceliği yüksek 3 Anadolu şehri öner.' },
        { label: 'Mezopotamya Rotası', prompt: 'Güneydoğu Anadolu (Mezopotamya) için 3 duraklı tarih ve gastronomi rotası öner.' },
        { label: 'Kütüphane & Lezzet', prompt: 'Hem İl Halk Kütüphanesi güçlü hem de yöresel mutfağı meşhur 3 şehir öner.' }
      ];
    }

    // 1. Header Quick Button
    const headerActions = document.querySelector('.header-actions');
    if (headerActions && !document.getElementById('btn-header-ai')) {
      const hdrBtn = document.createElement('button');
      hdrBtn.type = 'button';
      hdrBtn.id = 'btn-header-ai';
      hdrBtn.className = 'btn-hdr-ai';
      hdrBtn.title = 'Seyyah AI Rehberini Aç (Alt+A)';
      hdrBtn.setAttribute('aria-label', 'Seyyah AI Rehberini Aç');
      hdrBtn.setAttribute('aria-expanded', 'false');
      hdrBtn.innerHTML =
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/></svg>' +
        '<span>Seyyah AI</span>';
      hdrBtn.addEventListener('click', () => toggleDrawer());
      headerActions.insertBefore(hdrBtn, headerActions.firstChild);
    }

    // 2. Floating Trigger + Clean Visitor Drawer (zero admin/technical UI)
    const root = document.createElement('div');
    root.id = 'atlas-ai-root';
    root.className = 'atlas-ai-root';
    root.innerHTML = `
      <button type="button" class="atlas-ai-fab" id="atlas-ai-fab" aria-label="Seyyah AI Asistanını Aç" aria-expanded="false" title="Seyyah AI · Anadolu Rehberi (Alt+A)">
        <span class="atlas-ai-fab-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/></svg>
        </span>
        <span class="atlas-ai-fab-label">Seyyah AI</span>
      </button>

      <aside class="atlas-ai-drawer" id="atlas-ai-drawer" role="dialog" aria-label="Seyyah AI Anadolu Rehberi" aria-hidden="true">
        <header class="atlas-ai-head">
          <div class="atlas-ai-head-info">
            <div class="atlas-ai-title">
              <span class="atlas-ai-dot is-live" id="atlas-ai-dot"></span>
              <strong>Seyyah AI</strong>
              <span class="atlas-ai-sub">Anadolu Rehberi</span>
            </div>
            <div class="atlas-ai-status" id="atlas-ai-status">81 İl · Seyahat &amp; Tefekkür Rehberi</div>
          </div>
          <div class="atlas-ai-head-actions">
            <button type="button" class="atlas-ai-icon-btn" id="atlas-ai-clear-btn" title="Sohbeti Temizle" aria-label="Sohbeti Temizle">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
            </button>
            <button type="button" class="atlas-ai-icon-btn" id="atlas-ai-close-btn" title="Kapat (Esc)" aria-label="Kapat">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </header>

        <div class="atlas-ai-modes" id="atlas-ai-modes" role="tablist" aria-label="Seyyah AI Modları">
          ${MODES.map(
            (m) =>
              `<button type="button" role="tab" class="atlas-ai-mode ${m.id === activeMode ? 'active' : ''}" data-ai-mode="${m.id}" aria-selected="${m.id === activeMode}">${esc(m.label)}</button>`
          ).join('')}
        </div>

        <div class="atlas-ai-context-bar" id="atlas-ai-context-bar" hidden></div>

        <div class="atlas-ai-messages" id="atlas-ai-messages" aria-live="polite"></div>

        <div class="atlas-ai-chips" id="atlas-ai-chips"></div>

        <form class="atlas-ai-composer" id="atlas-ai-form">
          <textarea id="atlas-ai-input" class="atlas-ai-textarea" rows="1" placeholder="81 il, rota, kütüphane veya lezzet sor…"></textarea>
          <button type="submit" class="atlas-ai-send" id="atlas-ai-send" aria-label="Gönder">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </form>
      </aside>
    `;
    document.body.appendChild(root);

    const fabEl = document.getElementById('atlas-ai-fab');
    const drawerEl = document.getElementById('atlas-ai-drawer');
    const statusEl = document.getElementById('atlas-ai-status');
    const contextBarEl = document.getElementById('atlas-ai-context-bar');
    const messagesEl = document.getElementById('atlas-ai-messages');
    const chipsEl = document.getElementById('atlas-ai-chips');
    const formEl = document.getElementById('atlas-ai-form');
    const inputEl = document.getElementById('atlas-ai-input');
    const sendBtn = document.getElementById('atlas-ai-send');

    function renderContextBar() {
      const city = getActiveCity();
      if (!city) {
        contextBarEl.hidden = true;
        contextBarEl.innerHTML = '';
        return;
      }
      contextBarEl.hidden = false;
      contextBarEl.innerHTML = `
        <span>Bağlam: <strong>${esc(city.name)}</strong> (${String(city.plate).padStart(2, '0')} · ${esc(city.region)})</span>
        <button type="button" class="atlas-ai-ctx-clear" id="atlas-ai-ctx-clear" title="Şehir bağlamını kaldır">&times;</button>
      `;
      const clr = document.getElementById('atlas-ai-ctx-clear');
      if (clr) {
        clr.addEventListener('click', () => {
          activeCityKey = null;
          renderContextBar();
          renderChips();
        });
      }
    }

    function renderChips() {
      const chips = getContextChips();
      chipsEl.innerHTML = chips
        .map(
          (c, i) =>
            `<button type="button" class="atlas-ai-chip" data-chip-idx="${i}">${esc(c.label)}</button>`
        )
        .join('');
      chipsEl.querySelectorAll('.atlas-ai-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-chip-idx'));
          const item = chips[idx];
          if (item && !isLoading) sendPrompt(item.prompt);
        });
      });
    }

    function renderMessages() {
      if (!messages.length) {
        const visitedCount = api.state ? api.state.list.filter((p) => p.visited).length : 39;
        messagesEl.innerHTML = `
          <div class="atlas-ai-welcome">
            <p class="atlas-ai-welcome-eyebrow">SEFER DER VATAN · DİJİTAL ARŞİV REHBERİ</p>
            <h4>Seyyah AI Rehberine Hoş Geldiniz</h4>
            <p>81 il, 86 anıt, 81 İl Halk Kütüphanesi ve <strong>${visitedCount}/81</strong> kayıtlı menzil envanterine bağlıyım. Şehir, tarihî miras, yöresel mutfak veya sefer rotası hakkında soru sorabilirsiniz.</p>
          </div>
        `;
        return;
      }

      messagesEl.innerHTML = messages
        .map((m) => {
          const isUser = m.role === 'user';
          const bodyHtml = m.loading
            ? '<span class="atlas-ai-typing"><span></span><span></span><span></span></span>'
            : isUser
            ? esc(m.text).replace(/\r?\n/g, '<br>')
            : renderReplyHtml(m.text);

          const provChips =
            !isUser && Array.isArray(m.provinces) && m.provinces.length
              ? `<div class="atlas-ai-prov-row">${m.provinces
                  .map(
                    (p) =>
                      `<button type="button" class="atlas-ai-prov-btn" data-open-city="${esc(p.key)}">${String(p.plate || '').padStart(2, '0')} · ${esc(p.name)}</button>`
                  )
                  .join('')}</div>`
              : '';

          const meta = !isUser
            ? `<div class="atlas-ai-msg-meta"><span>Seyyah AI</span><span>${esc(m.time || '')}</span></div>`
            : m.time
            ? `<div class="atlas-ai-msg-meta"><span>${esc(m.time)}</span></div>`
            : '';

          return `
            <div class="atlas-ai-msg ${isUser ? 'is-user' : 'is-model'}" data-msg-id="${m.id}">
              <div class="atlas-ai-bubble">${bodyHtml}</div>
              ${provChips}
              ${meta}
            </div>
          `;
        })
        .join('');

      messagesEl.querySelectorAll('[data-open-city]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-open-city');
          if (key && typeof api.openDossier === 'function') {
            api.openDossier(key);
          }
        });
      });

      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function updateMessageBubble(msgId, text) {
      const node = messagesEl.querySelector(`[data-msg-id="${msgId}"] .atlas-ai-bubble`);
      if (node) {
        node.innerHTML = renderReplyHtml(text);
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
    }

    async function sendPrompt(rawPrompt) {
      const prompt = String(rawPrompt || '').trim();
      if (!prompt || isLoading) return;

      isLoading = true;
      sendBtn.disabled = true;
      if (statusEl) statusEl.textContent = 'Yanıt hazırlanıyor…';

      const historySnapshot = messages
        .filter((m) => !m.loading && (m.role === 'user' || m.role === 'model'))
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      messages.push({ id: ++msgCounter, role: 'user', text: prompt, time: formatTime() });
      const pendingId = ++msgCounter;
      const pendingMsg = { id: pendingId, role: 'model', text: '', loading: true, time: formatTime(), provinces: [] };
      messages.push(pendingMsg);
      renderMessages();

      const aiCtx = buildAiCtx();
      const systemPrompt = buildSystemPrompt();

      try {
        // Offline / instant architectural Q&A for @bahattinyunus repo & portfolio questions when no remote AI key/proxy responds
        const lowP = prompt.toLowerCase();
        const isPortfolioQuery =
          activeMode === 'ecosystem' ||
          /(bahattin|repo|github|visionmaster|poseidoneye|arat|feza|en50600|kutadgu|university-courses|btk|tubitak|tübitak|neuropaint|assembly|odtu|odtü|hacettepe|ktü|tei|sertifika|külliyat)/i.test(
            lowP
          );

        let result = null;
        if (window.SEYYAH_AI && (hasStoredKey() || location.hostname.includes('netlify'))) {
          if (hasStoredKey() && typeof window.SEYYAH_AI.stream === 'function') {
            result = await window.SEYYAH_AI.stream({
              prompt,
              system: systemPrompt,
              history: historySnapshot,
              allowLocalFallback: true,
              ctx: aiCtx,
              onChunk: (_delta, fullText) => {
                pendingMsg.loading = false;
                pendingMsg.text = fullText;
                updateMessageBubble(pendingId, fullText);
              }
            });
          } else if (typeof window.SEYYAH_AI.ask === 'function') {
            result = await window.SEYYAH_AI.ask({
              prompt,
              system: systemPrompt,
              history: historySnapshot,
              allowLocalFallback: true,
              ctx: aiCtx
            });
          }
        } else if (isPortfolioQuery && window.BAHAT_REPO_DOSSIERS) {
          const dossiers = window.BAHAT_REPO_DOSSIERS.dossiers || {};
          const arch = window.BAHAT_REPO_DOSSIERS.architect || {};
          const hits = Object.entries(dossiers).filter(([k, d]) =>
            lowP.includes(k.toLowerCase()) ||
            lowP.includes(d.subtitle.toLowerCase().slice(0, 12)) ||
            (d.domain && lowP.includes(d.domain))
          );
          if (hits.length) {
            const [rName, rInfo] = hits[0];
            result = {
              text: `### ${rName} — ${rInfo.subtitle}\n> ${rInfo.motto}\n\n- **Ölçek:** ${(rInfo.metrics || []).join(' · ')}\n- **Teknoloji:** ${(rInfo.stack || []).join(', ')}\n- **Özet:** ${(rInfo.highlights || []).join(' ')}\n\nDetaylı README dosyasını **Fasıl VII · Mimar & Külliyat** sekmesinden veya [GitHub](https://github.com/bahattinyunus/${rName}) üzerinden inceleyebilirsiniz.`,
              provinces: []
            };
          } else {
            result = {
              text: `### Bahattin Yunus ÇETİN — 428 Repo & Külliyat Özeti\n- **Akademi & Lisanslar:** ODTÜ (CEIT), Hacettepe, KTÜ Yazılım Mühendisliği, TEI Havacılık Motorları Okulu, SHGM İHA-1 Pilotu ve **300+ doğrulanmış sertifika**.\n- **Amiral Depolar:** **university-courses** (133★ · 374 Disiplin), **btk-python-courses** (106★), **Computer-Efficiency-Mastery** (106★), **ai_courses** (104★), **arat_elektronik_harp** (TEKNOFEST), **decentralized-uav-grid**, **PoseidonEye**, **VisionMaster**, **EN50600-Architect-Hub**, **FezaArsivi** ve **kutadgu-bilig**.\n\nÜst menüden **Mimar & Külliyat** faslına geçerek 24 derin teknik dosyayı okuyabilirsiniz.`,
              provinces: []
            };
          }
        } else if (window.SEYYAH_AI && typeof window.SEYYAH_AI.ask === 'function') {
          result = await window.SEYYAH_AI.ask({
            prompt,
            system: systemPrompt,
            history: historySnapshot,
            allowLocalFallback: true,
            ctx: aiCtx
          });
        }

        if (!result || !result.text) {
          throw new Error('Yanıt üretilemedi.');
        }

        const matchedProvs =
          Array.isArray(result.provinces) && result.provinces.length
            ? result.provinces
            : window.SEYYAH_AI && typeof window.SEYYAH_AI.extractProvinceMatches === 'function'
            ? window.SEYYAH_AI.extractProvinceMatches(result.text, aiCtx, 5)
            : [];

        pendingMsg.loading = false;
        pendingMsg.text = result.text;
        pendingMsg.provinces = matchedProvs;
        pendingMsg.time = formatTime();
      } catch (_) {
        if (window.SEYYAH_AI && typeof window.SEYYAH_AI.synthesizeLocalResponse === 'function') {
          const local = window.SEYYAH_AI.synthesizeLocalResponse(prompt, aiCtx);
          pendingMsg.loading = false;
          pendingMsg.text = local.text;
          pendingMsg.provinces = local.provinces || [];
        } else {
          pendingMsg.loading = false;
          pendingMsg.text = 'Şu an yanıt üretilemedi. Lütfen tekrar deneyin.';
        }
      } finally {
        isLoading = false;
        sendBtn.disabled = false;
        if (statusEl) statusEl.textContent = '81 İl · Seyahat & Tefekkür Rehberi';
        renderMessages();
      }
    }

    function setOpen(next) {
      isOpen = Boolean(next);
      drawerEl.classList.toggle('is-open', isOpen);
      drawerEl.setAttribute('aria-hidden', String(!isOpen));
      fabEl.classList.toggle('is-open', isOpen);
      fabEl.setAttribute('aria-expanded', String(isOpen));
      const hdrBtn = document.getElementById('btn-header-ai');
      if (hdrBtn) hdrBtn.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) {
        renderContextBar();
        renderChips();
        if (!messages.length) renderMessages();
        setTimeout(() => inputEl && inputEl.focus(), 80);
      }
    }

    function toggleDrawer() {
      setOpen(!isOpen);
    }

    fabEl.addEventListener('click', toggleDrawer);
    document.getElementById('atlas-ai-close-btn').addEventListener('click', () => setOpen(false));
    document.getElementById('atlas-ai-clear-btn').addEventListener('click', () => {
      messages = [];
      renderMessages();
    });

    document.getElementById('atlas-ai-modes').addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('[data-ai-mode]') : null;
      if (!btn) return;
      activeMode = btn.getAttribute('data-ai-mode') || 'guide';
      document.querySelectorAll('[data-ai-mode]').forEach((b) => {
        const on = b.getAttribute('data-ai-mode') === activeMode;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
    });

    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = inputEl.value;
      if (!val.trim() || isLoading) return;
      inputEl.value = '';
      inputEl.style.height = 'auto';
      sendPrompt(val);
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        formEl.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });

    inputEl.addEventListener('input', () => {
      inputEl.style.height = 'auto';
      inputEl.style.height = `${Math.min(110, inputEl.scrollHeight)}px`;
    });

    // Global keyboard shortcuts: Alt+A toggles AI; Ctrl+Shift+A opens Admin Panel; Escape closes AI
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        openAdminPortal();
      } else if (e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        toggleDrawer();
      } else if (e.key === 'Escape' && isOpen) {
        const lbOpen = document.getElementById('lb-backdrop') && document.getElementById('lb-backdrop').classList.contains('open');
        const dosOpen = document.getElementById('dossier-backdrop') && document.getElementById('dossier-backdrop').classList.contains('open');
        if (!lbOpen && !dosOpen) {
          setOpen(false);
        }
      }
    });

    // Non-destructively hook api.openDossier so AI knows the viewed city
    if (typeof api.openDossier === 'function') {
      const origOpen = api.openDossier;
      api.openDossier = function (key) {
        activeCityKey = key;
        const ret = origOpen.apply(this, arguments);
        if (isOpen) {
          renderContextBar();
          renderChips();
        }
        try {
          const modal = document.getElementById('dossier-modal');
          const heroText = modal && modal.querySelector('.dossier-hero-text');
          const city = api.state && api.state.provinces && api.state.provinces[key];
          if (heroText && city && !modal.querySelector('.dossier-ai-btn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dossier-ai-btn';
            btn.innerHTML = '✦ Seyyah AI’a Sor';
            btn.addEventListener('click', () => {
              api.closeDossier();
              activeCityKey = key;
              setOpen(true);
              sendPrompt(`${city.name} şehrinin öne çıkan tarihî durakları, yöresel lezzetleri ve kütüphane ofisi hakkında kısa bir rehber ver.`);
            });
            heroText.appendChild(btn);
          }
        } catch (_) {}
        return ret;
      };
    }

    window.addEventListener('hashchange', () => {
      if (isOpen) renderChips();
    });

    renderMessages();

    window.SEYYAH_AI_UI = {
      open: () => setOpen(true),
      close: () => setOpen(false),
      toggle: toggleDrawer,
      ask: (prompt, cityKey) => {
        if (cityKey) activeCityKey = cityKey;
        setOpen(true);
        return sendPrompt(prompt);
      }
    };
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.seyyahAi = { init };
})();
