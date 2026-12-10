/* ==========================================================================
   Dijital Seyyah — Canlı Anadolu Telemetri Şeridi (Utopia Live Telemetry)
   Single-row institutional live telemetry ribbon mounted below .metric-ribbon
   in #atlas (Fasıl I):
     1. Anadolu Saati (Europe/Istanbul live HH:MM:SS)
     2. Vakit & Işık (Solar phase: Fecr/Sabah/Kuşluk/Öğle/İkindi/Akşam/Gece)
     3. Günün Menzili (Deterministic daily province -> api.openDossier(key))
     4. Canlı Hava Durumu (Keyless Open-Meteo temp & wind + offline fallback)
   ========================================================================== */
(function () {
  'use strict';

  var STYLE_ID = 'uto-telemetry-styles';
  var BAR_ID = 'uto-telemetry-bar';
  var WX_TTL_MS = 15 * 60 * 1000;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.uto-tele-bar {',
      '  position: relative;',
      '  margin: -10px 0 24px;',
      '  border: 1px solid var(--line);',
      '  border-top: 1px solid var(--line-strong);',
      '  border-left: 3px solid var(--gold);',
      '  background: color-mix(in srgb, var(--surface) 84%, var(--paper-warm));',
      '  box-shadow: 0 6px 20px rgba(20, 20, 20, 0.04);',
      '}',
      ':root[data-theme="dark"] .uto-tele-bar {',
      '  background: color-mix(in srgb, var(--surface) 88%, var(--paper));',
      '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.34);',
      '}',
      '.uto-tele-grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(4, minmax(0, 1fr));',
      '}',
      '.uto-tele-cell {',
      '  padding: 12px 16px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  justify-content: center;',
      '  gap: 3px;',
      '  min-width: 0;',
      '  text-align: left;',
      '  background: transparent;',
      '  border: 0;',
      '  font: inherit;',
      '  color: inherit;',
      '  transition: background 0.18s ease, border-color 0.18s ease;',
      '}',
      '.uto-tele-cell + .uto-tele-cell {',
      '  border-left: 1px solid var(--line);',
      '}',
      '.uto-tele-btn {',
      '  cursor: pointer;',
      '  position: relative;',
      '}',
      '.uto-tele-btn:hover,',
      '.uto-tele-btn:focus-visible {',
      '  background: var(--paper-warm);',
      '  outline: none;',
      '}',
      '.uto-tele-btn:focus-visible {',
      '  box-shadow: inset 0 0 0 2px var(--gold);',
      '}',
      '.uto-tele-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '}',
      '.uto-tele-label {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  font-family: var(--sans);',
      '  font-size: 0.68rem;',
      '  font-weight: 700;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.09em;',
      '  color: var(--muted);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.uto-tele-dot {',
      '  width: 6px;',
      '  height: 6px;',
      '  border-radius: 50%;',
      '  background: var(--green);',
      '  flex: 0 0 auto;',
      '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--green) 20%, transparent);',
      '}',
      '.uto-tele-dot.is-gold {',
      '  background: var(--gold);',
      '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 20%, transparent);',
      '}',
      '.uto-tele-dot.is-red {',
      '  background: var(--red);',
      '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--red) 18%, transparent);',
      '}',
      '.uto-tele-tag {',
      '  font-family: var(--sans);',
      '  font-size: 0.62rem;',
      '  font-weight: 600;',
      '  letter-spacing: 0.06em;',
      '  text-transform: uppercase;',
      '  color: var(--gold);',
      '  flex: 0 0 auto;',
      '}',
      '.uto-tele-val {',
      '  font-family: var(--serif);',
      '  font-size: 1.24rem;',
      '  font-weight: 700;',
      '  line-height: 1.2;',
      '  color: var(--ink);',
      '  font-variant-numeric: tabular-nums;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.uto-tele-btn:hover .uto-tele-val {',
      '  color: var(--red);',
      '}',
      '.uto-tele-sub {',
      '  font-family: var(--sans);',
      '  font-style: normal;',
      '  font-size: 0.72rem;',
      '  color: var(--muted);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '@media (max-width: 960px) {',
      '  .uto-tele-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }',
      '  .uto-tele-cell:nth-child(odd) { border-left: 0; }',
      '  .uto-tele-cell:nth-child(n+3) { border-top: 1px solid var(--line); }',
      '}',
      '@media (max-width: 520px) {',
      '  .uto-tele-grid { grid-template-columns: 1fr; }',
      '  .uto-tele-cell + .uto-tele-cell { border-left: 0; border-top: 1px solid var(--line); }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function getIstanbulParts(now) {
    var d = now instanceof Date ? now : new Date();
    try {
      var dtf = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Istanbul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
      });
      var parts = dtf.formatToParts(d);
      var map = {};
      for (var i = 0; i < parts.length; i++) {
        map[parts[i].type] = parts[i].value;
      }
      var dateFmt = new Intl.DateTimeFormat('tr-TR', {
        timeZone: 'Europe/Istanbul',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        weekday: 'short'
      }).format(d);

      return {
        year: parseInt(map.year, 10),
        month: parseInt(map.month, 10),
        day: parseInt(map.day, 10),
        hour: parseInt(map.hour, 10),
        minute: parseInt(map.minute, 10),
        second: parseInt(map.second, 10),
        dateKey: map.year + '-' + map.month + '-' + map.day,
        timeStr: map.hour + ':' + map.minute + ':' + map.second,
        dateLabel: dateFmt
      };
    } catch (_err) {
      // Fallback: Turkey observes permanent UTC+3
      var tr = new Date(d.getTime() + 3 * 3600 * 1000);
      var pad = function (n) { return n < 10 ? '0' + n : String(n); };
      var y = tr.getUTCFullYear();
      var m = tr.getUTCMonth() + 1;
      var day = tr.getUTCDate();
      var hh = tr.getUTCHours();
      var mm = tr.getUTCMinutes();
      var ss = tr.getUTCSeconds();
      return {
        year: y,
        month: m,
        day: day,
        hour: hh,
        minute: mm,
        second: ss,
        dateKey: y + '-' + pad(m) + '-' + pad(day),
        timeStr: pad(hh) + ':' + pad(mm) + ':' + pad(ss),
        dateLabel: pad(day) + '.' + pad(m) + '.' + y + ' · TSİ'
      };
    }
  }

  function pickDailyProvince(list, dateKey) {
    if (!Array.isArray(list) || !list.length) return null;
    // FNV-1a 32-bit deterministic hash on Europe/Istanbul YYYY-MM-DD
    var h = 2166136261;
    var s = String(dateKey || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    var idx = (h >>> 0) % list.length;
    return list[idx] || list[0];
  }

  function computeSolarPhase(now, lat, lng) {
    var d = now instanceof Date ? now : new Date();
    var latDeg = Number.isFinite(Number(lat)) ? Number(lat) : 39.0;
    var lngDeg = Number.isFinite(Number(lng)) ? Number(lng) : 35.2;

    var startOfYear = Date.UTC(d.getUTCFullYear(), 0, 0);
    var dayOfYear = Math.floor((d.getTime() - startOfYear) / 86400000);
    var utcMinutes = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;

    var gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (utcMinutes / 60 - 12) / 24);
    var eqTime =
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(gamma) -
        0.032077 * Math.sin(gamma) -
        0.014615 * Math.cos(2 * gamma) -
        0.040849 * Math.sin(2 * gamma));

    var declRad =
      0.006918 -
      0.399912 * Math.cos(gamma) +
      0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) +
      0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) +
      0.00148 * Math.sin(3 * gamma);

    var trueSolarMin = (utcMinutes + eqTime + 4 * lngDeg + 1440) % 1440;
    var hourAngleDeg = trueSolarMin / 4 - 180;
    var hourAngleRad = (hourAngleDeg * Math.PI) / 180;
    var latRad = (latDeg * Math.PI) / 180;

    var sinAlt =
      Math.sin(latRad) * Math.sin(declRad) +
      Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad);
    sinAlt = Math.max(-1, Math.min(1, sinAlt));
    var altDeg = (Math.asin(sinAlt) * 180) / Math.PI;

    var declDeg = (declRad * 180) / Math.PI;
    var noonAlt = Math.max(15, 90 - Math.abs(latDeg - declDeg));
    var ratio = altDeg / noonAlt;
    var isMorning = hourAngleDeg < 0;

    var phase;
    var note;
    var tone = 'gold';

    if (altDeg < -12) {
      phase = 'Gece';
      note = 'Ufuk ' + Math.round(altDeg) + '° · Gece sükûneti';
      tone = 'red';
    } else if (isMorning) {
      if (altDeg < -0.833) {
        phase = 'Fecr';
        note = 'Tan ağarması · ' + Math.round(altDeg) + '°';
        tone = 'gold';
      } else if (ratio < 0.35) {
        phase = 'Sabah';
        note = 'Gündoğumu evresi · +' + Math.round(altDeg) + '°';
        tone = 'gold';
      } else if (ratio < 0.80) {
        phase = 'Kuşluk';
        note = 'Yükselen ışık · +' + Math.round(altDeg) + '°';
        tone = 'green';
      } else {
        phase = 'Öğle';
        note = 'İstiva vakti · +' + Math.round(altDeg) + '°';
        tone = 'green';
      }
    } else {
      if (altDeg >= 0 && ratio >= 0.80) {
        phase = 'Öğle';
        note = 'İstiva vakti · +' + Math.round(altDeg) + '°';
        tone = 'green';
      } else if (ratio >= 0.28) {
        phase = 'İkindi';
        note = 'Eğilen gölgeler · +' + Math.round(altDeg) + '°';
        tone = 'gold';
      } else if (altDeg >= -0.833) {
        phase = 'Akşam';
        note = 'Gurup vakti · +' + Math.round(altDeg) + '°';
        tone = 'red';
      } else {
        phase = 'Akşam';
        note = 'Alacakaranlık · ' + Math.round(altDeg) + '°';
        tone = 'red';
      }
    }

    return { phase: phase, note: note, tone: tone };
  }

  function wmoToTurkish(code) {
    var c = Number(code);
    if (c === 0) return 'Açık';
    if (c === 1) return 'Az Bulutlu';
    if (c === 2) return 'Parçalı Bulutlu';
    if (c === 3) return 'Kapalı';
    if (c === 45 || c === 48) return 'Sisli';
    if (c === 51 || c === 53 || c === 55 || c === 56 || c === 57) return 'Çiseleme';
    if (c === 61 || c === 63 || c === 65 || c === 66 || c === 67) return 'Yağmurlu';
    if (c === 71 || c === 73 || c === 75 || c === 77 || c === 85 || c === 86) return 'Karlı';
    if (c === 80 || c === 81 || c === 82) return 'Sağanak';
    if (c === 95 || c === 96 || c === 99) return 'Fırtına';
    return 'Gözlem';
  }

  function readCachedWeather(cacheKey) {
    try {
      var raw = window.sessionStorage.getItem(cacheKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || Date.now() - parsed.ts > WX_TTL_MS) return null;
      return parsed.payload || null;
    } catch (_err) {
      return null;
    }
  }

  function writeCachedWeather(cacheKey, payload) {
    try {
      window.sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), payload: payload }));
    } catch (_err) {
      // Ignore storage quota or private mode failures
    }
  }

  function init(api) {
    var atlas = document.getElementById('atlas');
    if (!atlas) return;
    var ribbon = atlas.querySelector('.metric-ribbon');
    if (!ribbon) return;
    if (document.getElementById(BAR_ID)) return;

    injectStyles();

    var state = (api && api.state) || {};
    var list = Array.isArray(state.list) ? state.list : [];
    var now = new Date();
    var ist = getIstanbulParts(now);
    var activeDateKey = ist.dateKey;
    var dailyProvince = pickDailyProvince(list, activeDateKey);

    var bar = document.createElement('section');
    bar.id = BAR_ID;
    bar.className = 'uto-tele-bar';
    bar.setAttribute('aria-label', 'Canlı Anadolu Telemetrisi');

    bar.innerHTML = [
      '<div class="uto-tele-grid">',
      '  <div class="uto-tele-cell" aria-live="off">',
      '    <div class="uto-tele-head">',
      '      <span class="uto-tele-label"><i class="uto-tele-dot" aria-hidden="true"></i>Anadolu Saati</span>',
      '      <span class="uto-tele-tag">TSİ · UTC+3</span>',
      '    </div>',
      '    <strong class="uto-tele-val" id="uto-tele-clock">' + esc(ist.timeStr) + '</strong>',
      '    <em class="uto-tele-sub" id="uto-tele-date">' + esc(ist.dateLabel) + '</em>',
      '  </div>',
      '  <div class="uto-tele-cell">',
      '    <div class="uto-tele-head">',
      '      <span class="uto-tele-label"><i class="uto-tele-dot is-gold" id="uto-tele-phase-dot" aria-hidden="true"></i>Vakit &amp; Işık</span>',
      '      <span class="uto-tele-tag">Güneş Evresi</span>',
      '    </div>',
      '    <strong class="uto-tele-val" id="uto-tele-phase">—</strong>',
      '    <em class="uto-tele-sub" id="uto-tele-solar">Hesaplanıyor</em>',
      '  </div>',
      '  <button type="button" class="uto-tele-cell uto-tele-btn" id="uto-tele-menzil-btn" aria-label="Günün menzili il dosyasını aç">',
      '    <div class="uto-tele-head">',
      '      <span class="uto-tele-label"><i class="uto-tele-dot is-red" aria-hidden="true"></i>Günün Menzili</span>',
      '      <span class="uto-tele-tag">Dosya ↗</span>',
      '    </div>',
      '    <strong class="uto-tele-val" id="uto-tele-menzil">Menzil bekleniyor</strong>',
      '    <em class="uto-tele-sub" id="uto-tele-menzil-sub">Arşiv eşleşmesi</em>',
      '  </button>',
      '  <div class="uto-tele-cell">',
      '    <div class="uto-tele-head">',
      '      <span class="uto-tele-label"><i class="uto-tele-dot" id="uto-tele-wx-dot" aria-hidden="true"></i>Canlı Hava Durumu</span>',
      '      <span class="uto-tele-tag">Open-Meteo</span>',
      '    </div>',
      '    <strong class="uto-tele-val" id="uto-tele-wx">Veri bekleniyor</strong>',
      '    <em class="uto-tele-sub" id="uto-tele-wx-sub">Anlık rasat</em>',
      '  </div>',
      '</div>'
    ].join('');

    ribbon.insertAdjacentElement('afterend', bar);

    var elClock = document.getElementById('uto-tele-clock');
    var elDate = document.getElementById('uto-tele-date');
    var elPhase = document.getElementById('uto-tele-phase');
    var elPhaseDot = document.getElementById('uto-tele-phase-dot');
    var elSolar = document.getElementById('uto-tele-solar');
    var elMenzilBtn = document.getElementById('uto-tele-menzil-btn');
    var elMenzil = document.getElementById('uto-tele-menzil');
    var elMenzilSub = document.getElementById('uto-tele-menzil-sub');
    var elWx = document.getElementById('uto-tele-wx');
    var elWxSub = document.getElementById('uto-tele-wx-sub');
    var elWxDot = document.getElementById('uto-tele-wx-dot');

    var activeAbort = null;

    function renderDailyProvince() {
      if (!dailyProvince) {
        elMenzil.textContent = 'Menzil bekleniyor';
        elMenzilSub.textContent = '81 il verisi yükleniyor';
        elMenzilBtn.disabled = true;
        return;
      }
      elMenzilBtn.disabled = false;
      var plate = dailyProvince.plate ? String(dailyProvince.plate).padStart(2, '0') : '';
      elMenzil.textContent = (plate ? plate + ' · ' : '') + (dailyProvince.name || dailyProvince.key);
      elMenzilSub.textContent = (dailyProvince.region || 'Anadolu') + ' · İncelemek için aç';
      elMenzilBtn.setAttribute(
        'aria-label',
        'Günün menzili ' + (dailyProvince.name || '') + ' il dosyasını aç'
      );
    }

    function setWeatherFallback(reasonText) {
      elWx.textContent = 'Veri bekleniyor';
      elWxSub.textContent = reasonText || 'Çevrimdışı veya ağ bekleniyor';
      if (elWxDot) {
        elWxDot.classList.remove('is-gold', 'is-red');
        elWxDot.classList.add('is-gold');
      }
    }

    function applyWeather(payload) {
      var temp = typeof payload.temp === 'number' ? payload.temp.toFixed(1).replace('.', ',') + '°C' : '—';
      var wind = typeof payload.wind === 'number' ? Math.round(payload.wind) + ' km/sa' : '—';
      var cond = wmoToTurkish(payload.code);
      var cityName = dailyProvince && dailyProvince.name ? dailyProvince.name : 'Anadolu';
      elWx.textContent = temp + ' · ' + wind;
      elWxSub.textContent = cond + ' · ' + cityName;
      if (elWxDot) {
        elWxDot.classList.remove('is-gold', 'is-red');
      }
    }

    function loadWeather(forceFresh) {
      if (!dailyProvince || !Number.isFinite(Number(dailyProvince.lat)) || !Number.isFinite(Number(dailyProvince.lng))) {
        setWeatherFallback('İl koordinatı bekleniyor');
        return;
      }

      var cacheKey = 'uto_tele_wx_' + activeDateKey + '_' + (dailyProvince.key || dailyProvince.name);
      if (!forceFresh) {
        var cached = readCachedWeather(cacheKey);
        if (cached) {
          applyWeather(cached);
          return;
        }
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setWeatherFallback('Çevrimdışı · Bağlantı bekleniyor');
        return;
      }

      if (activeAbort && typeof activeAbort.abort === 'function') {
        activeAbort.abort();
      }
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      activeAbort = controller;
      var timeoutId = controller
        ? setTimeout(function () { controller.abort(); }, 7000)
        : null;

      var url =
        'https://api.open-meteo.com/v1/forecast?latitude=' +
        encodeURIComponent(String(dailyProvince.lat)) +
        '&longitude=' +
        encodeURIComponent(String(dailyProvince.lng)) +
        '&current=temperature_2m,wind_speed_10m,weather_code&timezone=Europe%2FIstanbul';

      fetch(url, controller ? { signal: controller.signal } : undefined)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          var cur = data && data.current;
          if (!cur || typeof cur.temperature_2m !== 'number') {
            throw new Error('Eksik telemetri verisi');
          }
          var payload = {
            temp: cur.temperature_2m,
            wind: cur.wind_speed_10m,
            code: cur.weather_code
          };
          writeCachedWeather(cacheKey, payload);
          applyWeather(payload);
        })
        .catch(function () {
          setWeatherFallback('Çevrimdışı · Bağlantı bekleniyor');
        })
        .finally(function () {
          if (timeoutId) clearTimeout(timeoutId);
          if (activeAbort === controller) activeAbort = null;
        });
    }

    function tick() {
      var curNow = new Date();
      var parts = getIstanbulParts(curNow);

      elClock.textContent = parts.timeStr;
      elDate.textContent = parts.dateLabel;

      if (parts.dateKey !== activeDateKey) {
        activeDateKey = parts.dateKey;
        dailyProvince = pickDailyProvince(list, activeDateKey);
        renderDailyProvince();
        loadWeather(true);
      }

      var lat = dailyProvince ? dailyProvince.lat : 39.0;
      var lng = dailyProvince ? dailyProvince.lng : 35.2;
      var solar = computeSolarPhase(curNow, lat, lng);
      elPhase.textContent = solar.phase;
      elSolar.textContent = solar.note;
      if (elPhaseDot) {
        elPhaseDot.classList.remove('is-gold', 'is-red');
        if (solar.tone === 'gold') elPhaseDot.classList.add('is-gold');
        else if (solar.tone === 'red') elPhaseDot.classList.add('is-red');
      }
    }

    elMenzilBtn.addEventListener('click', function () {
      if (dailyProvince && api && typeof api.openDossier === 'function') {
        api.openDossier(dailyProvince.key);
      }
    });

    window.addEventListener('online', function () {
      loadWeather(true);
    });

    renderDailyProvince();
    tick();
    loadWeather(false);

    setInterval(tick, 1000);
    setInterval(function () { loadWeather(true); }, WX_TTL_MS);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaTelemetry = { init: init };
})();
