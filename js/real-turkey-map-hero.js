/* ==========================================================================
   Dijital Seyyah — Real 81-Province Interactive Turkey SVG Map Hero
   Powered by MIT-licensed dnomak/svg-turkiye-haritasi (exact geographic borders)
   & clean interaction architecture inspired by thkleinert/travel-map (MIT).
   ========================================================================== */
(function () {
  'use strict';

  const WIDGET_ID = 'seyyah-real-turkey-map-hero';
  const SVG_URL = 'assets/svg-turkiye-haritasi.svg';

  let cachedSvgText = null;
  const uiState = {
    status: 'all', // 'all' | 'visited' | 'pending'
    region: 'all'
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isDashboardActive() {
    const h = window.location.hash || '';
    return h === '' || h === '#' || h === '#dashboard';
  }

  async function loadTurkeySvg() {
    if (cachedSvgText) return cachedSvgText;
    const res = await fetch(SVG_URL);
    if (!res.ok) throw new Error('SVG harita yüklenemedi');
    cachedSvgText = await res.text();
    return cachedSvgText;
  }

  function buildPlateLookup(provincesObj) {
    const map = new Map();
    Object.entries(provincesObj || {}).forEach(([key, p]) => {
      if (p && p.plate != null) {
        map.set(Number(p.plate), { key, ...p });
      }
    });
    return map;
  }

  function countMonumentsByKey() {
    const counts = {};
    const cat = Array.isArray(window.SEYYAH_MONUMENTS_CATALOG) ? window.SEYYAH_MONUMENTS_CATALOG : [];
    cat.forEach((m) => {
      (m.provinces || []).forEach((pk) => {
        counts[pk] = (counts[pk] || 0) + 1;
      });
    });
    return counts;
  }

  async function mountRealMapHero() {
    if (!isDashboardActive()) return;
    const viewport = document.getElementById('viewport-content');
    if (!viewport || document.getElementById(WIDGET_ID)) return;

    const raw = window.TRAVEL_DATA || window.SEYYAH_DATA || null;
    if (!raw || !raw.provinces) return;

    let svgMarkup = '';
    try {
      svgMarkup = await loadTurkeySvg();
    } catch (err) {
      return;
    }

    if (!isDashboardActive() || document.getElementById(WIDGET_ID)) return;

    const plateMap = buildPlateLookup(raw.provinces);
    const monCounts = countMonumentsByKey();
    const stats = raw.stats || { visited_cities: 39, total_cities: 81, progress_pct: 48.1, estimated_km: 12000 };
    const regions = [
      { code: 'all', label: 'Tüm Bölgeler' },
      { code: '01_Marmara', label: 'Marmara' },
      { code: '02_Ege', label: 'Ege' },
      { code: '03_Akdeniz', label: 'Akdeniz' },
      { code: '04_IcAnadolu', label: 'İç Anadolu' },
      { code: '05_Karadeniz', label: 'Karadeniz' },
      { code: '06_DoguAnadolu', label: 'Doğu' },
      { code: '07_GuneydoguAnadolu', label: 'Güneydoğu' }
    ];

    const section = document.createElement('section');
    section.id = WIDGET_ID;
    section.className = 'rtm-hero';
    section.innerHTML = `
      <div class="rtm-topbar">
        <div class="rtm-title-block">
          <h2>Anadolu Seyahatnamesi — 81 İl Keşif Haritası</h2>
          <p>Gerçek coğrafi il sınırları üzerinde keşfedilen menzilleri inceleyin; detay sayfasına gitmek için herhangi bir ile tıklayın.</p>
        </div>
        <div class="rtm-stats-inline">
          <div class="rtm-stat"><strong>${stats.visited_cities} / ${stats.total_cities}</strong><span>Ziyaret Edilen İl</span></div>
          <div class="rtm-stat"><strong>%${stats.progress_pct}</strong><span>Anadolu Kapsamı</span></div>
          <div class="rtm-stat"><strong>${Number(stats.estimated_km || 0).toLocaleString('tr-TR')} km</strong><span>Seyahat İzi</span></div>
        </div>
      </div>

      <div class="rtm-controls">
        <div class="rtm-filter-group" id="rtm-status-filters">
          <button type="button" class="rtm-btn ${uiState.status === 'all' ? 'active' : ''}" data-rtm-status="all">Tümü (81)</button>
          <button type="button" class="rtm-btn ${uiState.status === 'visited' ? 'active' : ''}" data-rtm-status="visited">Gezilen (${stats.visited_cities})</button>
          <button type="button" class="rtm-btn ${uiState.status === 'pending' ? 'active' : ''}" data-rtm-status="pending">Bekleyen (${stats.total_cities - stats.visited_cities})</button>
        </div>
        <div class="rtm-filter-group" id="rtm-region-filters">
          ${regions
            .map(
              (r) =>
                `<button type="button" class="rtm-btn ${uiState.region === r.code ? 'active' : ''}" data-rtm-reg="${r.code}">${r.label}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="rtm-map-stage" id="rtm-map-stage">
        ${svgMarkup}
        <div class="rtm-tooltip" id="rtm-tooltip" hidden></div>
      </div>

      <div class="rtm-footer">
        <div class="rtm-legend">
          <span><i style="background:var(--ed-visited)"></i> Ziyaret Edildi</span>
          <span><i style="background:var(--ed-pending); border:1px solid var(--ed-border-hover)"></i> Keşif Bekliyor</span>
          <span><i style="background:var(--ed-accent)"></i> Seçili / İmleç</span>
        </div>
        <div class="rtm-filter-group">
          <a class="rtm-btn" href="#storyMap">📖 Editoryal Hikâye Akışı</a>
          <a class="rtm-btn" href="#holoGlobe">🌐 3D Küre</a>
          <a class="rtm-btn" href="#fogReplay">🌫️ Sefer Replay</a>
          <a class="rtm-btn" href="#missionControl">🎛️ Sefer Komuta</a>
        </div>
      </div>
    `;

    viewport.insertBefore(section, viewport.firstChild);

    const stage = section.querySelector('#rtm-map-stage');
    const svgEl = stage.querySelector('svg');
    const tooltip = section.querySelector('#rtm-tooltip');
    const provinceGroups = Array.from(svgEl.querySelectorAll('g[data-plakakodu]'));

    function applyFilterStyles() {
      provinceGroups.forEach((g) => {
        const plate = Number(g.getAttribute('data-plakakodu'));
        const prov = plateMap.get(plate);
        if (!prov) return;

        g.classList.toggle('is-visited', Boolean(prov.visited));

        let matches = true;
        if (uiState.status === 'visited' && !prov.visited) matches = false;
        if (uiState.status === 'pending' && prov.visited) matches = false;
        if (uiState.region !== 'all' && prov.region_code !== uiState.region) matches = false;

        g.classList.toggle('is-dimmed', !matches);
      });
    }

    applyFilterStyles();

    // Hover + Click interaction adapted cleanly from dnomak/svg-turkiye-haritasi
    svgEl.addEventListener('mouseover', (e) => {
      const g = e.target && e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
      if (!g) return;
      const plate = Number(g.getAttribute('data-plakakodu'));
      const prov = plateMap.get(plate);
      if (!prov) return;

      const mCount = monCounts[prov.key] || 0;
      tooltip.hidden = false;
      tooltip.innerHTML = `
        <strong>${String(prov.plate).padStart(2, '0')} • ${escapeHtml(prov.name)}</strong>
        <span>${prov.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor'} • ${escapeHtml(prov.region)}</span>
        ${mCount ? `<span>${mCount} özgün anıt fotoğrafı</span>` : ''}
      `;
    });

    svgEl.addEventListener('mousemove', (e) => {
      if (tooltip.hidden) return;
      const rect = stage.getBoundingClientRect();
      const x = Math.min(rect.width - 190, Math.max(10, e.clientX - rect.left + 14));
      const y = Math.max(10, e.clientY - rect.top - 56);
      tooltip.style.left = `${x}px`;
      tooltip.style.top = `${y}px`;
    });

    svgEl.addEventListener('mouseout', (e) => {
      if (!e.relatedTarget || !svgEl.contains(e.relatedTarget) || !e.relatedTarget.closest('g[data-plakakodu]')) {
        tooltip.hidden = true;
      }
    });

    svgEl.addEventListener('click', (e) => {
      const g = e.target && e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
      if (!g) return;
      const plate = Number(g.getAttribute('data-plakakodu'));
      const prov = plateMap.get(plate);
      if (prov) {
        window.location.hash = `#city/${encodeURIComponent(prov.key)}`;
      }
    });

    // Filter buttons
    section.querySelectorAll('[data-rtm-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.status = btn.getAttribute('data-rtm-status') || 'all';
        section.querySelectorAll('[data-rtm-status]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        applyFilterStyles();
      });
    });

    section.querySelectorAll('[data-rtm-reg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.region = btn.getAttribute('data-rtm-reg') || 'all';
        section.querySelectorAll('[data-rtm-reg]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        applyFilterStyles();
      });
    });
  }

  let debounce = null;
  function scheduleMount() {
    clearTimeout(debounce);
    debounce = setTimeout(mountRealMapHero, 140);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const viewport = document.getElementById('viewport-content');
    if (viewport && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(() => {
        if (isDashboardActive() && !document.getElementById(WIDGET_ID)) {
          scheduleMount();
        }
      });
      obs.observe(viewport, { childList: true });
    }
    window.addEventListener('hashchange', scheduleMount);
    scheduleMount();
  });

  window.SEYYAH_MODULES = window.SEYYAH_MODULES || {};
  window.SEYYAH_MODULES.realTurkeyMapHero = {
    loadTurkeySvg,
    refresh: mountRealMapHero
  };
})();
