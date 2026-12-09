/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi (Map-First Web Application)
   Clean architecture adapted from:
     - thkleinert/travel-map (MIT) — Esri ArcGIS keyless basemaps, floating panel,
       flyTo bounds, route casing, keyboard Esc layering
     - dnomak/svg-turkiye-haritasi (MIT) — real 81-province SVG polygon overlay
   Data sources: window.TRAVEL_DATA (web_data.js) + window.SEYYAH_MONUMENTS_CATALOG
   ========================================================================== */
(function () {
  'use strict';

  const ESRI_ATTR =
    '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

  // Exact keyless Esri ArcGIS basemaps from thkleinert/travel-map (MIT)
  const MAP_STYLES = [
    {
      id: 'esri-dark',
      label: 'Koyu Harita',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      attr: ESRI_ATTR,
      theme: 'dark',
      casing: null,
      maxNativeZoom: 16
    },
    {
      id: 'esri-light',
      label: 'Açık Harita',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      attr: ESRI_ATTR,
      theme: 'light',
      casing: 'rgba(0,0,0,0.28)',
      maxNativeZoom: 16
    },
    {
      id: 'esri-street',
      label: 'Sokak Haritası',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attr: '&copy; Esri, HERE, DeLorme',
      theme: 'light',
      casing: 'rgba(255,255,255,0.85)',
      maxNativeZoom: 19
    },
    {
      id: 'esri-satellite',
      label: 'Uydu Görünümü',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attr: '&copy; Esri, DigitalGlobe',
      theme: 'dark',
      casing: 'rgba(0,0,0,0.6)',
      maxNativeZoom: 19
    }
  ];

  const REGION_ORDER = [
    { code: '01_Marmara', label: 'Marmara' },
    { code: '02_Ege', label: 'Ege' },
    { code: '03_Akdeniz', label: 'Akdeniz' },
    { code: '04_IcAnadolu', label: 'İç Anadolu' },
    { code: '05_Karadeniz', label: 'Karadeniz' },
    { code: '06_DoguAnadolu', label: 'Doğu Anadolu' },
    { code: '07_GuneydoguAnadolu', label: 'Güneydoğu Anadolu' }
  ];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normTr(str) {
    if (!str) return '';
    return String(str)
      .replace(/İ/g, 'i')
      .replace(/I/g, 'ı')
      .toLowerCase()
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .trim();
  }

  function haversineRoadKm(a, b) {
    const R = 6371.0;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const s =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.35);
  }

  function twoOpt(stops) {
    if (stops.length <= 3) return stops;
    const len = (seq) => {
      let sum = 0;
      for (let i = 0; i < seq.length - 1; i++) sum += haversineRoadKm(seq[i], seq[i + 1]);
      return sum;
    };
    let best = stops.slice();
    let bestD = len(best);
    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 1; i < best.length - 1; i++) {
        for (let j = i + 1; j < best.length; j++) {
          const cand = best.slice(0, i).concat(best.slice(i, j + 1).reverse(), best.slice(j + 1));
          const d = len(cand);
          if (d + 1 < bestD) {
            best = cand;
            bestD = d;
            improved = true;
          }
        }
      }
    }
    return best;
  }

  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  // Application State
  const state = {
    provinces: {},
    list: [],
    monuments: [],
    monumentsByKey: {},
    activeKey: null,
    styleId: 'esri-dark',
    showRoute: true,
    query: '',
    region: 'all',
    status: 'all', // 'all' | 'visited' | 'pending'
    listOpen: window.innerWidth > 760,
    cachedSvg: null
  };

  let map = null;
  let tileLayer = null;
  let routeGroup = null;
  let markersLayer = null;
  const markerByKey = new Map();

  // DOM refs
  const els = {};

  function cacheDom() {
    els.lpanel = document.getElementById('lpanel');
    els.mobileToggle = document.getElementById('btn-mobile-list');
    els.statVisited = document.getElementById('stat-visited');
    els.statPct = document.getElementById('stat-pct');
    els.statDays = document.getElementById('stat-days');
    els.statKm = document.getElementById('stat-km');
    els.search = document.getElementById('search-input');
    els.region = document.getElementById('region-select');
    els.listScroll = document.getElementById('cities-scroll');
    els.citySheet = document.getElementById('city-sheet');
    els.styleBtn = document.getElementById('btn-style-menu');
    els.stylePopover = document.getElementById('style-menu-popover');
    els.routeToggleBtn = document.getElementById('btn-toggle-route');
    els.modalBackdrop = document.getElementById('modal-backdrop');
    els.modalTitle = document.getElementById('modal-title');
    els.modalBody = document.getElementById('modal-body');
    els.lbBackdrop = document.getElementById('lb-backdrop');
    els.lbImg = document.getElementById('lb-img');
    els.lbCaption = document.getElementById('lb-caption');
  }

  function loadData() {
    const raw = window.TRAVEL_DATA || {};
    state.provinces = raw.provinces || {};
    state.list = Object.entries(state.provinces)
      .map(([key, p]) => ({ key, ...p }))
      .sort((a, b) => (a.plate || 0) - (b.plate || 0));

    state.monuments = Array.isArray(window.SEYYAH_MONUMENTS_CATALOG)
      ? window.SEYYAH_MONUMENTS_CATALOG
      : [];
    state.monumentsByKey = {};
    state.monuments.forEach((m) => {
      (m.provinces || []).forEach((pk) => {
        if (!state.monumentsByKey[pk]) state.monumentsByKey[pk] = [];
        state.monumentsByKey[pk].push(m);
      });
    });

    const stats = raw.stats || {};
    els.statVisited.textContent = `${stats.visited_cities || 39}/${stats.total_cities || 81}`;
    els.statPct.textContent = `%${stats.progress_pct || 48.1}`;
    els.statDays.textContent = `${stats.days_on_road || 195}`;
    const km = Number(stats.estimated_km || 0);
    els.statKm.textContent = km >= 1000 ? `${(km / 1000).toFixed(1)}k` : String(km);
  }

  function applyMapStyle(styleId) {
    const style = MAP_STYLES.find((s) => s.id === styleId) || MAP_STYLES[0];
    state.styleId = style.id;
    document.documentElement.classList.toggle('light', style.theme === 'light');

    if (tileLayer) map.removeLayer(tileLayer);
    tileLayer = L.tileLayer(style.url, {
      attribution: style.attr,
      subdomains: 'abc',
      maxZoom: 19,
      maxNativeZoom: style.maxNativeZoom
    }).addTo(map);

    renderRoutePolyline();
    els.stylePopover.querySelectorAll('.style-menu-item').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-style') === style.id);
    });
  }

  function renderRoutePolyline() {
    if (!routeGroup) return;
    routeGroup.clearLayers();
    if (!state.showRoute) return;

    const style = MAP_STYLES.find((s) => s.id === state.styleId) || MAP_STYLES[0];
    const visitedSeq = state.list
      .filter((p) => p.visited)
      .sort((a, b) => (a.lng - b.lng) || (a.lat - b.lat));

    if (visitedSeq.length < 2) return;
    const latlngs = visitedSeq.map((p) => [p.lat, p.lng]);

    if (style.casing) {
      L.polyline(latlngs, {
        color: style.casing,
        weight: 5,
        opacity: 0.75,
        smoothFactor: 1.5
      }).addTo(routeGroup);
    }

    L.polyline(latlngs, {
      color: style.theme === 'light' ? '#1D6FD8' : '#4FA8FF',
      weight: 2.2,
      opacity: 0.82,
      dashArray: '5, 6',
      smoothFactor: 1.5
    }).addTo(routeGroup);
  }

  function initMap() {
    map = L.map('map', {
      center: [39.05, 35.15],
      zoom: 6,
      minZoom: 5,
      maxZoom: 17,
      zoomControl: false,
      preferCanvas: true
    });

    routeGroup = L.layerGroup().addTo(map);
    markersLayer = L.layerGroup().addTo(map);

    applyMapStyle('esri-dark');

    state.list.forEach((p) => {
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: p.visited ? 6.5 : 4.5,
        fillColor: p.visited ? '#3FB950' : '#8B949E',
        color: '#0D1117',
        weight: 1.6,
        fillOpacity: p.visited ? 0.95 : 0.65
      });

      marker.bindTooltip(
        `${String(p.plate).padStart(2, '0')} ${p.name} • ${p.visited ? 'Gezildi' : 'Bekliyor'}`,
        { direction: 'top', offset: [0, -8], className: 'city-tip' }
      );

      marker.on('click', () => selectCity(p.key, true));
      marker.addTo(markersLayer);
      markerByKey.set(p.key, marker);
    });

    map.on('click', () => {
      if (state.activeKey && window.innerWidth <= 760) {
        closeCitySheet();
      }
    });
  }

  function updateMarkerVisuals() {
    state.list.forEach((p) => {
      const m = markerByKey.get(p.key);
      if (!m) return;
      const isSelected = p.key === state.activeKey;
      m.setStyle({
        radius: isSelected ? 9.5 : p.visited ? 6.5 : 4.5,
        fillColor: isSelected ? '#4FA8FF' : p.visited ? '#3FB950' : '#8B949E',
        weight: isSelected ? 2.5 : 1.5,
        fillOpacity: isSelected ? 1 : p.visited ? 0.92 : 0.55
      });
      if (isSelected) m.bringToFront();
    });
  }

  function getFilteredProvinces() {
    const q = normTr(state.query);
    return state.list.filter((p) => {
      if (state.region !== 'all' && p.region_code !== state.region) return false;
      if (state.status === 'visited' && !p.visited) return false;
      if (state.status === 'pending' && p.visited) return false;
      if (q) {
        const mons = (state.monumentsByKey[p.key] || []).map((m) => m.title).join(' ');
        const blob = normTr(
          `${p.name} ${p.plate} ${p.region} ${(p.landmarks || []).join(' ')} ${(p.specialties || []).join(' ')} ${mons}`
        );
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function renderSidebarList() {
    const filtered = getFilteredProvinces();
    if (!filtered.length) {
      els.listScroll.innerHTML = '<div class="jempty">Eşleşen il bulunamadı.</div>';
      return;
    }

    const byRegion = new Map();
    REGION_ORDER.forEach((r) => byRegion.set(r.code, { label: r.label, items: [] }));
    filtered.forEach((p) => {
      const bucket = byRegion.get(p.region_code);
      if (bucket) bucket.items.push(p);
    });

    let html = '';
    byRegion.forEach((group) => {
      if (!group.items.length) return;
      html += `<div class="jregion-hdr">${escapeHtml(group.label)} (${group.items.length})</div>`;
      group.items.forEach((p) => {
        const activeCls = p.key === state.activeKey ? ' active' : '';
        const monCount = (state.monumentsByKey[p.key] || []).length;
        const sub = monCount
          ? `${p.visited ? 'Gezildi' : 'Bekliyor'} · ${monCount} anıt`
          : p.visited
          ? 'Gezildi · 5 Gün Kuralı'
          : 'Keşif bekliyor';
        html += `
          <button type="button" class="jrow${activeCls}" data-city-key="${escapeHtml(p.key)}">
            <span class="jdot ${p.visited ? 'visited' : ''}"></span>
            <span class="jinfo">
              <div class="jname">${escapeHtml(p.name)}</div>
              <div class="jmeta">${escapeHtml(sub)}</div>
            </span>
            <span class="jplate">${String(p.plate).padStart(2, '0')}</span>
          </button>
        `;
      });
    });

    els.listScroll.innerHTML = html;

    els.listScroll.querySelectorAll('.jrow').forEach((btn) => {
      const key = btn.getAttribute('data-city-key');
      btn.addEventListener('click', () => selectCity(key, true));
      btn.addEventListener('mouseenter', () => {
        const m = markerByKey.get(key);
        if (m) m.openTooltip();
      });
      btn.addEventListener('mouseleave', () => {
        const m = markerByKey.get(key);
        if (m) m.closeTooltip();
      });
    });
  }

  function selectCity(key, updateHash) {
    const p = state.provinces[key];
    if (!p) return;

    state.activeKey = key;
    if (updateHash) {
      const nextHash = `#city/${encodeURIComponent(key)}`;
      if (window.location.hash !== nextHash) {
        history.replaceState(null, '', nextHash);
      }
    }

    updateMarkerVisuals();
    renderSidebarList();

    // Smoothly fly Leaflet map to the selected province
    map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 8), { duration: 0.75 });

    // On mobile, collapse list so City Sheet + Map breathe cleanly
    if (window.innerWidth <= 760) {
      state.listOpen = false;
      els.lpanel.classList.add('closed');
    }

    renderCitySheet(key, p);
  }

  function closeCitySheet() {
    state.activeKey = null;
    els.citySheet.classList.remove('open');
    updateMarkerVisuals();
    renderSidebarList();
    if (window.location.hash.startsWith('#city/')) {
      history.replaceState(null, '', '#');
    }
  }

  function renderCitySheet(key, p) {
    const mons = state.monumentsByKey[key] || [];
    const neighbors = state.list
      .filter((o) => o.key !== key)
      .map((o) => ({ ...o, km: haversineRoadKm(p, o) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 4);

    const photos = [];
    if (p.banner_rel) photos.push({ src: p.banner_rel, title: `${p.name} — Kapak` });
    if (p.gallery_rel) photos.push({ src: p.gallery_rel, title: `${p.name} — Şehir Vitrini` });
    mons.forEach((m) => photos.push({ src: m.src, title: `${m.title} (${m.category})` }));

    const quote = p.custom_quote || p.quote || '';
    const historyText = p.history || '';
    const reflectionText = p.reflection || '';
    const landmarks = p.landmarks || [];
    const specialties = p.specialties || [];
    const plan = p.five_day_plan || [];
    const library = p.custom_library || p.library || 'İl Halk Kütüphanesi';

    els.citySheet.innerHTML = `
      <div class="sheet-hero">
        <img src="${escapeHtml(p.banner_rel || 'assets/banner.jpg')}" alt="${escapeHtml(p.name)}" data-lb-src="${escapeHtml(p.banner_rel || 'assets/banner.jpg')}" data-lb-cap="${escapeHtml(p.name)}" />
        <div class="sheet-hero-grad"></div>
        <button type="button" class="sheet-close" id="btn-sheet-close" aria-label="Kapat">&times;</button>
        <div class="sheet-hero-info">
          <div class="sheet-badge-row">
            <span class="sbadge">${String(p.plate).padStart(2, '0')} · ${escapeHtml(p.region)}</span>
            <span class="sbadge ${p.visited ? 'visited' : ''}">${p.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor'}</span>
          </div>
          <h2>${escapeHtml(p.name)}</h2>
        </div>
      </div>

      <div class="sheet-scroll">
        ${quote ? `<blockquote class="sheet-quote">"${escapeHtml(quote)}"</blockquote>` : ''}

        ${
          photos.length > 1
            ? `
          <div class="sheet-section">
            <h3>Görsel Arşivi (${photos.length} Özgün Fotoğraf)</h3>
            <div class="sheet-photos-grid">
              ${photos
                .map(
                  (ph) => `
                <div class="sheet-photo-card" data-lb-src="${escapeHtml(ph.src)}" data-lb-cap="${escapeHtml(ph.title)}">
                  <img src="${escapeHtml(ph.src)}" alt="${escapeHtml(ph.title)}" loading="lazy" decoding="async" />
                  <div class="sheet-photo-cap">${escapeHtml(ph.title)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        ${
          historyText
            ? `<div class="sheet-section"><h3>Tarihsel Arka Plan</h3><p>${escapeHtml(historyText)}</p></div>`
            : ''
        }

        ${
          landmarks.length
            ? `
          <div class="sheet-section">
            <h3>Öne Çıkan Duraklar</h3>
            <div class="sheet-chips">${landmarks.map((l) => `<span class="schip">${escapeHtml(l)}</span>`).join('')}</div>
          </div>
        `
            : ''
        }

        ${
          specialties.length
            ? `
          <div class="sheet-section">
            <h3>Yöresel Lezzetler</h3>
            <div class="sheet-chips">${specialties.map((s) => `<span class="schip">${escapeHtml(s)}</span>`).join('')}</div>
          </div>
        `
            : ''
        }

        <div class="sheet-section">
          <h3>Kütüphane Ofisi</h3>
          <p>${escapeHtml(library)}</p>
        </div>

        ${
          plan.length
            ? `
          <div class="sheet-section">
            <h3>5 Günlük Keşif Planı</h3>
            <ul class="sheet-list">${plan.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
          </div>
        `
            : ''
        }

        ${
          reflectionText
            ? `<div class="sheet-section"><h3>Seyyahın Not Defterinden</h3><p>${escapeHtml(reflectionText)}</p></div>`
            : ''
        }

        <div class="sheet-section">
          <h3>En Yakın Komşu İller</h3>
          <div class="sheet-chips">
            ${neighbors
              .map(
                (n) =>
                  `<button type="button" class="schip link" data-jump-city="${escapeHtml(n.key)}">${String(n.plate).padStart(2, '0')} ${escapeHtml(n.name)} (~${n.km} km)</button>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    els.citySheet.classList.add('open');

    els.citySheet.querySelector('#btn-sheet-close').addEventListener('click', closeCitySheet);
    els.citySheet.querySelectorAll('[data-jump-city]').forEach((btn) => {
      btn.addEventListener('click', () => selectCity(btn.getAttribute('data-jump-city'), true));
    });
    els.citySheet.querySelectorAll('[data-lb-src]').forEach((el) => {
      el.addEventListener('click', () =>
        openLightbox(el.getAttribute('data-lb-src'), el.getAttribute('data-lb-cap'))
      );
    });
  }

  // ── Lightbox ─────────────────────────────────────────────────────────────
  function openLightbox(src, caption) {
    els.lbImg.src = src;
    els.lbCaption.textContent = caption || '';
    els.lbBackdrop.classList.add('open');
  }

  function closeLightbox() {
    els.lbBackdrop.classList.remove('open');
  }

  // ── Clean Modals (SVG 81-Province Map, 248 Gallery, 2-Opt Route & GPX) ──
  function openModal(title, html) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = html;
    els.modalBackdrop.classList.add('open');
  }

  function closeModal() {
    els.modalBackdrop.classList.remove('open');
  }

  async function openSvgMapModal() {
    openModal('81 İl Türkiye SVG Sınır Haritası', '<p style="color:var(--text-4);font-size:13px;">Harita yükleniyor…</p>');
    try {
      if (!state.cachedSvg) {
        const res = await fetch('assets/svg-turkiye-haritasi.svg');
        state.cachedSvg = await res.text();
      }
      els.modalBody.innerHTML = `
        <div class="svg-map-wrap" id="svg-modal-stage">
          ${state.cachedSvg}
          <div class="svg-tip" id="svg-modal-tip" hidden></div>
        </div>
        <p style="margin-top:10px;font-size:12px;color:var(--text-4);">
          Yeşil iller ziyaret edilen 39 menzili gösterir. Detay sayfasını açmak için haritada herhangi bir ile tıklayın.
        </p>
      `;

      const stage = els.modalBody.querySelector('#svg-modal-stage');
      const svg = stage.querySelector('svg');
      const tip = stage.querySelector('#svg-modal-tip');
      const byPlate = new Map(state.list.map((p) => [Number(p.plate), p]));

      svg.querySelectorAll('g[data-plakakodu]').forEach((g) => {
        const prov = byPlate.get(Number(g.getAttribute('data-plakakodu')));
        if (prov && prov.visited) g.classList.add('visited');
      });

      svg.addEventListener('mouseover', (e) => {
        const g = e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
        if (!g) return;
        const prov = byPlate.get(Number(g.getAttribute('data-plakakodu')));
        if (!prov) return;
        tip.hidden = false;
        tip.textContent = `${String(prov.plate).padStart(2, '0')} ${prov.name} — ${prov.visited ? 'Gezildi' : 'Bekliyor'}`;
      });
      svg.addEventListener('mousemove', (e) => {
        if (tip.hidden) return;
        const r = stage.getBoundingClientRect();
        tip.style.left = `${Math.min(r.width - 180, Math.max(10, e.clientX - r.left + 12))}px`;
        tip.style.top = `${Math.max(10, e.clientY - r.top - 36)}px`;
      });
      svg.addEventListener('mouseout', () => { tip.hidden = true; });
      svg.addEventListener('click', (e) => {
        const g = e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
        if (!g) return;
        const prov = byPlate.get(Number(g.getAttribute('data-plakakodu')));
        if (prov) {
          closeModal();
          selectCity(prov.key, true);
        }
      });
    } catch (err) {
      els.modalBody.innerHTML = '<p style="color:var(--text-4);">SVG harita yüklenemedi.</p>';
    }
  }

  function openGalleryModal() {
    const items = [];
    state.monuments.forEach((m) => {
      items.push({ src: m.src, title: m.title, sub: m.category, type: 'monument' });
    });
    state.list.forEach((p) => {
      if (p.banner_rel) items.push({ src: p.banner_rel, title: p.name, sub: `${p.region} · Kapak`, type: 'province' });
      if (p.gallery_rel) items.push({ src: p.gallery_rel, title: p.name, sub: `${p.region} · Vitrin`, type: 'province' });
    });

    let filter = 'monument';
    let q = '';

    function drawGal() {
      const nq = normTr(q);
      const shown = items.filter((it) => {
        if (filter !== 'all' && it.type !== filter) return false;
        if (nq && !normTr(`${it.title} ${it.sub}`).includes(nq)) return false;
        return true;
      });

      els.modalBody.innerHTML = `
        <div class="gal-toolbar">
          <button type="button" class="ctrl-btn ${filter === 'monument' ? 'active' : ''}" data-gfilt="monument">86 Özgün Anıt</button>
          <button type="button" class="ctrl-btn ${filter === 'province' ? 'active' : ''}" data-gfilt="province">162 İl Fotoğrafı</button>
          <button type="button" class="ctrl-btn ${filter === 'all' ? 'active' : ''}" data-gfilt="all">Tümü (${items.length})</button>
          <input type="search" id="gal-search" class="lfilter-search" style="max-width:240px;" placeholder="Anıt veya il ara…" value="${escapeHtml(q)}" />
        </div>
        <div class="gal-grid">
          ${shown
            .map(
              (it) => `
            <div class="gal-item" data-lb-src="${escapeHtml(it.src)}" data-lb-cap="${escapeHtml(`${it.title} — ${it.sub}`)}">
              <img src="${escapeHtml(it.src)}" alt="${escapeHtml(it.title)}" loading="lazy" decoding="async" />
              <div class="gal-item-cap">${escapeHtml(it.title)}<small>${escapeHtml(it.sub)}</small></div>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      els.modalBody.querySelectorAll('[data-gfilt]').forEach((b) => {
        b.addEventListener('click', () => {
          filter = b.getAttribute('data-gfilt');
          drawGal();
        });
      });
      const inp = els.modalBody.querySelector('#gal-search');
      inp.addEventListener('input', (e) => {
        q = e.target.value;
        drawGal();
      });
      els.modalBody.querySelectorAll('[data-lb-src]').forEach((el) => {
        el.addEventListener('click', () =>
          openLightbox(el.getAttribute('data-lb-src'), el.getAttribute('data-lb-cap'))
        );
      });
    }

    openModal('248 Kare Görsel & Anıt Arşivi', '');
    drawGal();
  }

  function openRouteModal() {
    let originKey = state.provinces['04_IcAnadolu/Ankara'] ? '04_IcAnadolu/Ankara' : state.list[0].key;
    let maxStops = 6;

    function drawRoute() {
      const origin = state.provinces[originKey];
      const unvisited = state.list.filter((p) => !p.visited && p.key !== originKey);
      let cur = { key: originKey, ...origin };
      const rem = unvisited.slice();
      const rawSeq = [cur];

      while (rem.length && rawSeq.length <= maxStops) {
        rem.sort((a, b) => haversineRoadKm(cur, a) - haversineRoadKm(cur, b));
        const next = rem.shift();
        rawSeq.push(next);
        cur = next;
      }

      const opt = twoOpt(rawSeq);
      let totalKm = 0;
      const rows = opt.map((s, idx) => {
        const seg = idx === 0 ? 0 : haversineRoadKm(opt[idx - 1], s);
        totalKm += seg;
        return { ...s, seg, cum: totalKm };
      });

      els.modalBody.innerHTML = `
        <div class="route-controls">
          <select id="rt-origin" class="lfilter-select">
            ${state.list
              .map(
                (p) =>
                  `<option value="${escapeHtml(p.key)}" ${p.key === originKey ? 'selected' : ''}>${String(p.plate).padStart(2, '0')} ${escapeHtml(p.name)}</option>`
              )
              .join('')}
          </select>
          <select id="rt-stops" class="lfilter-select">
            ${[4, 6, 8, 10]
              .map((n) => `<option value="${n}" ${n === maxStops ? 'selected' : ''}>${n} Yeni Durak</option>`)
              .join('')}
          </select>
          <button type="button" class="ctrl-btn active" id="rt-dl-gpx">GPX 1.1 İndir</button>
          <button type="button" class="ctrl-btn" id="rt-dl-geo">GeoJSON İndir (81 İl)</button>
          <span style="margin-left:auto;font-size:12px;color:var(--text-3);">
            Toplam: <strong style="color:var(--text-1);">${totalKm.toLocaleString('tr-TR')} km</strong> · ${(rows.length - 1) * 5} gün
          </span>
        </div>
        <div class="route-stops-list">
          ${rows
            .map(
              (r, idx) => `
            <div class="route-stop-row">
              <span><strong>${idx === 0 ? 'Başlangıç' : `${idx}. Durak`}</strong> · ${String(r.plate).padStart(2, '0')} ${escapeHtml(r.name)} (${escapeHtml(r.region)})</span>
              <span style="color:var(--accent);font-variant-numeric:tabular-nums;">${idx === 0 ? '0 km' : `+${r.seg} km`}</span>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      els.modalBody.querySelector('#rt-origin').addEventListener('change', (e) => {
        originKey = e.target.value;
        drawRoute();
      });
      els.modalBody.querySelector('#rt-stops').addEventListener('change', (e) => {
        maxStops = Number(e.target.value);
        drawRoute();
      });
      els.modalBody.querySelector('#rt-dl-gpx').addEventListener('click', () => {
        const wpts = rows
          .map((s, i) => `  <wpt lat="${s.lat}" lon="${s.lng}"><name>${i + 1}. ${escapeHtml(s.name)}</name></wpt>`)
          .join('\n');
        const rtepts = rows
          .map((s) => `    <rtept lat="${s.lat}" lon="${s.lng}"><name>${escapeHtml(s.name)}</name></rtept>`)
          .join('\n');
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Dijital Seyyah" xmlns="http://www.topografix.com/GPX/1/1">\n${wpts}\n  <rte><name>Anadolu 2-Opt Rota</name>\n${rtepts}\n  </rte>\n</gpx>`;
        downloadText('dijital-seyyah-rota.gpx', xml, 'application/gpx+xml;charset=utf-8');
      });
      els.modalBody.querySelector('#rt-dl-geo').addEventListener('click', () => {
        const fc = {
          type: 'FeatureCollection',
          features: state.list.map((p) => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
            properties: { plate: p.plate, name: p.name, region: p.region, visited: Boolean(p.visited) }
          }))
        };
        downloadText('anadolu-81-il.geojson', JSON.stringify(fc, null, 2), 'application/geo+json;charset=utf-8');
      });
    }

    openModal('2-Opt Rota Planlayıcı & GPX / GeoJSON', '');
    drawRoute();
  }

  function bindEvents() {
    els.search.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderSidebarList();
    });

    els.region.addEventListener('change', (e) => {
      state.region = e.target.value;
      renderSidebarList();
    });

    document.querySelectorAll('[data-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.status = btn.getAttribute('data-status');
        document.querySelectorAll('[data-status]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderSidebarList();
      });
    });

    els.mobileToggle.addEventListener('click', () => {
      state.listOpen = !state.listOpen;
      els.lpanel.classList.toggle('closed', !state.listOpen);
    });

    els.styleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !els.stylePopover.hidden;
      els.stylePopover.hidden = open;
      els.styleBtn.classList.toggle('active', !open);
    });

    els.stylePopover.querySelectorAll('.style-menu-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyMapStyle(btn.getAttribute('data-style'));
        els.stylePopover.hidden = true;
        els.styleBtn.classList.remove('active');
      });
    });

    document.addEventListener('click', (e) => {
      if (!els.stylePopover.hidden && !els.styleBtn.contains(e.target) && !els.stylePopover.contains(e.target)) {
        els.stylePopover.hidden = true;
        els.styleBtn.classList.remove('active');
      }
    });

    els.routeToggleBtn.addEventListener('click', () => {
      state.showRoute = !state.showRoute;
      els.routeToggleBtn.classList.toggle('active', state.showRoute);
      renderRoutePolyline();
    });

    document.getElementById('btn-open-svg').addEventListener('click', openSvgMapModal);
    document.getElementById('btn-open-gallery').addEventListener('click', openGalleryModal);
    document.getElementById('btn-open-route').addEventListener('click', openRouteModal);
    document.getElementById('btn-zoom-in').addEventListener('click', () => map.zoomIn());
    document.getElementById('btn-zoom-out').addEventListener('click', () => map.zoomOut());

    document.getElementById('btn-modal-close').addEventListener('click', closeModal);
    els.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.modalBackdrop) closeModal();
    });

    document.getElementById('btn-lb-close').addEventListener('click', closeLightbox);
    els.lbBackdrop.addEventListener('click', (e) => {
      if (e.target === els.lbBackdrop) closeLightbox();
    });

    // Global image resilience fallback
    document.addEventListener('error', (e) => {
      if (e.target && e.target.tagName === 'IMG' && !e.target.dataset.fb) {
        e.target.dataset.fb = '1';
        e.target.src = 'assets/banner.jpg';
      }
    }, true);

    // Keyboard shortcuts (Esc dismisses topmost layer — exact thkleinert/travel-map UX)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (els.lbBackdrop.classList.contains('open')) { closeLightbox(); return; }
        if (els.modalBackdrop.classList.contains('open')) { closeModal(); return; }
        if (!els.stylePopover.hidden) { els.stylePopover.hidden = true; els.styleBtn.classList.remove('active'); return; }
        if (state.activeKey) { closeCitySheet(); return; }
      } else if (e.key === '/' && document.activeElement !== els.search) {
        e.preventDefault();
        els.search.focus();
      }
    });

    window.addEventListener('hashchange', handleHash);
  }

  function handleHash() {
    const h = window.location.hash || '';
    if (h.startsWith('#city/')) {
      const key = decodeURIComponent(h.slice('#city/'.length));
      if (state.provinces[key]) selectCity(key, false);
    } else if (h === '#svg') {
      openSvgMapModal();
    } else if (h === '#gallery') {
      openGalleryModal();
    } else if (h === '#route') {
      openRouteModal();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    cacheDom();
    loadData();
    initMap();
    renderSidebarList();
    bindEvents();
    handleHash();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
