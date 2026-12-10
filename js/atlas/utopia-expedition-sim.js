/* ==========================================================================
   Dijital Seyyah — Sefer Bütçe, Süre & Kütüphane Mesai Mühendisi (Utopia Sim)
   Mounts #utopia-sim-card at the bottom of #itinerary (Fasıl V).
   Calculates live expedition duration, library work hours (4h/day),
   intercity distance across sampled unvisited provinces, total budget (TL),
   and GSB Seyahatsever accommodation savings.
   ========================================================================== */
(function () {
  'use strict';

  var STYLE_ID = 'utopia-expedition-sim-css';
  var CARD_ID = 'utopia-sim-card';

  var TRANSPORT_MODES = {
    bus: {
      id: 'bus',
      label: 'Şehirlerarası Otobüs',
      ratePerKm: 2.6,
      avgSpeedKmh: 72,
      note: 'Terminal transferi ve bagaj dahil tahmini km tarifesi'
    },
    train: {
      id: 'train',
      label: 'YHT / Tren',
      ratePerKm: 2.1,
      avgSpeedKmh: 105,
      note: 'Demir yolu hattı ve bölgesel aktarma ortalaması'
    },
    car: {
      id: 'car',
      label: 'Özel Araç',
      ratePerKm: 5.4,
      avgSpeedKmh: 85,
      note: 'Yakıt, otoyol geçişi ve şehir içi park payı dahil'
    }
  };

  var ACCOMMODATION_MODES = {
    gsb: {
      id: 'gsb',
      label: 'GSB Seyahatsever (Ücretsiz KYK)',
      nightlyTl: 0,
      note: 'Gençlik ve Spor Bakanlığı Seyahatsever projesi kapsamında 0 TL konaklama'
    },
    teacher: {
      id: 'teacher',
      label: 'Öğretmenevi / Misafirhane',
      nightlyTl: 750,
      note: 'Kamu misafirhanesi ortalama gecelik konaklama tarifesi'
    },
    boutique: {
      id: 'boutique',
      label: 'Butik Otel',
      nightlyTl: 2100,
      note: 'Tarihî merkez konaklama tesisi ortalama gecelik bedeli'
    }
  };

  var DAY_OPTIONS = [
    { value: 3, label: '3 Gün · Kısa Keşif' },
    { value: 5, label: '5 Gün · GSB 5 Gün Kuralı' },
    { value: 7, label: '7 Gün · Derin İlim Mesaisi' }
  ];

  var REFERENCE_MARKET_NIGHT_TL = 1650;
  var DAILY_SUBSISTENCE_TL = 480;
  var CULTURE_PER_PROVINCE_TL = 250;
  var LIBRARY_HOURS_PER_DAY = 4;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(val) {
    return Math.round(Number(val) || 0).toLocaleString('tr-TR');
  }

  function fmtTl(val) {
    return fmtNum(val) + ' TL';
  }

  function calcRoadKm(api, a, b) {
    if (api && typeof api.roadKm === 'function') {
      return api.roadKm(a, b);
    }
    if (!a || !b || typeof a.lat !== 'number' || typeof b.lat !== 'number') {
      return 285;
    }
    var R = 6371;
    var rad = function (deg) { return (deg * Math.PI) / 180; };
    var dLat = rad(b.lat - a.lat);
    var dLng = rad(b.lng - a.lng);
    var s =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.35);
  }

  function buildSampleRoute(api, count) {
    var list = (api && api.state && Array.isArray(api.state.list)) ? api.state.list : [];
    if (!list.length) return [];

    var pending = list.filter(function (p) { return !p.visited; });
    var pool = pending.length >= count ? pending.slice() : list.slice();

    // Anchor on Ankara or first available province in pool for deterministic greedy chain
    var startIdx = pool.findIndex(function (p) { return p.plate === 6; });
    if (startIdx < 0) startIdx = 0;

    var chosen = [pool.splice(startIdx, 1)[0]];
    while (chosen.length < count && pool.length) {
      var prev = chosen[chosen.length - 1];
      var bestIdx = 0;
      var bestKm = Infinity;
      for (var i = 0; i < pool.length; i++) {
        var d = calcRoadKm(api, prev, pool[i]);
        if (d < bestKm) {
          bestKm = d;
          bestIdx = i;
        }
      }
      chosen.push(pool.splice(bestIdx, 1)[0]);
    }
    return chosen;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.uto-card {',
      '  margin-top: 28px;',
      '  background: var(--surface);',
      '  border: 1px solid var(--line);',
      '  border-top: 3px solid var(--gold);',
      '  border-radius: var(--radius, 8px);',
      '  padding: 24px;',
      '  color: var(--ink);',
      '  font-family: var(--sans);',
      '}',
      '.uto-sim-head {',
      '  display: flex;',
      '  align-items: flex-start;',
      '  justify-content: space-between;',
      '  gap: 16px;',
      '  flex-wrap: wrap;',
      '  padding-bottom: 16px;',
      '  border-bottom: 1px solid var(--line);',
      '  margin-bottom: 20px;',
      '}',
      '.uto-sim-eyebrow {',
      '  font-size: 0.72rem;',
      '  font-weight: 700;',
      '  letter-spacing: 0.14em;',
      '  text-transform: uppercase;',
      '  color: var(--gold);',
      '  margin-bottom: 4px;',
      '}',
      '.uto-sim-title {',
      '  font-family: var(--serif);',
      '  font-size: 1.42rem;',
      '  font-weight: 600;',
      '  line-height: 1.24;',
      '  color: var(--ink);',
      '}',
      '.uto-sim-sub {',
      '  margin-top: 4px;',
      '  font-size: 0.88rem;',
      '  color: var(--muted);',
      '  max-width: 64ch;',
      '}',
      '.uto-sim-badge {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  padding: 5px 11px;',
      '  border: 1px solid var(--line);',
      '  border-radius: 4px;',
      '  background: var(--paper-warm);',
      '  color: var(--ink-soft);',
      '  font-size: 0.74rem;',
      '  font-weight: 700;',
      '  letter-spacing: 0.06em;',
      '  text-transform: uppercase;',
      '  white-space: nowrap;',
      '}',
      '.uto-sim-controls {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));',
      '  gap: 16px;',
      '  margin-bottom: 22px;',
      '  padding: 16px;',
      '  background: var(--paper-warm);',
      '  border: 1px solid var(--line);',
      '  border-radius: var(--radius, 8px);',
      '}',
      '.uto-sim-field {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 8px;',
      '}',
      '.uto-sim-label {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  font-size: 0.78rem;',
      '  font-weight: 700;',
      '  letter-spacing: 0.05em;',
      '  text-transform: uppercase;',
      '  color: var(--ink-soft);',
      '}',
      '.uto-sim-label-val {',
      '  font-family: var(--serif);',
      '  font-size: 0.96rem;',
      '  font-weight: 700;',
      '  text-transform: none;',
      '  letter-spacing: 0;',
      '  color: var(--red);',
      '}',
      '.uto-sim-range {',
      '  width: 100%;',
      '  accent-color: var(--red);',
      '  cursor: pointer;',
      '  height: 6px;',
      '}',
      '.uto-sim-scale {',
      '  display: flex;',
      '  justify-content: space-between;',
      '  font-size: 0.72rem;',
      '  color: var(--muted);',
      '}',
      '.uto-sim-pills {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 6px;',
      '}',
      '.uto-sim-pill {',
      '  appearance: none;',
      '  border: 1px solid var(--line);',
      '  background: var(--surface);',
      '  color: var(--ink-soft);',
      '  font-family: var(--sans);',
      '  font-size: 0.78rem;',
      '  font-weight: 600;',
      '  padding: 6px 10px;',
      '  border-radius: 5px;',
      '  cursor: pointer;',
      '  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;',
      '}',
      '.uto-sim-pill:hover {',
      '  border-color: var(--line-strong);',
      '  color: var(--ink);',
      '}',
      '.uto-sim-pill.is-active {',
      '  background: var(--ink);',
      '  border-color: var(--ink);',
      '  color: var(--paper);',
      '}',
      '.uto-sim-select {',
      '  width: 100%;',
      '  padding: 8px 10px;',
      '  border: 1px solid var(--line);',
      '  border-radius: 5px;',
      '  background: var(--surface);',
      '  color: var(--ink);',
      '  font-family: var(--sans);',
      '  font-size: 0.84rem;',
      '  font-weight: 600;',
      '}',
      '.uto-sim-kpis {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));',
      '  gap: 12px;',
      '  margin-bottom: 20px;',
      '}',
      '.uto-sim-kpi {',
      '  padding: 14px 16px;',
      '  background: var(--paper);',
      '  border: 1px solid var(--line);',
      '  border-radius: var(--radius, 8px);',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 4px;',
      '}',
      '.uto-sim-kpi-accent {',
      '  border-color: var(--green);',
      '  background: var(--paper-warm);',
      '}',
      '.uto-sim-kpi-label {',
      '  font-size: 0.72rem;',
      '  font-weight: 700;',
      '  letter-spacing: 0.08em;',
      '  text-transform: uppercase;',
      '  color: var(--muted);',
      '}',
      '.uto-sim-kpi-val {',
      '  font-family: var(--serif);',
      '  font-size: 1.5rem;',
      '  font-weight: 700;',
      '  line-height: 1.15;',
      '  color: var(--ink);',
      '}',
      '.uto-sim-kpi-sub {',
      '  font-size: 0.76rem;',
      '  color: var(--ink-soft);',
      '}',
      '.uto-sim-savings {',
      '  margin-top: 2px;',
      '  font-size: 0.75rem;',
      '  font-weight: 700;',
      '  color: var(--green);',
      '}',
      '.uto-sim-table-wrap {',
      '  overflow-x: auto;',
      '  border: 1px solid var(--line);',
      '  border-radius: var(--radius, 8px);',
      '  margin-bottom: 16px;',
      '}',
      '.uto-sim-table {',
      '  width: 100%;',
      '  border-collapse: collapse;',
      '  font-size: 0.84rem;',
      '}',
      '.uto-sim-table th,',
      '.uto-sim-table td {',
      '  padding: 10px 14px;',
      '  text-align: left;',
      '  border-bottom: 1px solid var(--line);',
      '}',
      '.uto-sim-table th {',
      '  background: var(--paper-warm);',
      '  font-size: 0.72rem;',
      '  font-weight: 700;',
      '  letter-spacing: 0.08em;',
      '  text-transform: uppercase;',
      '  color: var(--muted);',
      '}',
      '.uto-sim-table td.num,',
      '.uto-sim-table th.num {',
      '  text-align: right;',
      '  font-variant-numeric: tabular-nums;',
      '  white-space: nowrap;',
      '}',
      '.uto-sim-table tr:last-child td {',
      '  border-bottom: none;',
      '}',
      '.uto-sim-table tr.is-total td {',
      '  background: var(--paper-warm);',
      '  font-weight: 700;',
      '  color: var(--ink);',
      '}',
      '.uto-sim-table tr.is-savings td {',
      '  color: var(--green);',
      '  font-weight: 700;',
      '}',
      '.uto-sim-route {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding-top: 12px;',
      '  border-top: 1px dashed var(--line);',
      '  font-size: 0.78rem;',
      '  color: var(--muted);',
      '}',
      '.uto-sim-route-title {',
      '  font-weight: 700;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.06em;',
      '  color: var(--ink-soft);',
      '  margin-right: 4px;',
      '}',
      '.uto-sim-stop {',
      '  appearance: none;',
      '  border: 1px solid var(--line);',
      '  background: var(--paper);',
      '  color: var(--ink-soft);',
      '  font-family: var(--sans);',
      '  font-size: 0.75rem;',
      '  font-weight: 600;',
      '  padding: 3px 8px;',
      '  border-radius: 4px;',
      '  cursor: pointer;',
      '}',
      '.uto-sim-stop:hover {',
      '  border-color: var(--gold);',
      '  color: var(--ink);',
      '}',
      '.uto-sim-arrow {',
      '  color: var(--muted);',
      '  font-size: 0.72rem;',
      '}',
      '@media (max-width: 640px) {',
      '  .uto-card { padding: 16px; }',
      '  .uto-sim-kpi-val { font-size: 1.28rem; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function computeSimulation(api, cfg) {
    var provinces = buildSampleRoute(api, cfg.provinceCount);
    var actualCount = provinces.length || cfg.provinceCount;
    var totalDays = cfg.provinceCount * cfg.daysPerProvince;
    var totalNights = Math.max(0, totalDays - 1);
    var libraryHours = totalDays * LIBRARY_HOURS_PER_DAY;

    var totalKm = 0;
    if (provinces.length >= 2) {
      for (var i = 0; i < provinces.length - 1; i++) {
        totalKm += calcRoadKm(api, provinces[i], provinces[i + 1]);
      }
    } else if (cfg.provinceCount > 1) {
      totalKm = (cfg.provinceCount - 1) * 285;
    }

    var transport = TRANSPORT_MODES[cfg.transport] || TRANSPORT_MODES.bus;
    var accom = ACCOMMODATION_MODES[cfg.accommodation] || ACCOMMODATION_MODES.gsb;

    var transportCost = Math.round(totalKm * transport.ratePerKm);
    var accomCost = Math.round(totalNights * accom.nightlyTl);
    var subsistenceCost = Math.round(totalDays * DAILY_SUBSISTENCE_TL);
    var cultureCost = Math.round(cfg.provinceCount * CULTURE_PER_PROVINCE_TL);
    var totalBudget = transportCost + accomCost + subsistenceCost + cultureCost;

    var marketAccomCost = Math.round(totalNights * REFERENCE_MARKET_NIGHT_TL);
    var gsbSavings = Math.max(0, marketAccomCost - accomCost);
    var gsbPotentialSavings = Math.max(0, accomCost);
    var transitHours = totalKm > 0 ? Math.round((totalKm / transport.avgSpeedKmh) * 10) / 10 : 0;

    return {
      provinces: provinces,
      actualCount: actualCount,
      totalDays: totalDays,
      totalNights: totalNights,
      libraryHours: libraryHours,
      totalKm: totalKm,
      transitHours: transitHours,
      transport: transport,
      accom: accom,
      transportCost: transportCost,
      accomCost: accomCost,
      subsistenceCost: subsistenceCost,
      cultureCost: cultureCost,
      totalBudget: totalBudget,
      marketAccomCost: marketAccomCost,
      gsbSavings: gsbSavings,
      gsbPotentialSavings: gsbPotentialSavings
    };
  }

  function init(api) {
    var itinerarySection = document.getElementById('itinerary');
    if (!itinerarySection) return;
    if (document.getElementById(CARD_ID)) return;

    injectStyles();

    var state = {
      provinceCount: 5,
      daysPerProvince: 5,
      transport: 'bus',
      accommodation: 'gsb'
    };

    var card = document.createElement('article');
    card.id = CARD_ID;
    card.className = 'uto-card uto-sim-card';
    card.setAttribute('aria-label', 'Sefer Bütçe, Süre ve Kütüphane Mesai Mühendisi');
    itinerarySection.appendChild(card);

    card.innerHTML = [
      '<div class="uto-sim-head">',
      '  <div>',
      '    <p class="uto-sim-eyebrow">FASIL V · SEFER MÜHENDİSLİĞİ</p>',
      '    <h3 class="uto-sim-title">Sefer Bütçe, Süre &amp; Kütüphane Mesai Mühendisi</h3>',
      '    <p class="uto-sim-sub">İl sayısı, menzil süresi, ulaşım ve konaklama tercihlerinize göre toplam sefer gününü, günlük 4 saatlik İl Halk Kütüphanesi üretim mesaisini ve GSB Seyahatsever tasarrufunu anlık hesaplayın.</p>',
      '  </div>',
      '  <span class="uto-sim-badge">4 Saat/Gün Kütüphane Standardı</span>',
      '</div>',

      '<div class="uto-sim-controls">',
      '  <div class="uto-sim-field">',
      '    <label class="uto-sim-label" for="uto-sim-provinces">',
      '      <span>Sefer İl Sayısı</span>',
      '      <span class="uto-sim-label-val" id="uto-sim-provinces-val">' + esc(state.provinceCount) + ' İl</span>',
      '    </label>',
      '    <input type="range" id="uto-sim-provinces" class="uto-sim-range" min="1" max="15" step="1" value="' + esc(state.provinceCount) + '">',
      '    <div class="uto-sim-scale"><span>1 İl</span><span>5 İl</span><span>10 İl</span><span>15 İl</span></div>',
      '  </div>',

      '  <div class="uto-sim-field">',
      '    <span class="uto-sim-label">İl Başı Kalış Süresi</span>',
      '    <div class="uto-sim-pills" role="group" aria-label="İl başı kalış süresi">',
      DAY_OPTIONS.map(function (opt) {
        var active = state.daysPerProvince === opt.value ? ' is-active' : '';
        return '<button type="button" class="uto-sim-pill' + active + '" data-uto-days="' + esc(opt.value) + '">' + esc(opt.label) + '</button>';
      }).join(''),
      '    </div>',
      '  </div>',

      '  <div class="uto-sim-field">',
      '    <label class="uto-sim-label" for="uto-sim-transport">Ulaşım Tercihi</label>',
      '    <select id="uto-sim-transport" class="uto-sim-select">',
      Object.keys(TRANSPORT_MODES).map(function (k) {
        var m = TRANSPORT_MODES[k];
        return '<option value="' + esc(m.id) + '"' + (state.transport === m.id ? ' selected' : '') + '>' + esc(m.label) + '</option>';
      }).join(''),
      '    </select>',
      '  </div>',

      '  <div class="uto-sim-field">',
      '    <label class="uto-sim-label" for="uto-sim-accom">Konaklama Modeli</label>',
      '    <select id="uto-sim-accom" class="uto-sim-select">',
      Object.keys(ACCOMMODATION_MODES).map(function (k) {
        var a = ACCOMMODATION_MODES[k];
        return '<option value="' + esc(a.id) + '"' + (state.accommodation === a.id ? ' selected' : '') + '>' + esc(a.label) + '</option>';
      }).join(''),
      '    </select>',
      '  </div>',
      '</div>',

      '<div id="uto-sim-output" aria-live="polite"></div>'
    ].join('\n');

    var provincesValEl = card.querySelector('#uto-sim-provinces-val');
    var outputEl = card.querySelector('#uto-sim-output');
    var slider = card.querySelector('#uto-sim-provinces');
    var dayBtns = card.querySelectorAll('[data-uto-days]');
    var transportSel = card.querySelector('#uto-sim-transport');
    var accomSel = card.querySelector('#uto-sim-accom');

    function updateResults() {
      var sim = computeSimulation(api, state);
      if (provincesValEl) {
        provincesValEl.textContent = state.provinceCount + ' İl';
      }
      dayBtns.forEach(function (btn) {
        var d = parseInt(btn.getAttribute('data-uto-days'), 10);
        btn.classList.toggle('is-active', d === state.daysPerProvince);
      });

      var savingsHeadline = state.accommodation === 'gsb'
        ? 'GSB Seyahatsever Tasarrufu: +' + fmtTl(sim.gsbSavings)
        : (state.accommodation === 'teacher'
          ? 'Piyasa Karşılığı Tasarruf: +' + fmtTl(sim.gsbSavings) + ' (GSB ile ek ' + fmtTl(sim.gsbPotentialSavings) + ')'
          : 'GSB Seyahatsever ile Potansiyel Tasarruf: ' + fmtTl(sim.gsbPotentialSavings));

      var savingsRowLabel = state.accommodation === 'gsb'
        ? 'GSB Seyahatsever Tasarrufu (1.650 TL/gece referansa kıyasla)'
        : 'GSB Seyahatsever Tercihinde Ek Konaklama Tasarrufu';
      var savingsRowAmount = state.accommodation === 'gsb'
        ? '+ ' + fmtTl(sim.gsbSavings)
        : '+ ' + fmtTl(sim.gsbPotentialSavings);

      var routeHtml = '';
      if (sim.provinces.length) {
        routeHtml =
          '<div class="uto-sim-route" aria-label="Örneklenmiş menzil zinciri">' +
            '<span class="uto-sim-route-title">Örnek Menzil Zinciri (' + sim.provinces.length + ' İl):</span>' +
            sim.provinces.map(function (p, idx) {
              var arrow = idx < sim.provinces.length - 1 ? '<span class="uto-sim-arrow" aria-hidden="true">-&gt;</span>' : '';
              return '<button type="button" class="uto-sim-stop" data-uto-key="' + esc(p.key) + '">' +
                esc(String(p.plate).padStart(2, '0') + ' ' + p.name) +
              '</button>' + arrow;
            }).join('') +
          '</div>';
      }

      outputEl.innerHTML = [
        '<div class="uto-sim-kpis">',
        '  <div class="uto-sim-kpi">',
        '    <span class="uto-sim-kpi-label">Toplam Gün</span>',
        '    <strong class="uto-sim-kpi-val">' + esc(fmtNum(sim.totalDays)) + ' Gün</strong>',
        '    <span class="uto-sim-kpi-sub">' + esc(state.provinceCount) + ' il x ' + esc(state.daysPerProvince) + ' gün (' + esc(fmtNum(sim.totalNights)) + ' gece)</span>',
        '  </div>',

        '  <div class="uto-sim-kpi">',
        '    <span class="uto-sim-kpi-label">Kütüphane Mesai Saati</span>',
        '    <strong class="uto-sim-kpi-val">' + esc(fmtNum(sim.libraryHours)) + ' Saat</strong>',
        '    <span class="uto-sim-kpi-sub">' + esc(fmtNum(sim.totalDays)) + ' gün x 4 saat (' + esc(fmtNum(sim.libraryHours * 2)) + ' Pomodoro)</span>',
        '  </div>',

        '  <div class="uto-sim-kpi">',
        '    <span class="uto-sim-kpi-label">Tahmini Mesafe</span>',
        '    <strong class="uto-sim-kpi-val">' + esc(fmtNum(sim.totalKm)) + ' km</strong>',
        '    <span class="uto-sim-kpi-sub">' + esc(sim.transport.label) + ' (~' + esc(sim.transitHours) + ' saat seyir)</span>',
        '  </div>',

        '  <div class="uto-sim-kpi uto-sim-kpi-accent">',
        '    <span class="uto-sim-kpi-label">Tahmini Toplam Bütçe</span>',
        '    <strong class="uto-sim-kpi-val">' + esc(fmtTl(sim.totalBudget)) + '</strong>',
        '    <span class="uto-sim-savings">' + esc(savingsHeadline) + '</span>',
        '  </div>',
        '</div>',

        '<div class="uto-sim-table-wrap">',
        '  <table class="uto-sim-table">',
        '    <thead>',
        '      <tr>',
        '        <th>Sefer Kalemi</th>',
        '        <th>Hesaplama Ölçütü</th>',
        '        <th class="num">Tahmini Tutar</th>',
        '      </tr>',
        '    </thead>',
        '    <tbody>',
        '      <tr>',
        '        <td>Konaklama (' + esc(sim.accom.label) + ')</td>',
        '        <td>' + esc(fmtNum(sim.totalNights)) + ' gece x ' + esc(fmtTl(sim.accom.nightlyTl)) + '</td>',
        '        <td class="num">' + esc(fmtTl(sim.accomCost)) + '</td>',
        '      </tr>',
        '      <tr>',
        '        <td>Şehirlerarası Ulaşım (' + esc(sim.transport.label) + ')</td>',
        '        <td>' + esc(fmtNum(sim.totalKm)) + ' km x ' + esc(sim.transport.ratePerKm.toLocaleString('tr-TR')) + ' TL/km</td>',
        '        <td class="num">' + esc(fmtTl(sim.transportCost)) + '</td>',
        '      </tr>',
        '      <tr>',
        '        <td>Günlük İaşe &amp; Şehir İçi Keşif</td>',
        '        <td>' + esc(fmtNum(sim.totalDays)) + ' gün x ' + esc(fmtTl(DAILY_SUBSISTENCE_TL)) + '/gün</td>',
        '        <td class="num">' + esc(fmtTl(sim.subsistenceCost)) + '</td>',
        '      </tr>',
        '      <tr>',
        '        <td>Kültür, Müze &amp; Saha Arşiv Payı</td>',
        '        <td>' + esc(fmtNum(state.provinceCount)) + ' il x ' + esc(fmtTl(CULTURE_PER_PROVINCE_TL)) + '/il</td>',
        '        <td class="num">' + esc(fmtTl(sim.cultureCost)) + '</td>',
        '      </tr>',
        '      <tr class="is-total">',
        '        <td>Toplam Sefer Maliyeti</td>',
        '        <td>Günlük ortalama ' + esc(fmtTl(Math.round(sim.totalBudget / Math.max(1, sim.totalDays)))) + '</td>',
        '        <td class="num">' + esc(fmtTl(sim.totalBudget)) + '</td>',
        '      </tr>',
        '      <tr class="is-savings">',
        '        <td>' + esc(savingsRowLabel) + '</td>',
        '        <td>Piyasa konaklama bedeli: ' + esc(fmtTl(sim.marketAccomCost)) + '</td>',
        '        <td class="num">' + esc(savingsRowAmount) + '</td>',
        '      </tr>',
        '    </tbody>',
        '  </table>',
        '</div>',
        routeHtml
      ].join('\n');

      outputEl.querySelectorAll('[data-uto-key]').forEach(function (stopBtn) {
        stopBtn.addEventListener('click', function () {
          var key = stopBtn.getAttribute('data-uto-key');
          if (key && api && typeof api.openDossier === 'function') {
            api.openDossier(key);
          }
        });
      });
    }

    if (slider) {
      slider.addEventListener('input', function () {
        state.provinceCount = Math.max(1, Math.min(15, parseInt(slider.value, 10) || 5));
        updateResults();
      });
    }

    dayBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var d = parseInt(btn.getAttribute('data-uto-days'), 10);
        if (d === 3 || d === 5 || d === 7) {
          state.daysPerProvince = d;
          updateResults();
        }
      });
    });

    if (transportSel) {
      transportSel.addEventListener('change', function () {
        if (TRANSPORT_MODES[transportSel.value]) {
          state.transport = transportSel.value;
          updateResults();
        }
      });
    }

    if (accomSel) {
      accomSel.addEventListener('change', function () {
        if (ACCOMMODATION_MODES[accomSel.value]) {
          state.accommodation = accomSel.value;
          updateResults();
        }
      });
    }

    updateResults();
    window.addEventListener('anadolu:state-updated', updateResults);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaExpeditionSim = {
    init: init
  };
})();
