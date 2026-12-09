/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi
   Archival Analytics Ledger: 7-Region Breakdown, Extremes & 01-81 Plate Matrix
   ========================================================================== */
(function () {
  'use strict';

  const REGION_ORDER = [
    { code: '01_Marmara', name: 'Marmara' },
    { code: '02_Ege', name: 'Ege' },
    { code: '03_Akdeniz', name: 'Akdeniz' },
    { code: '04_IcAnadolu', name: 'İç Anadolu' },
    { code: '05_Karadeniz', name: 'Karadeniz' },
    { code: '06_DoguAnadolu', name: 'Doğu Anadolu' },
    { code: '07_GuneydoguAnadolu', name: 'Güneydoğu Anadolu' }
  ];

  const REGION_NAME_MAP = Object.fromEntries(
    REGION_ORDER.map((r) => [r.code, r.name])
  );

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function padPlate(plate) {
    const n = Number(plate);
    return Number.isFinite(n) && n > 0 ? String(n).padStart(2, '0') : '--';
  }

  function formatPct(visited, total) {
    if (!total) return '0';
    const pct = Math.round((visited / total) * 1000) / 10;
    return Number.isInteger(pct) ? String(pct) : pct.toFixed(1);
  }

  function getProvinces(app) {
    const state = (app && app.state) || {};
    const list =
      Array.isArray(state.list) && state.list.length
        ? state.list.slice()
        : Object.entries(state.provinces || {}).map(([key, p]) => ({ key, ...p }));
    return list.sort((a, b) => Number(a.plate || 0) - Number(b.plate || 0));
  }

  function computeRegionalBreakdown(provinces, stats) {
    const buckets = new Map();

    provinces.forEach((p) => {
      const code = p.region_code || p.region || 'Diğer';
      if (!buckets.has(code)) {
        buckets.set(code, {
          code,
          name: REGION_NAME_MAP[code] || p.region || code,
          visited: 0,
          total: 0
        });
      }
      const b = buckets.get(code);
      b.total += 1;
      if (p.visited) b.visited += 1;
    });

    if (!buckets.size && stats && stats.regional_breakdown) {
      Object.entries(stats.regional_breakdown).forEach(([code, info]) => {
        buckets.set(code, {
          code,
          name: REGION_NAME_MAP[code] || info.name || code,
          visited: Number(info.visited || 0),
          total: Number(info.total || 0)
        });
      });
    }

    return Array.from(buckets.values())
      .map((b) => ({
        ...b,
        pctNum: b.total > 0 ? (b.visited / b.total) * 100 : 0,
        pctLabel: formatPct(b.visited, b.total)
      }))
      .sort((a, b) => {
        if (b.pctNum !== a.pctNum) return b.pctNum - a.pctNum;
        if (b.visited !== a.visited) return b.visited - a.visited;
        return a.name.localeCompare(b.name, 'tr');
      });
  }

  function computeGeographicExtremes(provinces) {
    const visited = provinces.filter(
      (p) =>
        Boolean(p.visited) &&
        Number.isFinite(Number(p.lat)) &&
        Number.isFinite(Number(p.lng))
    );
    if (!visited.length) return [];

    const pickExtreme = (cmp) =>
      visited.reduce((best, cur) => (cmp(cur, best) ? cur : best), visited[0]);

    const west = pickExtreme((a, b) => Number(a.lng) < Number(b.lng));
    const east = pickExtreme((a, b) => Number(a.lng) > Number(b.lng));
    const north = pickExtreme((a, b) => Number(a.lat) > Number(b.lat));
    const south = pickExtreme((a, b) => Number(a.lat) < Number(b.lat));

    return [
      { dir: 'En Batı', coord: `${Number(west.lng).toFixed(2)}° D`, province: west },
      { dir: 'En Doğu', coord: `${Number(east.lng).toFixed(2)}° D`, province: east },
      { dir: 'En Kuzey', coord: `${Number(north.lat).toFixed(2)}° K`, province: north },
      { dir: 'En Güney', coord: `${Number(south.lat).toFixed(2)}° K`, province: south }
    ];
  }

  function renderRegionalBars(regions) {
    if (!regions.length) {
      return '<p style="font-size:0.84rem;color:var(--muted);">Bölge dağılımı verisi bulunamadı.</p>';
    }

    return `
      <div class="ax-reg-bars">
        ${regions
          .map(
            (r) => `
          <div class="ax-reg-row">
            <span class="ax-reg-name">${esc(r.name)}</span>
            <div class="ax-reg-track" style="background:var(--paper-warm);">
              <div class="ax-reg-fill" style="width:${esc(r.pctNum.toFixed(1))}%;background:var(--green);"></div>
            </div>
            <span class="ax-reg-stat">${esc(`${r.visited} / ${r.total}`)} · <strong>%${esc(r.pctLabel)}</strong></span>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  function renderExtremes(extremes) {
    if (!extremes.length) {
      return '<p style="font-size:0.84rem;color:var(--muted);">Henüz ziyaret edilmiş il kaydı bulunmuyor.</p>';
    }

    return `
      <div class="ax-extremes-grid">
        ${extremes
          .map((item) => {
            const p = item.province;
            const plate = padPlate(p.plate);
            return `
              <button
                type="button"
                class="ax-extreme-item"
                data-open-city="${esc(p.key)}"
                aria-label="${esc(`${item.dir}: ${plate} ${p.name} (${item.coord})`)}"
                style="display:flex;flex-direction:column;gap:3px;text-align:left;cursor:pointer;"
              >
                <span style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--muted);font-weight:700;">${esc(item.dir)}</span>
                <strong style="font-family:var(--serif);font-size:0.98rem;color:var(--ink);">${esc(plate)} · ${esc(p.name)}</strong>
                <span style="font-size:0.75rem;color:var(--muted);">${esc(p.region || '')} · ${esc(item.coord)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderPlateMatrix(provinces) {
    if (!provinces.length) {
      return '<p style="font-size:0.84rem;color:var(--muted);">Plaka matrisi için il verisi bulunamadı.</p>';
    }

    return `
      <div class="ax-plate-grid" role="list" aria-label="01–81 Plaka Mühür Matrisi">
        ${provinces
          .map((p) => {
            const plate = padPlate(p.plate);
            const visitedClass = p.visited ? ' visited' : '';
            const statusText = p.visited ? 'Gezildi' : 'Bekliyor';
            return `
              <button
                type="button"
                class="ax-plate-cell${visitedClass}"
                data-open-city="${esc(p.key)}"
                title="${esc(`${plate} · ${p.name} (${statusText})`)}"
                aria-label="${esc(`${plate} ${p.name}, ${statusText}`)}"
              >
                <span class="ax-plate-num" style="line-height:1.1;">${esc(plate)}</span>
                <span class="ax-plate-name" style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:0.64rem;font-weight:500;">${esc(p.name)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function render(app, mount) {
    const state = (app && app.state) || {};
    const provinces = getProvinces(app);
    const regions = computeRegionalBreakdown(provinces, state.stats);
    const extremes = computeGeographicExtremes(provinces);

    mount.innerHTML = `
      <div class="ax-analytics-wrap">
        <div class="ax-analytics-card">
          <h3>7 Bölge Keşif Dağılımı</h3>
          ${renderRegionalBars(regions)}
          <h4 style="margin-top:6px;">Coğrafi Uç Noktalar</h4>
          ${renderExtremes(extremes)}
        </div>
        <div class="ax-analytics-card">
          <h3>01–81 Plaka Mühür Matrisi</h3>
          ${renderPlateMatrix(provinces)}
        </div>
      </div>
    `;

    if (!mount.dataset.axAnalyticsBound) {
      mount.dataset.axAnalyticsBound = '1';
      mount.addEventListener('click', (e) => {
        const trigger =
          e.target && e.target.closest ? e.target.closest('[data-open-city]') : null;
        if (!trigger) return;
        const key = trigger.getAttribute('data-open-city');
        if (key && app && typeof app.openDossier === 'function') {
          app.openDossier(key);
        }
      });
    }
  }

  function init(app) {
    const mount =
      document.querySelector('#analytics #analytics-mount') ||
      document.getElementById('analytics-mount');
    if (!mount) return;
    render(app, mount);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.analyticsLedger = { init };
})();
