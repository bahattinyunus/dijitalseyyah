/* ==========================================================================
   Dijital Seyyah — Noble Flagship Stage & Wing Orchestrator (v110)
   Transforms Fasıl I secondary widgets into a spacious, uncluttered
   3-wing Executive Workbench while syncing live baked repo/README metrics
   and adding a 1-click Signature Külliyat Crest strip.
   ========================================================================== */
(function () {
  'use strict';

  const FEATURED_CRESTS = [
    { repo: 'university-courses', code: 'UAOS v5.0', label: '21 Fakülte Polimat OS', tag: 'Akademi' },
    { repo: 'kutadgu-bilig', code: '1069 NEŞİR', label: 'Kutadgu Bilig Külliyatı', tag: 'Medeniyet' },
    { repo: 'VisionMaster', code: 'CV HUB v3', label: 'Optik & Bilgisayarlı Görü', tag: 'Edge AI' },
    { repo: 'arat_elektronik_harp', code: 'RF / SDR', label: 'Bilişsel Elektronik Harp', tag: 'Savunma' },
    { repo: 'EN50600-Architect-Hub', code: 'CENELEC', label: 'EN 50600 Veri Merkezi', tag: 'Altyapı' },
    { repo: 'post-ai-swe', code: 'PAISE', label: 'Post-AI Mühendislik', tag: 'Mimari' }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const CHAPTER_LABELS = {
    atlas: 'FASIL I',
    ecosystem: 'FASIL II',
    provinces: 'FASIL III',
    philosophy: 'FASIL IV',
    heritage: 'FASIL V',
    expedition: 'FASIL VI',
    archive: 'FASIL VII'
  };

  function init(api) {
    const journey = document.getElementById('personal-journey');
    if (!journey || document.getElementById('noble-wing-shell')) return;

    const portfolio = window.BAHAT_GITHUB_PORTFOLIO || { profile: {}, repos: [] };
    const bakedCount =
      Object.keys(window.BAHAT_REPO_FULL_CONTENTS || {}).length +
      Object.keys(window.BAHAT_REPO_EXTENDED_CONTENTS || {}).length;
    const ownReposCount = (portfolio.repos && portfolio.repos.length) || portfolio.profile.own_repos_count || 350;
    const publicReposCount = portfolio.profile.public_repos || 428;
    const totalStars = portfolio.profile.total_stars || 2418;
    const dossierCount = Object.keys((window.BAHAT_REPO_DOSSIERS && window.BAHAT_REPO_DOSSIERS.dossiers) || {}).length;

    // 1. Update hero command card values cleanly with verified totals
    const cmdPublicStat = document.querySelector('.redesign-cmd-kpis [data-cmd-public-repos]');
    if (cmdPublicStat) cmdPublicStat.textContent = String(publicReposCount);
    const cmdStarsStat = document.querySelector('.redesign-cmd-kpis [data-cmd-stars]');
    if (cmdStarsStat) cmdStarsStat.textContent = `${Number(totalStars).toLocaleString('tr-TR')}+`;

    // 2. Build Noble Wing Header + Signature Crests inside #personal-journey
    const shell = document.createElement('div');
    shell.id = 'noble-wing-shell';
    shell.className = 'noble-wing-shell';
    shell.innerHTML = `
      <div class="noble-crest-bar" aria-label="İmza Külliyat Seçkisi">
        <div class="noble-crest-head">
          <span class="noble-crest-eyebrow">SEÇKİN KÜLLİYAT SÜTUNLARI · ${ownReposCount} ÖZGÜN DEPO · ${bakedCount} SİTEYE GÖMÜLÜ README</span>
          <span class="noble-crest-note">${dossierCount} Amiral Dossier · ${publicReposCount} Toplam Public Repo</span>
        </div>
        <div class="noble-crest-grid">
          ${FEATURED_CRESTS.map(
            (c) => `
            <button type="button" class="noble-crest-card" data-noble-dossier="${esc(c.repo)}">
              <div class="noble-crest-top">
                <span class="noble-crest-code">${esc(c.code)}</span>
                <span class="noble-crest-tag">${esc(c.tag)}</span>
              </div>
              <strong>${esc(c.label)}</strong>
              <span class="noble-crest-slug">${esc(c.repo)} →</span>
            </button>`
          ).join('')}
        </div>
      </div>

      <div class="noble-wing-nav" role="tablist" aria-label="Fasıl I Görünüm Kanatları">
        <button type="button" class="noble-wing-btn active" role="tab" aria-selected="true" data-wing-tab="ecosystem">
          <span class="noble-wing-num">01</span>
          <span class="noble-wing-label">Açık Kaynak &amp; GitHub Ekosistemi (${ownReposCount})</span>
        </button>
        <button type="button" class="noble-wing-btn" role="tab" aria-selected="false" data-wing-tab="celestial">
          <span class="noble-wing-num">02</span>
          <span class="noble-wing-label">81 Yıldız Anadolu Gök Atlası</span>
        </button>
        <button type="button" class="noble-wing-btn" role="tab" aria-selected="false" data-wing-tab="personal">
          <span class="noble-wing-num">03</span>
          <span class="noble-wing-label">Kişisel Ritim &amp; Mezopotamya (0/9)</span>
        </button>
      </div>
    `;

    journey.insertBefore(shell, journey.firstChild);

    shell.querySelectorAll('[data-noble-dossier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const repo = btn.getAttribute('data-noble-dossier');
        if (typeof window.OPEN_REPO_DOSSIER === 'function') {
          window.OPEN_REPO_DOSSIER(repo);
        }
      });
    });

    let activeWing = 'ecosystem';

    function applyWingState() {
      // Adopt #utopia-celestial-card into #personal-journey if mounted elsewhere
      const celestialCard = document.getElementById('utopia-celestial-card');
      if (celestialCard && celestialCard.parentNode !== journey) {
        journey.appendChild(celestialCard);
      }

      const children = Array.from(journey.children).filter((el) => el.id !== 'noble-wing-shell');
      children.forEach((el) => {
        let wing = 'personal';
        if (el.id === 'utopia-github-ecosystem') wing = 'ecosystem';
        else if (el.id === 'utopia-celestial-card') wing = 'celestial';
        el.classList.add('noble-wing-panel');
        const show = wing === activeWing;
        el.classList.toggle('is-wing-hidden', !show);
      });

      shell.querySelectorAll('[data-wing-tab]').forEach((btn) => {
        const isActive = btn.getAttribute('data-wing-tab') === activeWing;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });

      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
        window.dispatchEvent(new CustomEvent('noble:wing-changed', { detail: { wing: activeWing } }));
      });
    }

    shell.querySelectorAll('[data-wing-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeWing = btn.getAttribute('data-wing-tab');
        applyWingState();
      });
    });

    // Run after sibling init() hooks have appended their cards into #personal-journey
    requestAnimationFrame(() => {
      applyWingState();
      setTimeout(applyWingState, 120);
    });

    // 3. Unified Live Scroll & Fasıl Compass FAB (bottom-left so right-side AI FAB stays clear)
    if (!document.getElementById('noble-compass-fab')) {
      const fab = document.createElement('button');
      fab.id = 'noble-compass-fab';
      fab.type = 'button';
      fab.className = 'noble-compass-fab';
      fab.setAttribute('aria-label', 'Sayfa başına dön');
      fab.textContent = '↑ FASIL I · 0%';
      document.body.appendChild(fab);

      fab.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      const updateCompass = () => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100)));
        const chId = api && typeof api.getActiveChapter === 'function' ? api.getActiveChapter() : 'atlas';
        const chLabel = CHAPTER_LABELS[chId] || 'FASIL I';
        fab.textContent = `↑ ${chLabel} · %${pct}`;
        fab.classList.toggle('visible', window.scrollY > 380);
      };
      window.addEventListener('scroll', updateCompass, { passive: true });
      window.addEventListener('hashchange', () => setTimeout(updateCompass, 60));
      document.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('[data-chapter-link],[data-go-chapter]')) {
          setTimeout(updateCompass, 80);
        }
      });
      updateCompass();
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaNobleStage = { init };
})();
