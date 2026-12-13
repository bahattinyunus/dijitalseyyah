/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi (Archival Editorial Travel Atlas)
   Clean vanilla JS engine combining:
     - YiweiCreates/journey-atlas (archival atlas, metric ribbon, ledger)
     - codewithsadee/tourly (editorial region cards, monument photography gallery)
     - dnomak/svg-turkiye-haritasi (real 81-province SVG polygon map)
     - thkleinert/travel-map (keyless Esri ArcGIS Leaflet interactive map)
   ========================================================================== */
(function () {
  'use strict';

  const REGION_META = [
    { code: '01_Marmara', name: 'Marmara Bölgesi', img: 'assets/regions/01_Marmara.jpg', desc: 'İmparatorluk başkentleri, boğazlar ve kadim ticaret yolları.' },
    { code: '02_Ege', name: 'Ege Bölgesi', img: 'assets/regions/02_Ege.jpg', desc: 'Antik kentler, zeytinlikler ve berrak kıyılar.' },
    { code: '03_Akdeniz', name: 'Akdeniz Bölgesi', img: 'assets/regions/03_Akdeniz.jpg', desc: 'Toroslar, Likya mirası ve güneşli liman şehirleri.' },
    { code: '04_IcAnadolu', name: 'İç Anadolu Bölgesi', img: 'assets/regions/04_IcAnadolu.jpg', desc: 'Selçuklu başkentleri, kervansaraylar ve bozkırın irfanı.' },
    { code: '05_Karadeniz', name: 'Karadeniz Bölgesi', img: 'assets/regions/05_Karadeniz.jpg', desc: 'Sisli yaylalar, manastırlar ve hırçın kıyı şeridi.' },
    { code: '06_DoguAnadolu', name: 'Doğu Anadolu Bölgesi', img: 'assets/regions/06_DoguAnadolu.jpg', desc: 'Yüksek platolar, Urartu kaleleri ve volkanik göller.' },
    { code: '07_GuneydoguAnadolu', name: 'Güneydoğu Anadolu', img: 'assets/regions/07_GuneydoguAnadolu.jpg', desc: 'Yukarı Mezopotamya, taş konaklar ve insanlık tarihinin şafağı.' }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mdInline(str) {
    return esc(str).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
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

  function roadKm(a, b) {
    const R = 6371.0;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const s =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.35);
  }

  function twoOpt(stops) {
    if (stops.length <= 3) return stops;
    const total = (seq) => {
      let sum = 0;
      for (let i = 0; i < seq.length - 1; i++) sum += roadKm(seq[i], seq[i + 1]);
      return sum;
    };
    let best = stops.slice();
    let bestD = total(best);
    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 1; i < best.length - 1; i++) {
        for (let j = i + 1; j < best.length; j++) {
          const cand = best.slice(0, i).concat(best.slice(i, j + 1).reverse(), best.slice(j + 1));
          const d = total(cand);
          if (d + 1 < bestD) { best = cand; bestD = d; improved = true; }
        }
      }
    }
    return best;
  }

  function downloadFile(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  const state = {
    provinces: {},
    list: [],
    stats: {},
    monuments: [],
    monByKey: {},
    query: '',
    region: 'all',
    status: 'all',
    sortBy: 'plate', // 'plate' | 'name' | 'landmarks' | 'visited'
    viewMode: 'cards', // 'cards' | 'ledger'
    monCat: 'all',
    mapLens: 'status', // 'status' | 'regions' | 'monuments'
    mapZoom: 1,
    selectedPlate: null,
    routeOrigin: '04_IcAnadolu/Ankara',
    routeStops: 6,
    leafletMap: null
  };

  const REGION_LENS_COLORS = {
    '01_Marmara': '#4f7a96',
    '02_Ege': '#4b8673',
    '03_Akdeniz': '#c78a3b',
    '04_IcAnadolu': '#b86b43',
    '05_Karadeniz': '#3b6e52',
    '06_DoguAnadolu': '#7b638a',
    '07_GuneydoguAnadolu': '#b84232'
  };

  function updateMetricRibbon() {
    const visitedList = state.list.filter((p) => p.visited);
    const total = state.list.length || 81;
    const visited = visitedList.length;
    const pct = total ? Math.round((visited / total) * 1000) / 10 : 0;
    const regionsVisited = new Set(visitedList.map((p) => p.region_code)).size;
    const baseVisited = state.stats.visited_cities || 39;
    const baseKm = state.stats.estimated_km || 10898;
    const estKm = visited === baseVisited ? baseKm : Math.round((baseKm / Math.max(1, baseVisited)) * visited);
    const days = visited * 5;

    const elVis = document.getElementById('m-visited');
    const elPct = document.getElementById('m-pct');
    const elKm = document.getElementById('m-km');
    const elDays = document.getElementById('m-days');
    const elPhotos = document.getElementById('m-photos');
    if (elVis) elVis.textContent = `${visited} / ${total}`;
    if (elPct) {
      elPct.textContent = `%${pct.toFixed(1)}`;
      const em = elPct.nextElementSibling;
      if (em && em.tagName === 'EM') em.textContent = `7 Bölgeden ${regionsVisited}'i`;
    }
    if (elKm) elKm.textContent = `${Number(estKm).toLocaleString('tr-TR')}`;
    if (elDays) elDays.textContent = `${days} gün`;
    if (elPhotos) elPhotos.textContent = `${(state.stats.total_photos || 162) + state.monuments.length}`;
  }

  function initData() {
    const raw = (typeof TRAVEL_DATA !== 'undefined' ? TRAVEL_DATA : window.TRAVEL_DATA) || {};
    if (typeof window !== 'undefined' && !window.TRAVEL_DATA && raw.provinces) {
      window.TRAVEL_DATA = raw;
    }
    state.provinces = raw.provinces || {};
    state.stats = raw.stats || {};
    state.list = Object.entries(state.provinces)
      .map(([key, p]) => ({ key, ...p, defaultVisited: Boolean(p.visited) }))
      .sort((a, b) => (a.plate || 0) - (b.plate || 0));

    state.monuments = Array.isArray(window.SEYYAH_MONUMENTS_CATALOG)
      ? window.SEYYAH_MONUMENTS_CATALOG
      : [];
    state.monByKey = {};
    state.monuments.forEach((m) => {
      (m.provinces || []).forEach((pk) => {
        if (!state.monByKey[pk]) state.monByKey[pk] = [];
        state.monByKey[pk].push(m);
      });
    });

    if (!state.provinces[state.routeOrigin] && state.list.length) {
      state.routeOrigin = state.list[0].key;
    }

    updateMetricRibbon();
  }

  function applySvgLens() {
    const pane = document.getElementById('svg-pane');
    const svg = pane && pane.querySelector('svg');
    if (!svg) return;
    const byPlate = new Map(state.list.map((p) => [Number(p.plate), p]));

    svg.querySelectorAll('g[data-plakakodu]').forEach((g) => {
      const plate = Number(g.getAttribute('data-plakakodu'));
      const prov = byPlate.get(plate);
      if (!prov) return;
      g.classList.toggle('visited', Boolean(prov.visited));
      g.classList.toggle('selected', state.selectedPlate === plate);

      // Reset inline lens colors first
      const paths = g.querySelectorAll('path, polygon');
      if (state.mapLens === 'status') {
        paths.forEach((el) => { el.style.fill = ''; el.style.fillOpacity = ''; });
      } else if (state.mapLens === 'regions') {
        const col = REGION_LENS_COLORS[prov.region_code] || '#8b8477';
        paths.forEach((el) => {
          el.style.fill = state.selectedPlate === plate ? 'var(--red)' : col;
          el.style.fillOpacity = prov.visited ? '0.92' : '0.42';
        });
      } else if (state.mapLens === 'monuments') {
        const score = (state.monByKey[prov.key] || []).length * 2 + (prov.landmarks || []).length;
        const opacity = Math.min(0.95, 0.22 + score * 0.08);
        paths.forEach((el) => {
          el.style.fill = state.selectedPlate === plate ? 'var(--red)' : (score >= 7 ? '#8e3226' : score >= 5 ? '#b84232' : '#c89b3c');
          el.style.fillOpacity = String(opacity.toFixed(2));
        });
      }
    });
  }

  function applySvgZoom() {
    const svg = document.querySelector('#svg-pane svg');
    if (!svg) return;
    svg.style.transform = `scale(${state.mapZoom})`;
    svg.style.transformOrigin = 'center center';
    svg.style.transition = 'transform 0.22s ease';
    const lbl = document.getElementById('svg-zoom-lbl');
    if (lbl) lbl.textContent = `${Math.round(state.mapZoom * 100)}%`;
  }

  // ── 1. Real 81-Province SVG Map + Live Leaflet Map ──────────────────────
  async function initSvgMap() {
    const pane = document.getElementById('svg-pane');
    const tip = document.getElementById('svg-tip');
    try {
      const res = await fetch('assets/svg-turkiye-haritasi.svg');
      const svgText = await res.text();
      pane.insertAdjacentHTML('afterbegin', svgText);

      const svg = pane.querySelector('svg');
      const byPlate = new Map(state.list.map((p) => [Number(p.plate), p]));

      svg.querySelectorAll('g[data-plakakodu]').forEach((g) => {
        const prov = byPlate.get(Number(g.getAttribute('data-plakakodu')));
        if (prov) {
          g.setAttribute('tabindex', '0');
          g.setAttribute('role', 'button');
          g.setAttribute('aria-label', `${String(prov.plate).padStart(2, '0')} ${prov.name} — ${prov.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor'}`);
        }
      });
      applySvgLens();

      svg.addEventListener('mouseover', (e) => {
        const g = e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
        if (!g) return;
        const prov = byPlate.get(Number(g.getAttribute('data-plakakodu')));
        if (!prov) return;
        const mc = (state.monByKey[prov.key] || []).length;
        const lm = (prov.landmarks || []).length;
        tip.hidden = false;
        tip.innerHTML = `<strong>${String(prov.plate).padStart(2, '0')} · ${esc(prov.name)}</strong><small>${prov.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor'} · ${esc(prov.region)} · ${lm} durak${mc ? ` · ${mc} anıt` : ''}</small>`;
      });

      svg.addEventListener('mousemove', (e) => {
        if (tip.hidden) return;
        const rect = pane.getBoundingClientRect();
        tip.style.left = `${Math.min(rect.width - 210, Math.max(12, e.clientX - rect.left + 14))}px`;
        tip.style.top = `${Math.max(12, e.clientY - rect.top - 52)}px`;
      });

      svg.addEventListener('mouseout', () => { tip.hidden = true; });
      svg.addEventListener('click', (e) => {
        const g = e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
        if (!g) return;
        const plate = Number(g.getAttribute('data-plakakodu'));
        const prov = byPlate.get(plate);
        if (prov) {
          state.selectedPlate = plate;
          applySvgLens();
          api.openDossier(prov.key);
        }
      });
      svg.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const g = e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
        if (!g) return;
        e.preventDefault();
        const plate = Number(g.getAttribute('data-plakakodu'));
        const prov = byPlate.get(plate);
        if (prov) {
          state.selectedPlate = plate;
          applySvgLens();
          api.openDossier(prov.key);
        }
      });
    } catch (err) {
      pane.innerHTML = '<p style="padding:24px;color:var(--muted);">SVG harita yüklenemedi.</p>';
    }
  }

  function ensureLeafletMap() {
    if (state.leafletMap) {
      setTimeout(() => state.leafletMap.invalidateSize(), 60);
      return;
    }
    const map = L.map('leaflet-map', { center: [39.0, 35.2], zoom: 6, minZoom: 5, maxZoom: 16 });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri, HERE, OpenStreetMap',
      subdomains: 'abc',
      maxNativeZoom: 18
    }).addTo(map);

    const visitedSeq = state.list.filter((p) => p.visited).sort((a, b) => (a.lng - b.lng) || (a.lat - b.lat));
    if (visitedSeq.length > 1) {
      L.polyline(visitedSeq.map((p) => [p.lat, p.lng]), {
        color: '#b84232',
        weight: 2.2,
        opacity: 0.78,
        dashArray: '5, 6'
      }).addTo(map);
    }

    state.list.forEach((p) => {
      const m = L.circleMarker([p.lat, p.lng], {
        radius: p.visited ? 6.5 : 4.5,
        fillColor: p.visited ? '#3f6e5c' : '#8b8477',
        color: '#fbfaf4',
        weight: 1.5,
        fillOpacity: p.visited ? 0.95 : 0.65
      }).addTo(map);
      m.bindTooltip(`${String(p.plate).padStart(2, '0')} ${p.name}`, { direction: 'top' });
      m.on('click', () => api.openDossier(p.key));
    });

    state.leafletMap = map;
  }

  // ── 2. 7-Region Destination Cards (tourly showcase) ─────────────────────
  function renderRegions() {
    const grid = document.getElementById('regions-grid');
    if (!grid) return;
    grid.innerHTML = REGION_META.map((r) => {
      const regCities = state.list.filter((p) => p.region_code === r.code);
      const total = regCities.length;
      const visited = regCities.filter((p) => p.visited).length;
      const pending = Math.max(0, total - visited);
      const pct = total ? Math.round((visited / total) * 1000) / 10 : 0;
      const pctLabel = `%${pct.toFixed(1)}`;
      return `
        <button type="button" class="region-card" data-pick-region="${r.code}">
          <div class="region-card-media">
            <img src="${esc(r.img)}" alt="${esc(r.name)}" loading="lazy" decoding="async">
            <span class="region-pct-tag">${pctLabel} · ${visited}/${total} İl</span>
          </div>
          <div class="region-card-body">
            <div class="region-body-top">
              <h3>${esc(r.name)}</h3>
              <strong class="region-ratio-val ${visited === 0 ? 'zero' : ''}">${pctLabel}</strong>
            </div>
            <p>${esc(r.desc)}</p>
            <div class="reg-progress" aria-label="${esc(r.name)} keşif oranı ${pctLabel}">
              <span style="width:${pct}%"></span>
            </div>
            <div class="region-meta-row">
              <span><strong>${visited} / ${total}</strong> il gezildi</span>
              <span>${pending > 0 ? `${pending} bekliyor` : 'Tamamlandı'}</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-pick-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.region = btn.getAttribute('data-pick-region');
        document.getElementById('region-filter').value = state.region;
        renderCities();
        document.getElementById('provinces').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // ── 3. 81 Provinces Cards & Archival Ledger ─────────────────────────────
  function renderCities() {
    const q = normTr(state.query);
    const filtered = state.list.filter((p) => {
      if (state.region !== 'all' && p.region_code !== state.region) return false;
      if (state.status === 'visited' && !p.visited) return false;
      if (state.status === 'pending' && p.visited) return false;
      if (q) {
        const mons = (state.monByKey[p.key] || []).map((m) => m.title).join(' ');
        const blob = normTr(`${p.name} ${p.plate} ${p.region} ${(p.landmarks || []).join(' ')} ${(p.specialties || []).join(' ')} ${mons}`);
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    if (state.sortBy === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    } else if (state.sortBy === 'landmarks') {
      filtered.sort((a, b) => {
        const sa = (a.landmarks || []).length + (state.monByKey[a.key] || []).length;
        const sb = (b.landmarks || []).length + (state.monByKey[b.key] || []).length;
        return sb - sa || (a.plate - b.plate);
      });
    } else if (state.sortBy === 'visited') {
      filtered.sort((a, b) => (Number(Boolean(b.visited)) - Number(Boolean(a.visited))) || (a.plate - b.plate));
    } else {
      filtered.sort((a, b) => (a.plate || 0) - (b.plate || 0));
    }

    const countEl = document.getElementById('cities-count-badge');
    if (countEl) {
      const vCnt = filtered.filter((p) => p.visited).length;
      countEl.textContent = `${filtered.length} il gösteriliyor (${vCnt} gezildi)`;
    }

    const mount = document.getElementById('cities-mount');
    if (!filtered.length) {
      mount.innerHTML = '<p style="padding:28px;text-align:center;color:var(--muted);">Arama kriterlerine uygun il bulunamadı.</p>';
      return;
    }

    if (state.viewMode === 'ledger') {
      mount.innerHTML = `
        <div class="ledger-wrap">
          <table class="ledger-table">
            <thead>
              <tr>
                <th>Plaka</th>
                <th>İl</th>
                <th>Bölge</th>
                <th>Durum</th>
                <th>Öne Çıkan Miras</th>
                <th>Kütüphane Ofisi</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map(
                  (p) => `
                <tr data-open-city="${esc(p.key)}">
                  <td><strong>${String(p.plate).padStart(2, '0')}</strong></td>
                  <td><strong>${esc(p.name)}</strong></td>
                  <td>${esc(p.region)}</td>
                  <td><span class="pill-dot ${p.visited ? 'visited' : ''}"><i></i>${p.visited ? 'Gezildi' : 'Bekliyor'}</span></td>
                  <td>${esc((p.landmarks || []).slice(0, 2).join(', '))}</td>
                  <td>${esc(p.custom_library || p.library || 'İl Halk Kütüphanesi')}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      mount.innerHTML = `
        <div class="cities-grid">
          ${filtered
            .map((p) => {
              const mc = (state.monByKey[p.key] || []).length;
              const qtxt = (p.custom_quote || p.quote || '').slice(0, 96);
              return `
                <article class="city-card" data-open-city="${esc(p.key)}">
                  <div class="city-card-img">
                    <img src="${esc(p.banner_rel || 'assets/banner.jpg')}" alt="${esc(p.name)}" loading="lazy" decoding="async">
                    <span class="city-plate-tag">${String(p.plate).padStart(2, '0')}</span>
                    <span class="city-status-tag ${p.visited ? 'visited' : ''}">${p.visited ? 'Gezildi' : 'Bekliyor'}</span>
                  </div>
                  <div class="city-card-body">
                    <div class="city-card-region">${esc(p.region)}</div>
                    <h3>${esc(p.name)}</h3>
                    <p class="city-card-quote">${esc(qtxt)}${qtxt.length >= 96 ? '…' : ''}</p>
                    <div class="city-card-foot">
                      <span>${(p.landmarks || []).length} durak</span>
                      <span>${mc ? `${mc} anıt fotoğrafı` : 'İl dosyası ➔'}</span>
                    </div>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `;
    }

    mount.querySelectorAll('[data-open-city]').forEach((el) => {
      el.addEventListener('click', () => api.openDossier(el.getAttribute('data-open-city')));
    });
  }

  // ── 4. 86 Authentic Monuments Gallery (tourly gallery) ──────────────────
  function renderMonuments() {
    const shown = state.monuments.filter(
      (m) => state.monCat === 'all' || m.category === state.monCat
    );
    const grid = document.getElementById('monuments-grid');
    grid.innerHTML = shown
      .map(
        (m) => `
      <figure class="mon-card" data-lb-src="${esc(m.src)}" data-lb-cap="${esc(`${m.title} — ${m.category}`)}">
        <img src="${esc(m.src)}" alt="${esc(m.title)}" loading="lazy" decoding="async">
        <figcaption class="mon-overlay">
          <div class="mon-cat">${esc(m.category)}</div>
          <h4>${esc(m.title)}</h4>
        </figcaption>
      </figure>
    `
      )
      .join('');

    grid.querySelectorAll('[data-lb-src]').forEach((el) => {
      el.addEventListener('click', () =>
        api.openLightbox(el.getAttribute('data-lb-src'), el.getAttribute('data-lb-cap'))
      );
    });
  }

  // ── 5. 2-Opt Route Planner & GPX / GeoJSON Export ───────────────────────
  function renderRoutePlanner() {
    const sel = document.getElementById('route-origin');
    if (!sel.options.length) {
      sel.innerHTML = state.list
        .map(
          (p) =>
            `<option value="${esc(p.key)}" ${p.key === state.routeOrigin ? 'selected' : ''}>${String(p.plate).padStart(2, '0')} · ${esc(p.name)}</option>`
        )
        .join('');
    }

    const origin = state.provinces[state.routeOrigin] || state.list[0];
    const unvisited = state.list.filter((p) => !p.visited && p.key !== state.routeOrigin);
    let cur = { key: state.routeOrigin, ...origin };
    const rem = unvisited.slice();
    const rawSeq = [cur];

    while (rem.length && rawSeq.length <= state.routeStops) {
      rem.sort((a, b) => roadKm(cur, a) - roadKm(cur, b));
      const next = rem.shift();
      rawSeq.push(next);
      cur = next;
    }

    const opt = twoOpt(rawSeq);
    let totalKm = 0;
    const rows = opt.map((s, idx) => {
      const seg = idx === 0 ? 0 : roadKm(opt[idx - 1], s);
      totalKm += seg;
      return { ...s, seg };
    });

    document.getElementById('route-summary').innerHTML =
      `Toplam <strong>${totalKm.toLocaleString('tr-TR')} km</strong> · ${(rows.length - 1) * 5} gün (${rows.length - 1} yeni il)`;

    const grid = document.getElementById('route-grid');
    grid.innerHTML = rows
      .map(
        (r, idx) => `
      <div class="route-step" data-open-city="${esc(r.key)}">
        <small>${idx === 0 ? 'Başlangıç' : `${idx}. Durak · +${r.seg} km`}</small>
        <strong>${String(r.plate).padStart(2, '0')} · ${esc(r.name)}</strong>
        <span>${esc(r.region)}</span>
      </div>
    `
      )
      .join('');

    grid.querySelectorAll('[data-open-city]').forEach((el) => {
      el.addEventListener('click', () => api.openDossier(el.getAttribute('data-open-city')));
    });

    document.getElementById('btn-dl-gpx').onclick = () => {
      const wpts = rows
        .map((s, i) => `  <wpt lat="${s.lat}" lon="${s.lng}"><name>${i + 1}. ${esc(s.name)}</name></wpt>`)
        .join('\n');
      const rtepts = rows
        .map((s) => `    <rtept lat="${s.lat}" lon="${s.lng}"><name>${esc(s.name)}</name></rtept>`)
        .join('\n');
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Dijital Seyyah" xmlns="http://www.topografix.com/GPX/1/1">\n${wpts}\n  <rte><name>Anadolu 2-Opt Rota</name>\n${rtepts}\n  </rte>\n</gpx>`;
      downloadFile('anadolu-2opt-rota.gpx', xml, 'application/gpx+xml;charset=utf-8');
    };

    document.getElementById('btn-dl-geo').onclick = () => {
      const fc = {
        type: 'FeatureCollection',
        features: state.list.map((p) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
          properties: { plate: p.plate, name: p.name, region: p.region, visited: Boolean(p.visited) }
        }))
      };
      downloadFile('anadolu-81-il.geojson', JSON.stringify(fc, null, 2), 'application/geo+json;charset=utf-8');
    };
  }

  // ── Editorial City Dossier Modal ────────────────────────────────────────
  function openDossier(key) {
    const p = state.provinces[key];
    if (!p) return;

    const mons = state.monByKey[key] || [];
    const neighbors = state.list
      .filter((o) => o.key !== key)
      .map((o) => ({ ...o, km: roadKm(p, o) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 4);

    const photos = [];
    if (p.banner_rel) photos.push({ src: p.banner_rel, title: `${p.name} — Kapak` });
    if (p.gallery_rel) photos.push({ src: p.gallery_rel, title: `${p.name} — Şehir Vitrini` });
    mons.forEach((m) => photos.push({ src: m.src, title: `${m.title} (${m.category})` }));

    const backdrop = document.getElementById('dossier-backdrop');
    document.getElementById('dossier-modal').innerHTML = `
      <div class="dossier-hero">
        <img src="${esc(p.banner_rel || 'assets/banner.jpg')}" alt="${esc(p.name)}" data-lb-src="${esc(p.banner_rel || 'assets/banner.jpg')}" data-lb-cap="${esc(p.name)}">
        <div class="dossier-hero-scrim"></div>
        <button type="button" class="dossier-close" id="btn-dossier-close" aria-label="Kapat">&times;</button>
        <div class="dossier-hero-text">
          <span>${String(p.plate).padStart(2, '0')} · ${esc(p.region)} · ${p.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor'}</span>
          <h2>${esc(p.name)}</h2>
        </div>
      </div>
      <div class="dossier-body">
        ${p.custom_quote || p.quote ? `<blockquote class="dossier-quote">"${esc(p.custom_quote || p.quote)}"</blockquote>` : ''}

        <div class="dossier-sec">
          <h3>Görsel Arşivi (${photos.length} Fotoğraf)</h3>
          <div class="dossier-photos">
            ${photos
              .map(
                (ph) => `
              <div class="dossier-photo" data-lb-src="${esc(ph.src)}" data-lb-cap="${esc(ph.title)}">
                <img src="${esc(ph.src)}" alt="${esc(ph.title)}" loading="lazy" decoding="async">
                <span>${esc(ph.title)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        ${p.history ? `<div class="dossier-sec"><h3>Tarihsel Arka Plan</h3><p>${mdInline(p.history)}</p></div>` : ''}

        ${
          (p.spiritual_figures || []).length
            ? `<div class="dossier-sec"><h3>Manevi Mimarlar &amp; İrfan İzleri</h3><ul class="ax-dossier-list">${p.spiritual_figures.map((f) => `<li>${mdInline(f)}</li>`).join('')}</ul></div>`
            : ''
        }

        ${
          (p.five_day_plan || []).length
            ? `<div class="dossier-sec"><h3>5 Günlük Seyahatsever Keşif Planı</h3><ul class="ax-dossier-list">${p.five_day_plan.map((d) => `<li>${mdInline(d)}</li>`).join('')}</ul></div>`
            : ''
        }

        ${
          (p.landmarks || []).length
            ? `<div class="dossier-sec"><h3>Öne Çıkan Duraklar</h3><div class="chip-list">${p.landmarks.map((l) => `<span class="chip">${esc(l)}</span>`).join('')}</div></div>`
            : ''
        }

        ${
          (p.specialties || []).length
            ? `<div class="dossier-sec"><h3>Yöresel Lezzetler</h3><div class="chip-list">${p.specialties.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div></div>`
            : ''
        }

        <div class="dossier-sec">
          <h3>Kütüphane Ofisi</h3>
          <p>${esc(p.custom_library || p.library || 'İl Halk Kütüphanesi')}</p>
        </div>

        ${
          (p.literary_quotes || []).length
            ? `<div class="dossier-sec"><h3>Edebî İktibaslar</h3>${p.literary_quotes.map((q) => `<blockquote class="dossier-quote" style="margin-bottom:8px;font-size:0.98rem;">${mdInline(q)}</blockquote>`).join('')}</div>`
            : ''
        }

        ${p.reflection ? `<div class="dossier-sec"><h3>Seyyahın Not Defterinden</h3><p>${mdInline(p.reflection)}</p></div>` : ''}

        ${
          p.readme_rel
            ? `<div class="dossier-sec"><a class="btn" href="https://github.com/bahattinyunus/dijitalseyyah/blob/main/${esc(p.readme_rel)}" target="_blank" rel="noopener">📄 GitHub Kaynak Dosyasını Oku (${esc(p.readme_rel)}) ↗</a></div>`
            : ''
        }

        <div class="dossier-sec">
          <h3>En Yakın 4 Komşu İl</h3>
          <div class="chip-list">
            ${neighbors
              .map(
                (n) =>
                  `<button type="button" class="chip btn-chip" data-jump-city="${esc(n.key)}">${String(n.plate).padStart(2, '0')} ${esc(n.name)} (~${n.km} km)</button>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';

    document.getElementById('btn-dossier-close').addEventListener('click', () => api.closeDossier());
    backdrop.querySelectorAll('[data-jump-city]').forEach((b) => {
      b.addEventListener('click', () => api.openDossier(b.getAttribute('data-jump-city')));
    });
    backdrop.querySelectorAll('[data-lb-src]').forEach((el) => {
      el.addEventListener('click', () =>
        api.openLightbox(el.getAttribute('data-lb-src'), el.getAttribute('data-lb-cap'))
      );
    });
  }

  function closeDossier() {
    document.getElementById('dossier-backdrop').classList.remove('open');
    document.body.style.overflow = '';
  }

  function openLightbox(src, cap) {
    document.getElementById('lb-img').src = src;
    document.getElementById('lb-cap').textContent = cap || '';
    document.getElementById('lb-backdrop').classList.add('open');
  }

  function closeLightbox() {
    document.getElementById('lb-backdrop').classList.remove('open');
  }

  function bindUi() {
    // Map mode switch (81-Province SVG vs Live Leaflet)
    document.querySelectorAll('[data-map-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-map-tab');
        document.querySelectorAll('[data-map-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('svg-pane').hidden = mode !== 'svg';
        document.getElementById('leaflet-pane').hidden = mode !== 'leaflet';
        if (mode === 'leaflet') ensureLeafletMap();
      });
    });

    // Theme toggle (Archival Paper Light vs Dark Ink)
    const themeBtn = document.getElementById('btn-theme');
    const ICON_MOON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    const ICON_SUN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    themeBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
      themeBtn.innerHTML = isDark ? ICON_MOON : ICON_SUN;
      themeBtn.title = isDark ? 'Gece Mürekkebi Teması' : 'Arşiv Kâğıdı Teması';
    });

    // Random city
    document.getElementById('btn-random').addEventListener('click', () => {
      if (!state.list.length) return;
      const pick = state.list[Math.floor(Math.random() * state.list.length)];
      api.openDossier(pick.key);
    });

    // Province filters
    document.getElementById('search-input').addEventListener('input', (e) => {
      state.query = e.target.value;
      renderCities();
    });
    document.getElementById('region-filter').addEventListener('change', (e) => {
      state.region = e.target.value;
      renderCities();
    });
    const sortSel = document.getElementById('sort-filter');
    if (sortSel) {
      sortSel.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderCities();
      });
    }
    // SVG Map Lens & Zoom Controls
    document.querySelectorAll('[data-map-lens]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mapLens = btn.getAttribute('data-map-lens');
        document.querySelectorAll('[data-map-lens]').forEach((b) => b.classList.toggle('active', b === btn));
        applySvgLens();
      });
    });
    const btnZoomIn = document.getElementById('btn-svg-zin');
    const btnZoomOut = document.getElementById('btn-svg-zout');
    const btnZoomReset = document.getElementById('btn-svg-zreset');
    if (btnZoomIn) btnZoomIn.addEventListener('click', () => { state.mapZoom = Math.min(2.2, +(state.mapZoom + 0.2).toFixed(2)); applySvgZoom(); });
    if (btnZoomOut) btnZoomOut.addEventListener('click', () => { state.mapZoom = Math.max(0.8, +(state.mapZoom - 0.2).toFixed(2)); applySvgZoom(); });
    if (btnZoomReset) btnZoomReset.addEventListener('click', () => { state.mapZoom = 1; applySvgZoom(); });
    document.querySelectorAll('[data-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.status = btn.getAttribute('data-status');
        document.querySelectorAll('[data-status]').forEach((b) => b.classList.toggle('active', b === btn));
        renderCities();
      });
    });
    document.querySelectorAll('[data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.viewMode = btn.getAttribute('data-view-mode');
        document.querySelectorAll('[data-view-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        renderCities();
      });
    });

    // Monument category filter
    document.querySelectorAll('[data-mon-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.monCat = btn.getAttribute('data-mon-cat');
        document.querySelectorAll('[data-mon-cat]').forEach((b) => b.classList.toggle('active', b === btn));
        renderMonuments();
      });
    });

    // Route controls
    document.getElementById('route-origin').addEventListener('change', (e) => {
      state.routeOrigin = e.target.value;
      renderRoutePlanner();
    });
    document.getElementById('route-stops').addEventListener('change', (e) => {
      state.routeStops = Number(e.target.value);
      renderRoutePlanner();
    });

    // Modal & Lightbox dismissal
    document.getElementById('dossier-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'dossier-backdrop') api.closeDossier();
    });
    document.getElementById('btn-lb-close').addEventListener('click', () => api.closeLightbox());
    document.getElementById('lb-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'lb-backdrop') api.closeLightbox();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (document.getElementById('lb-backdrop').classList.contains('open')) { api.closeLightbox(); return; }
        if (document.getElementById('dossier-backdrop').classList.contains('open')) { api.closeDossier(); return; }
      } else if (e.key === '/') {
        const ae = document.activeElement;
        const tag = ae && ae.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) {
          return;
        }
        e.preventDefault();
        if (typeof api.goChapter === 'function' && (!api.getActiveChapter || api.getActiveChapter() !== 'provinces')) {
          api.goChapter('provinces', 'provinces');
        }
        setTimeout(() => {
          const inp = document.getElementById('search-input');
          if (inp) {
            inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
            inp.focus();
          }
        }, 80);
      }
    });

    document.addEventListener('error', (e) => {
      if (e.target && e.target.tagName === 'IMG' && !e.target.dataset.fb) {
        e.target.dataset.fb = '1';
        e.target.src = 'assets/banner.jpg';
      }
    }, true);
  }

  function recalculateAndRender() {
    updateMetricRibbon();
    applySvgLens();
    renderRegions();
    renderCities();
    renderRoutePlanner();
    window.dispatchEvent(new CustomEvent('anadolu:state-updated', { detail: { state } }));
  }

  const api = {
    state,
    openDossier: (key) => openDossier(key),
    closeDossier: () => closeDossier(),
    openLightbox: (src, cap) => openLightbox(src, cap),
    closeLightbox: () => closeLightbox(),
    renderCities: () => renderCities(),
    renderRegions: () => renderRegions(),
    renderMonuments: () => renderMonuments(),
    renderRoutePlanner: () => renderRoutePlanner(),
    applySvgLens: () => applySvgLens(),
    recalculateAndRender: () => recalculateAndRender(),
    roadKm: (a, b) => roadKm(a, b)
  };
  window.ANADOLU_ATLAS = api;

  document.addEventListener('DOMContentLoaded', () => {
    initData();
    initSvgMap();
    renderRegions();
    renderCities();
    renderMonuments();
    renderRoutePlanner();
    bindUi();

    // Initialize all registered archival extension modules cleanly
    const exts = window.ANADOLU_ATLAS_EXT || {};
    Object.keys(exts).forEach((k) => {
      const mod = exts[k];
      if (mod && typeof mod.init === 'function') {
        try {
          mod.init(window.ANADOLU_ATLAS);
        } catch (err) {
          console.warn('ANADOLU_ATLAS_EXT init error:', k, err);
        }
      }
    });

    const LEGACY_HASH_MAP = {
      '#unesco': '#monuments',
      '#caravanserai': '#monuments',
      '#architecture': '#monuments',
      '#natureWonders': '#monuments',
      '#gastronomy': '#culture',
      '#libraries': '#culture',
      '#irfanAtlas': '#manifesto',
      '#mesopotamia': '#regions',
      '#analytics': '#analytics'
    };

    function resolveLegacyHash() {
      const targetId = LEGACY_HASH_MAP[window.location.hash];
      if (targetId) {
        const el = document.querySelector(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    }
    window.addEventListener('hashchange', resolveLegacyHash);
    setTimeout(resolveLegacyHash, 250);

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
