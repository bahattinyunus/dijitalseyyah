/* ==========================================================================
   Dijital Seyyah — Archival Province Comparison Matrix
   Side-by-side comparison workbench for any two of the 81 Anatolian provinces.
   ========================================================================== */
(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function haversineAirKm(a, b) {
    if (!a || !b) return 0;
    if (a.key && b.key && a.key === b.key) return 0;
    const lat1 = Number(a.lat);
    const lng1 = Number(a.lng);
    const lat2 = Number(b.lat);
    const lng2 = Number(b.lng);
    if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return 0;

    const R = 6371.0;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const s =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
  }

  function buildOptionsHtml(list, selectedKey) {
    return list
      .map((p) => {
        const plate = String(p.plate || 0).padStart(2, '0');
        const sel = p.key === selectedKey ? ' selected' : '';
        return `<option value="${esc(p.key)}"${sel}>${esc(plate)} · ${esc(p.name)}</option>`;
      })
      .join('');
  }

  function renderDistBadgeHtml(cityA, cityB) {
    const air = haversineAirKm(cityA, cityB);
    const road = Math.round(air * 1.35);
    const hours = (road / 80).toFixed(1);
    const sameRegion =
      Boolean(cityA && cityB) &&
      ((cityA.region_code && cityB.region_code && cityA.region_code === cityB.region_code) ||
        (cityA.region && cityB.region && cityA.region === cityB.region));
    const regionLabel = sameRegion ? 'Aynı Bölge' : 'Farklı Bölgeler';

    return [
      `<span>Kuş Uçuşu Mesafe: <strong>${esc(air.toLocaleString('tr-TR'))} km</strong></span>`,
      `<span aria-hidden="true">·</span>`,
      `<span>Tahmini Karayolu: <strong>${esc(road.toLocaleString('tr-TR'))} km</strong></span>`,
      `<span aria-hidden="true">·</span>`,
      `<span>Tahmini Sürüş: <strong>${esc(hours)} saat</strong></span>`,
      `<span aria-hidden="true">·</span>`,
      `<span>Bölge Ortaklığı: <strong style="color:${sameRegion ? 'var(--green)' : 'var(--ink)'};">${esc(regionLabel)}</strong></span>`
    ].join('');
  }

  function renderProvinceColHtml(p, monCount, slotLabel) {
    if (!p) {
      return '<article class="ax-compare-col"><p style="padding:16px;color:var(--muted);">İl verisi bulunamadı.</p></article>';
    }

    const plate = String(p.plate || 0).padStart(2, '0');
    const banner = p.banner_rel || 'assets/banner.jpg';
    const landmarks = Array.isArray(p.landmarks) ? p.landmarks : [];
    const specialties = Array.isArray(p.specialties) ? p.specialties : [];
    const libraryName = p.custom_library || p.library || 'İl Halk Kütüphanesi';
    const visitedClass = p.visited ? 'visited' : '';
    const visitedLabel = p.visited ? 'Gezildi' : 'Bekliyor';

    return `
      <article class="ax-compare-col" data-cmp-slot="${esc(slotLabel)}">
        <div
          class="ax-compare-hero"
          data-open-city="${esc(p.key)}"
          role="button"
          tabindex="0"
          aria-label="${esc(p.name)} il dosyasını aç"
          style="cursor:pointer;"
        >
          <img src="${esc(banner)}" alt="${esc(p.name)}" loading="lazy" decoding="async">
          <span class="city-plate-tag">${esc(plate)}</span>
          <span class="city-status-tag ${esc(visitedClass)}">${esc(visitedLabel)}</span>
        </div>

        <div class="ax-compare-body" style="padding-top:16px;display:flex;flex-direction:column;gap:14px;flex:1;">
          <header class="ax-compare-head" style="display:flex;flex-direction:column;gap:4px;padding-bottom:10px;border-bottom:1px solid var(--line);">
            <div class="ax-compare-meta" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span style="font-size:0.72rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--red);">
                Plaka ${esc(plate)} · ${esc(p.region || '')}
              </span>
              <span class="pill-dot ${esc(visitedClass)}"><i></i>${esc(visitedLabel)}</span>
            </div>
            <h3 style="font-family:var(--serif);font-size:1.45rem;line-height:1.15;color:var(--ink);">${esc(p.name)}</h3>
          </header>

          <div class="ax-compare-stats" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
            <div style="padding:10px 12px;border-radius:var(--radius);border:1px solid var(--line);background:var(--surface);">
              <span style="display:block;font-size:0.68rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted);font-weight:600;">Miras Durağı</span>
              <strong style="font-family:var(--serif);font-size:1.1rem;color:var(--ink);">${esc(landmarks.length)} durak</strong>
            </div>
            <div style="padding:10px 12px;border-radius:var(--radius);border:1px solid var(--line);background:var(--surface);">
              <span style="display:block;font-size:0.68rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted);font-weight:600;">Özgün Anıt Fotoğrafı</span>
              <strong style="font-family:var(--serif);font-size:1.1rem;color:var(--ink);">${esc(monCount)} fotoğraf</strong>
            </div>
          </div>

          <div class="ax-compare-sec">
            <h4 style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.09em;color:var(--muted);margin-bottom:8px;">
              Miras Durakları (${esc(landmarks.length)})
            </h4>
            <div class="chip-list">
              ${
                landmarks.length
                  ? landmarks.map((item) => `<span class="chip">${esc(item)}</span>`).join('')
                  : '<span class="chip">Kayıtlı durak yok</span>'
              }
            </div>
          </div>

          <div class="ax-compare-sec">
            <h4 style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.09em;color:var(--muted);margin-bottom:8px;">
              Yöresel Lezzetler (${esc(specialties.length)})
            </h4>
            <div class="chip-list">
              ${
                specialties.length
                  ? specialties.map((item) => `<span class="chip">${esc(item)}</span>`).join('')
                  : '<span class="chip">Kayıtlı lezzet yok</span>'
              }
            </div>
          </div>

          <div class="ax-compare-sec">
            <h4 style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.09em;color:var(--muted);margin-bottom:6px;">
              Kütüphane Ofisi
            </h4>
            <p style="font-size:0.84rem;color:var(--ink-soft);line-height:1.5;">${esc(libraryName)}</p>
          </div>

          <div class="ax-compare-foot" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--line);">
            <button type="button" class="btn btn-ink ax-cmp-open" data-open-city="${esc(p.key)}" style="width:100%;">
              İl Dosyasını Aç ➔
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function init(app) {
    if (!app || !app.state) return;
    const section = document.getElementById('compare');
    const mount = (section && section.querySelector('#compare-mount')) || document.getElementById('compare-mount');
    if (!mount) return;

    const list = Array.isArray(app.state.list) ? app.state.list : [];
    const provinces = app.state.provinces || {};
    const monByKey = app.state.monByKey || {};

    if (!list.length) {
      mount.innerHTML = '<div class="ax-compare-box"><p style="color:var(--muted);">Karşılaştırma için il verisi yüklenemedi.</p></div>';
      return;
    }

    let keyA = provinces['01_Marmara/Istanbul'] ? '01_Marmara/Istanbul' : list[0].key;
    let keyB = provinces['04_IcAnadolu/Kayseri']
      ? '04_IcAnadolu/Kayseri'
      : (list[1] ? list[1].key : list[0].key);

    mount.innerHTML = `
      <div class="ax-compare-box">
        <div class="ax-compare-bar">
          <select id="ax-cmp-a" class="select-input" aria-label="Birinci İl">
            ${buildOptionsHtml(list, keyA)}
          </select>
          <button type="button" id="ax-cmp-swap" class="btn" aria-label="Seçili İlleri Değiştir">⇄ Değiştir</button>
          <select id="ax-cmp-b" class="select-input" aria-label="İkinci İl">
            ${buildOptionsHtml(list, keyB)}
          </select>
          <div class="ax-dist-badge" id="ax-dist-badge" aria-live="polite" style="flex-wrap:wrap;max-width:100%;"></div>
        </div>
        <div class="ax-compare-grid" id="ax-cmp-grid"></div>
      </div>
    `;

    const selA = mount.querySelector('#ax-cmp-a');
    const selB = mount.querySelector('#ax-cmp-b');
    const swapBtn = mount.querySelector('#ax-cmp-swap');
    const badgeEl = mount.querySelector('#ax-dist-badge');
    const gridEl = mount.querySelector('#ax-cmp-grid');

    function getCity(key) {
      if (provinces[key]) return { key, ...provinces[key] };
      return list.find((item) => item.key === key) || list[0];
    }

    function renderComparison() {
      const cityA = getCity(keyA);
      const cityB = getCity(keyB);
      const monA = (monByKey[cityA.key] || []).length;
      const monB = (monByKey[cityB.key] || []).length;

      badgeEl.innerHTML = renderDistBadgeHtml(cityA, cityB);
      gridEl.innerHTML =
        renderProvinceColHtml(cityA, monA, 'a') +
        renderProvinceColHtml(cityB, monB, 'b');
    }

    selA.addEventListener('change', (e) => {
      keyA = e.target.value;
      renderComparison();
    });

    selB.addEventListener('change', (e) => {
      keyB = e.target.value;
      renderComparison();
    });

    swapBtn.addEventListener('click', () => {
      const tmp = keyA;
      keyA = keyB;
      keyB = tmp;
      selA.value = keyA;
      selB.value = keyB;
      renderComparison();
    });

    function handleOpenTrigger(target) {
      const trigger = target && target.closest ? target.closest('[data-open-city]') : null;
      if (!trigger) return;
      const cityKey = trigger.getAttribute('data-open-city');
      if (cityKey && typeof app.openDossier === 'function') {
        app.openDossier(cityKey);
      }
    }

    gridEl.addEventListener('click', (e) => {
      handleOpenTrigger(e.target);
    });

    gridEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const trigger = e.target && e.target.closest ? e.target.closest('[data-open-city]') : null;
      if (!trigger || trigger.tagName === 'BUTTON') return;
      e.preventDefault();
      handleOpenTrigger(trigger);
    });

    renderComparison();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.compareMatrix = { init };
})();
