/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi (Archival Scrollytelling Chronicle)
   Split editorial chronicle inspired by mapbox/storytelling paired with
   dnomak/svg-turkiye-haritasi (MIT) real 81-province SVG border map.
   Registers on window.ANADOLU_ATLAS_EXT.scrollytelling = { init(app) }
   ========================================================================== */
(function () {
  'use strict';

  const REGION_ORDER = [
    'Marmara',
    'Ege',
    'Akdeniz',
    'İç Anadolu',
    'Karadeniz',
    'Doğu Anadolu',
    'Güneydoğu Anadolu'
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPlate(plate) {
    return String(Number(plate) || 0).padStart(2, '0');
  }

  function getAllProvinces(app) {
    if (app && app.state && Array.isArray(app.state.list) && app.state.list.length) {
      return app.state.list;
    }
    const raw = (window.TRAVEL_DATA && window.TRAVEL_DATA.provinces) || {};
    return Object.entries(raw)
      .map(([key, p]) => ({ key, ...p }))
      .sort((a, b) => (a.plate || 0) - (b.plate || 0));
  }

  function openCityDossier(app, key) {
    if (!key) return;
    if (app && typeof app.openDossier === 'function') {
      app.openDossier(key);
    } else if (window.ANADOLU_ATLAS && typeof window.ANADOLU_ATLAS.openDossier === 'function') {
      window.ANADOLU_ATLAS.openDossier(key);
    }
  }

  async function init(app) {
    const mount = document.getElementById('chronicle-mount');
    if (!mount) return;

    const allProvinces = getAllProvinces(app);
    const byPlate = new Map(allProvinces.map((p) => [Number(p.plate), p]));

    const allVisited = allProvinces
      .filter((p) => Boolean(p.visited))
      .sort((a, b) => (a.lng - b.lng) || (a.lat - b.lat) || ((a.plate || 0) - (b.plate || 0)));

    if (!allVisited.length) {
      mount.innerHTML = '<p class="ax-story-empty">Henüz ziyaret edilen il kaydı bulunmamaktadır.</p>';
      return;
    }

    const regionCounts = new Map();
    allVisited.forEach((p) => {
      const reg = p.region || '';
      if (reg) regionCounts.set(reg, (regionCounts.get(reg) || 0) + 1);
    });

    const activeRegions = REGION_ORDER.filter((reg) => (regionCounts.get(reg) || 0) > 0);
    // Include any unexpected region names gracefully if present
    regionCounts.forEach((_, reg) => {
      if (!activeRegions.includes(reg)) activeRegions.push(reg);
    });

    let currentRegion = 'all';
    let filteredChapters = allVisited.slice();
    let currentPlate = Number(filteredChapters[0].plate);
    let observer = null;
    let svgGroups = [];

    mount.innerHTML = `
      <div class="ax-story-filters" role="tablist" aria-label="Bölgeye göre seyahatname süzgeci">
        <button type="button" class="btn ax-story-filter active" data-story-region="all" aria-pressed="true">
          Tümü (${allVisited.length})
        </button>
        ${activeRegions
          .map(
            (reg) => `
          <button type="button" class="btn ax-story-filter" data-story-region="${esc(reg)}" aria-pressed="false" title="${esc(reg)} (${regionCounts.get(reg)} il)">
            ${esc(reg)}
          </button>
        `
          )
          .join('')}
      </div>
      <div class="ax-story-grid">
        <div class="ax-story-chapters"></div>
        <aside class="ax-story-map-sticky" aria-label="Aktif Bölüm Haritası">
          <div class="ax-story-sticky-head">
            <h3 class="ax-story-sticky-title"></h3>
            <span class="ax-story-sticky-step"></span>
          </div>
          <div class="ax-story-svg-stage"></div>
          <div class="ax-play-bar ax-story-sticky-foot">
            <div class="map-legend">
              <span><i style="background:var(--svg-visited)"></i>Ziyaret Edildi</span>
              <span><i style="background:var(--red)"></i>Aktif Bölüm</span>
            </div>
            <span class="ax-story-hint">Haritada bir ile tıklayın</span>
          </div>
        </aside>
      </div>
    `;

    const filtersEl = mount.querySelector('.ax-story-filters');
    const chaptersEl = mount.querySelector('.ax-story-chapters');
    const stickyTitleEl = mount.querySelector('.ax-story-sticky-title');
    const stickyStepEl = mount.querySelector('.ax-story-sticky-step');
    const svgStageEl = mount.querySelector('.ax-story-svg-stage');

    function setActiveChapter(plate, index) {
      currentPlate = Number(plate);
      const prov = filteredChapters[index] || byPlate.get(currentPlate);
      const total = filteredChapters.length;

      chaptersEl.querySelectorAll('.ax-story-card').forEach((card) => {
        const isMatch = Number(card.getAttribute('data-story-plate')) === currentPlate;
        card.classList.toggle('active', isMatch);
      });

      svgGroups.forEach((g) => {
        const gPlate = Number(g.getAttribute('data-plakakodu'));
        g.classList.toggle('is-current', gPlate === currentPlate);
      });

      if (stickyTitleEl && prov) {
        stickyTitleEl.textContent = `${formatPlate(prov.plate)} · ${prov.name}`;
      }
      if (stickyStepEl && total) {
        const stepIdx = index >= 0 ? index : 0;
        stickyStepEl.textContent = `Bölüm ${stepIdx + 1} / ${total}`;
      }
    }

    function bindChapterObserver() {
      if (observer) {
        observer.disconnect();
        observer = null;
      }

      const cards = Array.from(chaptersEl.querySelectorAll('.ax-story-card'));
      if (!cards.length || typeof IntersectionObserver === 'undefined') return;

      observer = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i += 1) {
            const entry = entries[i];
            if (!entry.isIntersecting) continue;
            const card = entry.target;
            const idx = cards.indexOf(card);
            if (idx === -1) continue;
            const plate = Number(card.getAttribute('data-story-plate'));
            setActiveChapter(plate, idx);
            break;
          }
        },
        {
          root: null,
          rootMargin: '-25% 0px -45% 0px',
          threshold: 0
        }
      );

      cards.forEach((card) => observer.observe(card));
    }

    function renderChapters(region) {
      currentRegion = region || 'all';
      filteredChapters =
        currentRegion === 'all'
          ? allVisited.slice()
          : allVisited.filter((p) => p.region === currentRegion);

      filtersEl.querySelectorAll('.ax-story-filter').forEach((btn) => {
        const isSelected = btn.getAttribute('data-story-region') === currentRegion;
        btn.classList.toggle('active', isSelected);
        btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      });

      const total = filteredChapters.length;
      if (!total) {
        chaptersEl.innerHTML = '<p class="ax-story-empty">Bu bölgede henüz ziyaret edilen il bulunmamaktadır.</p>';
        if (stickyTitleEl) stickyTitleEl.textContent = 'Anadolu';
        if (stickyStepEl) stickyStepEl.textContent = '0 / 0';
        return;
      }

      chaptersEl.innerHTML = filteredChapters
        .map((p, idx) => {
          const plateStr = formatPlate(p.plate);
          const quoteText = p.custom_quote || p.quote || '';
          const landmarksText = (p.landmarks || []).slice(0, 4).join(' · ');
          const libraryText = p.custom_library || p.library || 'İl Halk Kütüphanesi';

          return `
            <article class="ax-story-card ${idx === 0 ? 'active' : ''}" data-story-plate="${Number(p.plate)}" data-story-key="${esc(p.key)}" data-story-region="${esc(p.region)}">
              <img src="${esc(p.banner_rel || 'assets/banner.jpg')}" alt="${esc(p.name)}" loading="lazy" decoding="async">
              <div class="ax-story-card-body">
                <div class="eyebrow ax-story-kicker">Bölüm ${idx + 1} / ${total} · ${esc(plateStr)} · ${esc(p.region)}</div>
                <h3 class="ax-story-title">${esc(p.name)}</h3>
                ${quoteText ? `<blockquote class="ax-story-quote">"${esc(quoteText)}"</blockquote>` : ''}
                ${landmarksText ? `<p class="ax-story-landmarks"><strong>Öne Çıkan Duraklar:</strong> ${esc(landmarksText)}</p>` : ''}
                <p class="ax-story-library"><strong>Kütüphane Ofisi:</strong> ${esc(libraryText)}</p>
                <div class="ax-story-actions">
                  <button type="button" class="btn ax-story-dossier-btn" data-dossier-key="${esc(p.key)}">İl Dosyasını Aç ➔</button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');

      setActiveChapter(filteredChapters[0].plate, 0);
      bindChapterObserver();
    }

    filtersEl.addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('.ax-story-filter') : null;
      if (!btn) return;
      const region = btn.getAttribute('data-story-region') || 'all';
      if (region === currentRegion) return;
      renderChapters(region);
    });

    chaptersEl.addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('[data-dossier-key]') : null;
      if (btn) {
        openCityDossier(app, btn.getAttribute('data-dossier-key'));
        return;
      }
      const card = e.target.closest ? e.target.closest('.ax-story-card') : null;
      if (!card) return;
      const plate = Number(card.getAttribute('data-story-plate'));
      const idx = filteredChapters.findIndex((c) => Number(c.plate) === plate);
      if (idx !== -1) setActiveChapter(plate, idx);
    });

    renderChapters('all');

    // Fetch real 81-province SVG map for sticky chronicle stage
    try {
      const res = await fetch('assets/svg-turkiye-haritasi.svg');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const svgText = await res.text();
      svgStageEl.innerHTML = svgText;

      const svg = svgStageEl.querySelector('svg');
      if (!svg) return;

      svgGroups = Array.from(svg.querySelectorAll('g[data-plakakodu]'));
      svgGroups.forEach((g) => {
        const plate = Number(g.getAttribute('data-plakakodu'));
        const prov = byPlate.get(plate);
        if (!prov) return;

        if (prov.visited) g.classList.add('visited');
        if (plate === currentPlate) g.classList.add('is-current');

        g.style.cursor = 'pointer';
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute(
          'aria-label',
          `${formatPlate(prov.plate)} ${prov.name} — ${prov.visited ? 'Bölüme git' : 'İl dosyasını aç'}`
        );

        let titleNode = g.querySelector('title');
        if (!titleNode) {
          titleNode = document.createElementNS('http://www.w3.org/2000/svg', 'title');
          g.insertBefore(titleNode, g.firstChild);
        }
        titleNode.textContent = `${formatPlate(prov.plate)} · ${prov.name} (${prov.visited ? 'Gezildi' : 'Bekliyor'})`;
      });

      function handleSvgActivate(target) {
        const g = target && target.closest ? target.closest('g[data-plakakodu]') : null;
        if (!g) return;
        const plate = Number(g.getAttribute('data-plakakodu'));
        const prov = byPlate.get(plate);
        if (!prov) return;

        if (!prov.visited) {
          openCityDossier(app, prov.key);
          return;
        }

        // If filtered to another region, reset to all so the target chapter is visible
        let idx = filteredChapters.findIndex((c) => Number(c.plate) === plate);
        if (idx === -1) {
          renderChapters('all');
          idx = filteredChapters.findIndex((c) => Number(c.plate) === plate);
        }

        const targetCard = chaptersEl.querySelector(`.ax-story-card[data-story-plate="${plate}"]`);
        if (targetCard) {
          setActiveChapter(plate, idx);
          targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          openCityDossier(app, prov.key);
        }
      }

      svg.addEventListener('click', (e) => handleSvgActivate(e.target));
      svg.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          const g = e.target && e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
          if (!g) return;
          e.preventDefault();
          handleSvgActivate(g);
        }
      });
    } catch (err) {
      svgStageEl.innerHTML = '<p class="ax-story-empty">SVG harita yüklenemedi.</p>';
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.scrollytelling = { init };
})();
