/* ==========================================================================
   Dijital Seyyah — Interactive Visit Tracker & Expedition Simulator (v76)
   Allows live toggling of any of the 81 provinces (persisted in localStorage)
   with instant recalculation of Metric Ribbon, SVG Map, 7 Region Ratios,
   81 Province Cards & 2-Opt Route Planner.
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'seyyah_visit_overrides_v1';

  function loadOverrides() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveOverrides(map) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (_) { /* ignore quota */ }
  }

  function downloadJson(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  function applyOverridesToState(api, overrides) {
    api.state.list.forEach((p) => {
      const hasOv = Object.prototype.hasOwnProperty.call(overrides, p.key);
      const val = hasOv ? Boolean(overrides[p.key]) : Boolean(p.defaultVisited);
      p.visited = val;
      if (api.state.provinces[p.key]) {
        api.state.provinces[p.key].visited = val;
      }
    });
  }

  function init(api) {
    if (!api || !api.state || !api.state.list.length) return;

    let overrides = loadOverrides();
    if (Object.keys(overrides).length) {
      applyOverridesToState(api, overrides);
      api.recalculateAndRender();
    }

    // 1. Mount subtle archival Expedition Simulator Ribbon under #map-stage-card
    const mapCard = document.querySelector('.map-stage-card');
    if (mapCard && !document.getElementById('visit-tracker-bar')) {
      const bar = document.createElement('div');
      bar.id = 'visit-tracker-bar';
      bar.className = 'tracker-ribbon';
      mapCard.insertAdjacentElement('afterend', bar);
    }

    function renderBar() {
      const bar = document.getElementById('visit-tracker-bar');
      if (!bar) return;
      const diffCount = Object.keys(overrides).length;
      const visitedCount = api.state.list.filter((p) => p.visited).length;
      const mesoPending = api.state.list.filter((p) => p.region_code === '07_GuneydoguAnadolu' && !p.visited).length;

      bar.innerHTML = `
        <div class="tracker-ribbon-info">
          <span class="tracker-badge ${diffCount ? 'custom' : ''}">${diffCount ? `Özel Simülasyon (${diffCount} değişiklik)` : 'Arşiv Varsayılanı · Bahattin Yunus'}</span>
          <span class="tracker-summary">Canlı Durum: <strong>${visitedCount} / 81</strong> il (${((visitedCount / 81) * 100).toFixed(1)}%) — İl dosyasından herhangi bir ili anlık işaretleyebilirsiniz.</span>
        </div>
        <div class="tracker-ribbon-actions">
          ${mesoPending > 0 ? '<button type="button" class="btn" id="btn-sim-meso">Mezopotamya 9 İl Simüle Et</button>' : ''}
          ${diffCount > 0 ? '<button type="button" class="btn btn-red" id="btn-reset-visits">Varsayılana Sıfırla (39/81)</button>' : ''}
          <button type="button" class="btn" id="btn-export-progress">İlerleme JSON</button>
        </div>
      `;

      const btnMeso = document.getElementById('btn-sim-meso');
      if (btnMeso) {
        btnMeso.addEventListener('click', () => {
          api.state.list.forEach((p) => {
            if (p.region_code === '07_GuneydoguAnadolu') overrides[p.key] = true;
          });
          saveOverrides(overrides);
          applyOverridesToState(api, overrides);
          api.recalculateAndRender();
          renderBar();
        });
      }

      const btnReset = document.getElementById('btn-reset-visits');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          overrides = {};
          saveOverrides(overrides);
          applyOverridesToState(api, overrides);
          api.recalculateAndRender();
          renderBar();
        });
      }

      const btnExport = document.getElementById('btn-export-progress');
      if (btnExport) {
        btnExport.addEventListener('click', () => {
          const visitedKeys = api.state.list.filter((p) => p.visited).map((p) => ({
            plate: p.plate,
            key: p.key,
            name: p.name,
            region: p.region
          }));
          downloadJson('dijital-seyyah-ilerleme.json', {
            exported_at: new Date().toISOString(),
            visited_count: visitedKeys.length,
            total_count: api.state.list.length,
            percentage: Number(((visitedKeys.length / api.state.list.length) * 100).toFixed(1)),
            visited_provinces: visitedKeys
          });
        });
      }
    }

    renderBar();

    // 2. Wrap api.openDossier to inject a live "Ziyaret Durumunu Değiştir" button inside every province dossier
    const origOpen = api.openDossier;
    api.openDossier = function (key) {
      origOpen(key);
      const modal = document.getElementById('dossier-modal');
      const prov = api.state.list.find((p) => p.key === key);
      if (!modal || !prov) return;

      const body = modal.querySelector('.dossier-body');
      if (!body || body.querySelector('.dossier-visit-toggle')) return;

      const wrap = document.createElement('div');
      wrap.className = 'dossier-visit-toggle';
      wrap.innerHTML = `
        <div class="dossier-visit-copy">
          <strong>Sefer Kayıt Durumu:</strong>
          <span>${prov.visited ? 'Bu il ziyaret edildi olarak kayıtlı.' : 'Bu il henüz keşif listesinde bekliyor.'}</span>
        </div>
        <button type="button" class="btn ${prov.visited ? '' : 'btn-ink'}" id="btn-toggle-prov-visit">
          ${prov.visited ? 'Bekleyenlere Al' : '✓ Ziyaret Edildi İşaretle'}
        </button>
      `;
      body.insertAdjacentElement('afterbegin', wrap);

      const btn = wrap.querySelector('#btn-toggle-prov-visit');
      if (btn) {
        btn.addEventListener('click', () => {
          const nextVal = !prov.visited;
          if (nextVal === Boolean(prov.defaultVisited)) {
            delete overrides[prov.key];
          } else {
            overrides[prov.key] = nextVal;
          }
          saveOverrides(overrides);
          applyOverridesToState(api, overrides);
          api.recalculateAndRender();
          renderBar();
          api.openDossier(prov.key);
        });
      }
    };
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.visitTracker = { init };
})();
