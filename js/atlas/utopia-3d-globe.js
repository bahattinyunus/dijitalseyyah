/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi
   Archival Extension: 3D Orthographic Anatolia & Silk Road Orbital Globe
   Mounts #utopia-globe-card inside #route (Fasıl V)
   ========================================================================== */
(function () {
  'use strict';

  const ANKARA_COORDS = { lat: 39.93, lng: 32.85 };
  const ANATOLIA_FOCUS = { lat: 39.0, lng: 35.15, zoom: 1.0 };
  const MESOPOTAMIA_FOCUS = { lat: 37.55, lng: 40.35, zoom: 1.35 };
  const MESOPOTAMIA_CODE = '07_GuneydoguAnadolu';
  const STAGE_HEIGHT = 380;
  const DEG = Math.PI / 180;

  // Lightweight archival landmass outlines [lng, lat] for 3D orthographic context
  // (Anatolia, Mediterranean, Europe, Black Sea, Caspian, Levant, Arabia, Silk Road East)
  const LAND_POLYGONS = [
    // Anatolia & Thrace
    [
      [26.1, 41.9], [27.9, 41.9], [29.1, 41.2], [31.2, 41.2], [33.5, 42.0],
      [35.2, 42.0], [36.3, 41.3], [38.0, 41.0], [40.2, 41.0], [41.6, 41.5],
      [43.4, 41.1], [44.8, 39.7], [44.2, 37.3], [42.4, 37.1], [40.5, 36.7],
      [38.8, 36.7], [36.6, 36.5], [36.0, 35.9], [35.4, 36.6], [33.9, 36.1],
      [32.1, 36.1], [30.4, 36.2], [29.0, 36.6], [27.4, 37.0], [26.8, 38.4],
      [26.2, 39.5], [26.1, 40.6], [26.1, 41.9]
    ],
    // Europe & Balkans (simplified)
    [
      [-9.2, 37.0], [-9.3, 43.0], [-1.8, 43.4], [-4.5, 48.4], [2.0, 51.0],
      [8.5, 54.0], [10.5, 57.5], [14.0, 54.0], [19.0, 54.5], [24.0, 59.5],
      [28.5, 60.2], [33.0, 68.5], [44.0, 66.5], [48.0, 46.5], [41.5, 43.5],
      [39.0, 47.0], [34.0, 45.2], [30.5, 46.2], [28.0, 43.2], [27.9, 41.9],
      [26.1, 41.9], [23.8, 40.7], [22.8, 38.0], [21.5, 36.8], [20.0, 39.6],
      [16.0, 43.5], [13.8, 45.6], [12.4, 43.8], [16.2, 41.0], [18.4, 40.1],
      [15.6, 38.0], [12.5, 41.8], [9.0, 44.4], [5.4, 43.3], [3.2, 42.4],
      [-0.4, 39.5], [-5.5, 36.0], [-9.2, 37.0]
    ],
    // Levant, Mesopotamia, Arabian Peninsula, Persia & Central Asia Silk Road
    [
      [36.0, 35.9], [35.8, 33.8], [34.5, 31.5], [32.5, 31.2], [34.8, 28.0],
      [39.0, 21.5], [43.2, 12.8], [51.0, 15.2], [59.8, 22.5], [56.3, 26.2],
      [51.5, 25.3], [48.6, 29.9], [50.8, 28.8], [57.0, 25.4], [62.0, 25.1],
      [67.0, 24.8], [72.5, 21.0], [77.5, 8.2], [80.2, 13.0], [87.0, 21.5],
      [92.0, 21.0], [98.0, 16.0], [104.0, 1.3], [109.0, 12.0], [114.0, 22.3],
      [121.5, 31.2], [120.0, 39.0], [129.0, 40.0], [135.0, 54.0], [105.0, 72.0],
      [70.0, 70.0], [58.0, 52.0], [53.5, 45.0], [50.2, 40.5], [53.0, 37.2],
      [48.5, 40.2], [44.8, 39.7], [44.2, 37.3], [40.5, 36.7], [36.6, 36.5],
      [36.0, 35.9]
    ],
    // North Africa
    [
      [-5.8, 35.8], [3.0, 36.8], [10.8, 37.2], [11.5, 33.2], [20.0, 32.2],
      [25.2, 31.6], [32.3, 31.2], [34.2, 27.9], [38.0, 21.5], [43.2, 12.6],
      [51.2, 11.9], [45.0, 2.0], [39.5, -6.5], [32.5, -26.0], [18.4, -34.4],
      [14.5, -22.5], [12.0, -5.0], [3.4, 6.4], [-7.5, 4.4], [-17.4, 14.7],
      [-13.0, 27.5], [-5.8, 35.8]
    ]
  ];

  // Historical Silk Road reference waypoints (for faint orbital context trace)
  const SILK_ROAD_TRACE = [
    { name: 'İstanbul', lat: 41.01, lng: 28.97 },
    { name: 'Ankara', lat: 39.93, lng: 32.85 },
    { name: 'Konya', lat: 37.87, lng: 32.49 },
    { name: 'Diyarbakır', lat: 37.91, lng: 40.23 },
    { name: 'Mardin', lat: 37.31, lng: 40.73 },
    { name: 'Tebriz', lat: 38.08, lng: 46.29 },
    { name: 'Merv', lat: 37.66, lng: 62.19 },
    { name: 'Semerkant', lat: 39.65, lng: 66.96 }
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

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function wrapLng(lng) {
    let v = ((lng + 180) % 360 + 360) % 360 - 180;
    return v;
  }

  function shortestLngDiff(target, current) {
    return wrapLng(target - current);
  }

  function injectStyles() {
    if (document.getElementById('uto-globe-styles')) return;
    const style = document.createElement('style');
    style.id = 'uto-globe-styles';
    style.textContent = `
      .uto-card {
        margin-top: 22px;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 10px;
        overflow: hidden;
        color: var(--ink);
        box-shadow: 0 10px 26px rgba(20, 20, 20, 0.05);
      }
      :root[data-theme="dark"] .uto-card {
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
      }
      .uto-globe-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding: 16px 20px;
        background: var(--paper-warm);
        border-bottom: 1px solid var(--line);
      }
      .uto-globe-eyebrow {
        margin: 0 0 4px;
        font-family: var(--sans);
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .uto-globe-title {
        margin: 0;
        font-family: var(--serif);
        font-size: clamp(1.18rem, 1.9vw, 1.48rem);
        font-weight: 700;
        line-height: 1.2;
        color: var(--ink);
      }
      .uto-globe-sub {
        margin: 4px 0 0;
        font-size: 0.82rem;
        color: var(--ink-soft);
      }
      .uto-globe-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .uto-globe-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 34px;
        padding: 6px 13px;
        border-radius: 6px;
        border: 1px solid var(--line);
        background: var(--surface);
        color: var(--ink);
        font-family: var(--sans);
        font-size: 0.79rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease, transform 0.12s ease;
      }
      .uto-globe-btn:hover {
        border-color: var(--line-strong);
        background: var(--paper);
      }
      .uto-globe-btn:active {
        transform: translateY(1px);
      }
      .uto-globe-btn.is-active {
        border-color: var(--gold);
        background: var(--paper);
        color: var(--ink);
        box-shadow: inset 0 0 0 1px var(--gold);
      }
      .uto-globe-btn.is-meso.is-active {
        border-color: var(--red);
        box-shadow: inset 0 0 0 1px var(--red);
      }
      .uto-globe-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--muted);
        flex-shrink: 0;
        transition: background 0.18s ease, box-shadow 0.18s ease;
      }
      .uto-globe-btn.is-active .uto-globe-dot {
        background: var(--gold);
        box-shadow: 0 0 0 3px rgba(155, 120, 50, 0.22);
      }
      .uto-globe-btn.is-meso.is-active .uto-globe-dot {
        background: var(--red);
        box-shadow: 0 0 0 3px rgba(184, 66, 50, 0.22);
      }
      .uto-globe-stage {
        position: relative;
        width: 100%;
        height: 380px;
        background: var(--paper);
        overflow: hidden;
        cursor: grab;
        user-select: none;
        -webkit-user-select: none;
      }
      .uto-globe-stage.is-dragging {
        cursor: grabbing;
      }
      .uto-globe-stage.is-hovering {
        cursor: pointer;
      }
      .uto-globe-canvas {
        display: block;
        width: 100%;
        height: 380px;
        touch-action: none;
      }
      .uto-globe-hud-tl {
        position: absolute;
        top: 12px;
        left: 14px;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 7px 10px;
        border-radius: 6px;
        background: var(--surface);
        border: 1px solid var(--line);
        opacity: 0.92;
      }
      .uto-globe-hud-label {
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.11em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .uto-globe-hud-coords {
        font-family: var(--sans);
        font-size: 0.78rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--ink);
      }
      .uto-globe-zoom-box {
        position: absolute;
        top: 12px;
        right: 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .uto-globe-zoom-btn {
        width: 30px;
        height: 30px;
        border-radius: 6px;
        border: 1px solid var(--line);
        background: var(--surface);
        color: var(--ink);
        font-family: var(--sans);
        font-size: 0.95rem;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        opacity: 0.92;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .uto-globe-zoom-btn:hover {
        border-color: var(--line-strong);
        background: var(--paper-warm);
      }
      .uto-globe-legend {
        position: absolute;
        bottom: 12px;
        left: 14px;
        pointer-events: none;
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding: 6px 11px;
        border-radius: 6px;
        background: var(--surface);
        border: 1px solid var(--line);
        opacity: 0.92;
        font-size: 0.72rem;
        color: var(--ink-soft);
      }
      .uto-globe-leg-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-weight: 600;
      }
      .uto-globe-swatch {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .uto-globe-swatch.is-ankara { background: var(--ink); box-shadow: 0 0 0 2px var(--gold); }
      .uto-globe-swatch.is-visited { background: var(--gold); }
      .uto-globe-swatch.is-meso { background: var(--red); }
      .uto-globe-swatch.is-pending { background: var(--muted); opacity: 0.65; }
      .uto-globe-tooltip {
        position: absolute;
        z-index: 4;
        pointer-events: none;
        min-width: 170px;
        max-width: 240px;
        padding: 8px 11px;
        border-radius: 7px;
        background: var(--surface);
        border: 1px solid var(--line-strong);
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.16);
        opacity: 0;
        transform: translate3d(0, 4px, 0);
        transition: opacity 0.14s ease, transform 0.14s ease;
      }
      .uto-globe-tooltip.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
      .uto-globe-tip-title {
        font-family: var(--serif);
        font-size: 0.94rem;
        font-weight: 700;
        color: var(--ink);
        line-height: 1.2;
      }
      .uto-globe-tip-meta {
        margin-top: 2px;
        font-size: 0.73rem;
        color: var(--muted);
      }
      .uto-globe-tip-badge {
        display: inline-block;
        margin-top: 5px;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        border: 1px solid var(--line);
        background: var(--paper-warm);
        color: var(--ink-soft);
      }
      .uto-globe-tip-badge.is-visited {
        border-color: var(--gold);
        color: var(--gold);
      }
      .uto-globe-tip-badge.is-meso {
        border-color: var(--red);
        color: var(--red);
      }
      .uto-globe-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 10px 20px;
        background: var(--paper-warm);
        border-top: 1px solid var(--line);
        font-size: 0.77rem;
        color: var(--muted);
        font-variant-numeric: tabular-nums;
      }
      .uto-globe-footer strong {
        color: var(--ink);
        font-weight: 600;
      }
      @media (max-width: 680px) {
        .uto-globe-head {
          padding: 14px 14px;
        }
        .uto-globe-legend {
          gap: 8px;
          font-size: 0.68rem;
          max-width: calc(100% - 28px);
        }
        .uto-globe-footer {
          padding: 10px 14px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function readThemeTokens() {
    const cs = getComputedStyle(document.documentElement);
    const get = (name, fallback) => (cs.getPropertyValue(name).trim() || fallback);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      isDark,
      paper: get('--paper', isDark ? '#111317' : '#fbfaf4'),
      paperWarm: get('--paper-warm', isDark ? '#181b21' : '#f3efe5'),
      surface: get('--surface', isDark ? '#1b1f27' : '#ffffff'),
      ink: get('--ink', isDark ? '#f2efe9' : '#141414'),
      inkSoft: get('--ink-soft', isDark ? '#cbc5b9' : '#3f3c36'),
      muted: get('--muted', isDark ? '#989286' : '#6f685c'),
      line: get('--line', isDark ? '#2c313c' : '#d8d0c1'),
      lineStrong: get('--line-strong', isDark ? '#e8e2d5' : '#1c1b18'),
      red: get('--red', isDark ? '#e06c5c' : '#b84232'),
      gold: get('--gold', isDark ? '#d2a855' : '#9b7832'),
      green: get('--green', isDark ? '#58a683' : '#3f6e5c'),
      serif: get('--serif', 'Georgia, serif'),
      sans: get('--sans', 'sans-serif')
    };
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return hex;
  }

  // Convert (lat, lng) to unit 3D vector in viewer space where viewer looks down +Z
  function toRotatedVec(lat, lng, rotLat, rotLng) {
    const phi = lat * DEG;
    const phi0 = rotLat * DEG;
    const dLam = (lng - rotLng) * DEG;

    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const cosPhi0 = Math.cos(phi0);
    const sinPhi0 = Math.sin(phi0);
    const cosDL = Math.cos(dLam);
    const sinDL = Math.sin(dLam);

    const x = cosPhi * sinDL;
    const y = cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosDL;
    const z = sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosDL;
    return { x, y, z };
  }

  function projectVec(v, cx, cy, R) {
    return {
      sx: cx + v.x * R,
      sy: cy - v.y * R,
      z: v.z
    };
  }

  // Clip a closed 3D polygon ring against the z = 0 horizon plane and project to screen
  function traceClippedPolygon(ctx, ring, rotLat, rotLng, cx, cy, R) {
    if (!ring || ring.length < 3) return false;
    const vecs = ring.map(([lng, lat]) => toRotatedVec(lat, lng, rotLat, rotLng));
    const clipped = [];

    for (let i = 0; i < vecs.length; i++) {
      const a = vecs[i];
      const b = vecs[(i + 1) % vecs.length];
      const aIn = a.z >= 0;
      const bIn = b.z >= 0;

      if (aIn) {
        clipped.push(a);
      }
      if (aIn !== bIn) {
        const t = a.z / (a.z - b.z);
        const ix = a.x + t * (b.x - a.x);
        const iy = a.y + t * (b.y - a.y);
        const norm = Math.hypot(ix, iy) || 1;
        clipped.push({ x: ix / norm, y: iy / norm, z: 0 });
      }
    }

    if (clipped.length < 3) return false;

    ctx.beginPath();
    for (let i = 0; i < clipped.length; i++) {
      const pt = projectVec(clipped[i], cx, cy, R);
      if (i === 0) ctx.moveTo(pt.sx, pt.sy);
      else ctx.lineTo(pt.sx, pt.sy);
    }
    ctx.closePath();
    return true;
  }

  function buildCardHtml() {
    return `
      <div class="uto-globe-head">
        <div>
          <p class="uto-globe-eyebrow">FASIL V · KÜRESEL ORTOGRAFİK PROJEKSİYON</p>
          <h3 class="uto-globe-title">3B Anadolu &amp; İpek Yolu Yörünge Küresi</h3>
          <p class="uto-globe-sub">Ankara merkezli ziyaret izleri ve Güneydoğu Anadolu (Mezopotamya) menzilleri arasında 3B jeodezik yaylar. Küreyi sürükleyerek çevirin; bir ile tıklayarak dosyasını açın.</p>
        </div>
        <div class="uto-globe-controls">
          <button type="button" class="uto-globe-btn is-active" id="uto-btn-spin" aria-pressed="true">
            <span class="uto-globe-dot" aria-hidden="true"></span>
            <span>Otomatik Dönüş</span>
          </button>
          <button type="button" class="uto-globe-btn" id="uto-btn-reset">
            <span>Anadolu'ya Odaklan</span>
          </button>
          <button type="button" class="uto-globe-btn is-meso" id="uto-btn-meso" aria-pressed="false">
            <span class="uto-globe-dot" aria-hidden="true"></span>
            <span id="uto-meso-label">Mezopotamya Hedefi (0/9)</span>
          </button>
        </div>
      </div>

      <div class="uto-globe-stage" id="uto-globe-stage">
        <canvas class="uto-globe-canvas" id="uto-globe-canvas" aria-label="3B Anadolu ve İpek Yolu İnteraktif Küresi"></canvas>
        <div class="uto-globe-hud-tl">
          <span class="uto-globe-hud-label">ORTOGRAFİK MERKEZ</span>
          <span class="uto-globe-hud-coords" id="uto-hud-coords">39.00°K · 35.15°D</span>
        </div>
        <div class="uto-globe-zoom-box" aria-label="Küreyi yakınlaştır veya uzaklaştır">
          <button type="button" class="uto-globe-zoom-btn" id="uto-zoom-in" title="Yakınlaştır">+</button>
          <button type="button" class="uto-globe-zoom-btn" id="uto-zoom-out" title="Uzaklaştır">−</button>
        </div>
        <div class="uto-globe-legend">
          <span class="uto-globe-leg-item"><span class="uto-globe-swatch is-ankara"></span>Ankara Merkez (39.93°K, 32.85°D)</span>
          <span class="uto-globe-leg-item"><span class="uto-globe-swatch is-visited"></span>Ziyaret Edilen Yay</span>
          <span class="uto-globe-leg-item"><span class="uto-globe-swatch is-meso"></span>Mezopotamya Hedefi</span>
          <span class="uto-globe-leg-item"><span class="uto-globe-swatch is-pending"></span>Keşif Bekleyen İl</span>
        </div>
        <div class="uto-globe-tooltip" id="uto-globe-tooltip" role="status" aria-live="polite"></div>
      </div>

      <div class="uto-globe-footer" id="uto-globe-footer">
        <span>Merkez Üs: <strong>06 Ankara</strong> · 81 İl 3B Projeksiyon</span>
        <span id="uto-footer-stats">Yükleniyor…</span>
      </div>
    `;
  }

  function init(api) {
    if (!api || !api.state) return;
    const routeSection = document.getElementById('route');
    if (!routeSection) return;
    if (document.getElementById('utopia-globe-card')) return;

    injectStyles();

    const card = document.createElement('article');
    card.id = 'utopia-globe-card';
    card.className = 'uto-card';
    card.innerHTML = buildCardHtml();
    routeSection.appendChild(card);

    const stage = document.getElementById('uto-globe-stage');
    const canvas = document.getElementById('uto-globe-canvas');
    const ctx = canvas.getContext('2d');
    const hudCoords = document.getElementById('uto-hud-coords');
    const tooltip = document.getElementById('uto-globe-tooltip');
    const footerStats = document.getElementById('uto-footer-stats');
    const btnSpin = document.getElementById('uto-btn-spin');
    const btnReset = document.getElementById('uto-btn-reset');
    const btnMeso = document.getElementById('uto-btn-meso');
    const mesoLabel = document.getElementById('uto-meso-label');
    const btnZoomIn = document.getElementById('uto-zoom-in');
    const btnZoomOut = document.getElementById('uto-zoom-out');

    const globeState = {
      rotLat: ANATOLIA_FOCUS.lat,
      rotLng: ANATOLIA_FOCUS.lng,
      zoom: ANATOLIA_FOCUS.zoom,
      targetLat: null,
      targetLng: null,
      targetZoom: null,
      autoSpin: true,
      highlightMeso: false,
      isDragging: false,
      dragMoved: false,
      dragDistance: 0,
      lastPointerX: 0,
      lastPointerY: 0,
      velLng: 0,
      velLat: 0,
      hoverProv: null,
      hoverScreen: null,
      projectedProvs: [],
      width: 0,
      height: STAGE_HEIGHT,
      dpr: 1,
      tokens: readThemeTokens(),
      rafId: 0,
      lastTick: performance.now()
    };

    function getProvinces() {
      return Array.isArray(api.state.list) ? api.state.list : [];
    }

    function getAnkara() {
      const list = getProvinces();
      const ank = list.find((p) => Number(p.plate) === 6 || p.key === '04_IcAnadolu/Ankara');
      return ank && Number.isFinite(ank.lat) && Number.isFinite(ank.lng)
        ? { lat: ank.lat, lng: ank.lng }
        : ANKARA_COORDS;
    }

    function updateTelemetryText() {
      const list = getProvinces();
      const visited = list.filter((p) => p && p.visited);
      const mesoAll = list.filter((p) => p && p.region_code === MESOPOTAMIA_CODE);
      const mesoVisited = mesoAll.filter((p) => p.visited);
      const mesoTotal = mesoAll.length || 9;

      if (mesoLabel) {
        mesoLabel.textContent = `Mezopotamya Hedefi (${mesoVisited.length}/${mesoTotal})`;
      }
      if (footerStats) {
        const arcCount = visited.filter((p) => Number(p.plate) !== 6).length;
        footerStats.innerHTML =
          `Altın Yaylar: <strong>${esc(arcCount)}</strong> · ` +
          `Mezopotamya: <strong>${esc(mesoVisited.length)}/${esc(mesoTotal)}</strong> · ` +
          `Ölçek: <strong>${esc(globeState.zoom.toFixed(2))}×</strong>`;
      }
    }

    function updateHudCoords() {
      if (!hudCoords) return;
      const latDir = globeState.rotLat >= 0 ? 'K' : 'G';
      const lngDir = globeState.rotLng >= 0 ? 'D' : 'B';
      hudCoords.textContent =
        `${Math.abs(globeState.rotLat).toFixed(2)}°${latDir} · ${Math.abs(globeState.rotLng).toFixed(2)}°${lngDir}`;
    }

    function resizeCanvas() {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width || stage.clientWidth || 720));
      const h = STAGE_HEIGHT;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (globeState.width === w && globeState.dpr === dpr) return;

      globeState.width = w;
      globeState.height = h;
      globeState.dpr = dpr;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }

    function updateTooltip() {
      const p = globeState.hoverProv;
      const pos = globeState.hoverScreen;
      if (!p || !pos || globeState.isDragging) {
        tooltip.classList.remove('is-visible');
        stage.classList.remove('is-hovering');
        return;
      }

      stage.classList.add('is-hovering');
      const isMeso = p.region_code === MESOPOTAMIA_CODE;
      let badgeClass = 'uto-globe-tip-badge';
      let badgeText = 'Keşif Bekliyor';
      if (p.visited) {
        badgeClass += ' is-visited';
        badgeText = isMeso ? 'Ziyaret Edildi · Mezopotamya' : 'Ziyaret Edildi';
      } else if (isMeso) {
        badgeClass += ' is-meso';
        badgeText = 'Mezopotamya Hedefi';
      }

      tooltip.innerHTML = `
        <div class="uto-globe-tip-title">${esc(formatPlate(p.plate))} · ${esc(p.name)}</div>
        <div class="uto-globe-tip-meta">${esc(p.region || '')}</div>
        <span class="${badgeClass}">${esc(badgeText)}</span>
      `;

      const tipW = 210;
      const tipH = 74;
      let left = pos.sx + 14;
      let top = pos.sy - 18;
      if (left + tipW > globeState.width - 10) left = pos.sx - tipW - 14;
      if (top + tipH > globeState.height - 10) top = globeState.height - tipH - 10;
      if (top < 10) top = 10;
      if (left < 10) left = 10;

      tooltip.style.left = `${Math.round(left)}px`;
      tooltip.style.top = `${Math.round(top)}px`;
      tooltip.classList.add('is-visible');
    }

    function drawGraticule(cx, cy, R, tokens) {
      const rotLat = globeState.rotLat;
      const rotLng = globeState.rotLng;

      // Meridians every 15°
      for (let lng = -180; lng < 180; lng += 15) {
        const isPrime = lng === 0 || lng === 30 || lng === 45;
        ctx.beginPath();
        let started = false;
        for (let lat = -85; lat <= 85; lat += 4) {
          const v = toRotatedVec(lat, lng, rotLat, rotLng);
          if (v.z >= -0.02) {
            const pt = projectVec(v, cx, cy, R);
            if (!started) {
              ctx.moveTo(pt.sx, pt.sy);
              started = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          } else {
            started = false;
          }
        }
        ctx.strokeStyle = isPrime
          ? hexToRgba(tokens.gold, tokens.isDark ? 0.22 : 0.24)
          : hexToRgba(tokens.lineStrong, tokens.isDark ? 0.08 : 0.09);
        ctx.lineWidth = isPrime ? 0.9 : 0.65;
        ctx.stroke();
      }

      // Parallels every 15° + 40°N Anatolian axis
      const parallels = [-60, -45, -30, -15, 0, 15, 30, 40, 45, 60, 75];
      parallels.forEach((lat) => {
        const isEquator = lat === 0;
        const isAnatoliaAxis = lat === 40;
        ctx.beginPath();
        let started = false;
        for (let lng = -180; lng <= 180; lng += 4) {
          const v = toRotatedVec(lat, lng, rotLat, rotLng);
          if (v.z >= -0.02) {
            const pt = projectVec(v, cx, cy, R);
            if (!started) {
              ctx.moveTo(pt.sx, pt.sy);
              started = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          } else {
            started = false;
          }
        }
        if (isAnatoliaAxis) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = hexToRgba(tokens.red, tokens.isDark ? 0.34 : 0.28);
          ctx.lineWidth = 1;
        } else if (isEquator) {
          ctx.setLineDash([]);
          ctx.strokeStyle = hexToRgba(tokens.gold, tokens.isDark ? 0.28 : 0.3);
          ctx.lineWidth = 1;
        } else {
          ctx.setLineDash([]);
          ctx.strokeStyle = hexToRgba(tokens.lineStrong, tokens.isDark ? 0.08 : 0.09);
          ctx.lineWidth = 0.65;
        }
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    function drawSilkRoadTrace(cx, cy, R, tokens) {
      const pts = SILK_ROAD_TRACE.map((wp) => {
        const v = toRotatedVec(wp.lat, wp.lng, globeState.rotLat, globeState.rotLng);
        return { wp, v, ...projectVec(v, cx, cy, R) };
      });

      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = hexToRgba(tokens.gold, tokens.isDark ? 0.38 : 0.42);
      ctx.lineWidth = 1.15;

      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (a.v.z < -0.05 && b.v.z < -0.05) continue;

        const mx = (a.v.x + b.v.x) * 0.5;
        const my = (a.v.y + b.v.y) * 0.5;
        const mz = (a.v.z + b.v.z) * 0.5;
        const mLen = Math.hypot(mx, my, mz) || 1;
        const lift = 1.04;
        const ctrl = projectVec(
          { x: (mx / mLen) * lift, y: (my / mLen) * lift, z: (mz / mLen) * lift },
          cx, cy, R
        );

        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.quadraticCurveTo(ctrl.sx, ctrl.sy, b.sx, b.sy);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Subtle Silk Road outer terminal markers (Tebriz, Merv, Semerkant)
      pts.slice(5).forEach((p) => {
        if (p.v.z <= 0.05) return;
        const alpha = clamp((p.v.z - 0.05) * 3, 0, 0.78);
        ctx.fillStyle = hexToRgba(tokens.gold, alpha);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (p.v.z > 0.25) {
          ctx.font = `600 9.5px ${tokens.sans}`;
          ctx.fillStyle = hexToRgba(tokens.muted, alpha);
          ctx.fillText(p.wp.name, p.sx + 5, p.sy + 3);
        }
      });
      ctx.restore();
    }

    function drawGeodesicArc(originVec, destVec, cx, cy, R, color, timeSec, phase, emphasis) {
      // Skip arcs wholly on the back hemisphere
      if (originVec.z < -0.18 && destVec.z < -0.18) return;

      const pA = projectVec(originVec, cx, cy, R);
      const pB = projectVec(destVec, cx, cy, R);

      const dot = clamp(originVec.x * destVec.x + originVec.y * destVec.y + originVec.z * destVec.z, -1, 1);
      const angDist = Math.acos(dot);

      // Elevate quadratic Bezier control point along spherical midpoint normal
      let mx = originVec.x + destVec.x;
      let my = originVec.y + destVec.y;
      let mz = originVec.z + destVec.z;
      const mLen = Math.hypot(mx, my, mz) || 1;
      mx /= mLen;
      my /= mLen;
      mz /= mLen;

      // Ensure arc lifts outward visibly even across short Anatolian distances
      const lift = 1 + 0.11 + angDist * 0.62;
      const ctrl = projectVec({ x: mx * lift, y: my * lift, z: mz * lift }, cx, cy, R);

      const visAlpha = clamp(Math.min(originVec.z + 0.35, destVec.z + 0.35) * 1.4, 0.12, 1);
      const lineAlpha = (emphasis ? 0.86 : 0.56) * visAlpha;

      // Quadratic arc stroke
      ctx.beginPath();
      ctx.moveTo(pA.sx, pA.sy);
      ctx.quadraticCurveTo(ctrl.sx, ctrl.sy, pB.sx, pB.sy);
      ctx.strokeStyle = hexToRgba(color, lineAlpha);
      ctx.lineWidth = emphasis ? 1.85 : 1.15;
      ctx.stroke();

      // Animated luminous traveler particle along quadratic Bezier
      const speed = emphasis ? 0.55 : 0.38;
      const t = (timeSec * speed + phase) % 1;
      const omt = 1 - t;
      const px = omt * omt * pA.sx + 2 * omt * t * ctrl.sx + t * t * pB.sx;
      const py = omt * omt * pA.sy + 2 * omt * t * ctrl.sy + t * t * pB.sy;

      ctx.beginPath();
      ctx.arc(px, py, emphasis ? 2.8 : 2.0, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(color, clamp(0.95 * visAlpha, 0, 1));
      ctx.fill();

      // Soft trailing glow
      const tPrev = Math.max(0, t - 0.06);
      const omp = 1 - tPrev;
      const tx = omp * omp * pA.sx + 2 * omp * tPrev * ctrl.sx + tPrev * tPrev * pB.sx;
      const ty = omp * omp * pA.sy + 2 * omp * tPrev * ctrl.sy + tPrev * tPrev * pB.sy;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.strokeStyle = hexToRgba(color, clamp(0.92 * visAlpha, 0, 1));
      ctx.lineWidth = emphasis ? 2.4 : 1.7;
      ctx.stroke();
    }

    function renderFrame(now) {
      const dt = Math.min((now - globeState.lastTick) / 1000, 0.08);
      globeState.lastTick = now;
      const timeSec = now / 1000;

      // Smooth focus animation (Anadolu'ya Odaklan or Mezopotamya Hedefi)
      if (globeState.targetLat !== null && globeState.targetLng !== null && !globeState.isDragging) {
        const ease = 1 - Math.exp(-dt * 6.5);
        const dLng = shortestLngDiff(globeState.targetLng, globeState.rotLng);
        const dLat = globeState.targetLat - globeState.rotLat;
        const dZoom = (globeState.targetZoom != null ? globeState.targetZoom : globeState.zoom) - globeState.zoom;

        globeState.rotLng = wrapLng(globeState.rotLng + dLng * ease);
        globeState.rotLat = clamp(globeState.rotLat + dLat * ease, -82, 82);
        globeState.zoom += dZoom * ease;

        if (Math.abs(dLng) < 0.05 && Math.abs(dLat) < 0.05 && Math.abs(dZoom) < 0.005) {
          globeState.rotLng = globeState.targetLng;
          globeState.rotLat = globeState.targetLat;
          if (globeState.targetZoom != null) globeState.zoom = globeState.targetZoom;
          globeState.targetLat = null;
          globeState.targetLng = null;
          globeState.targetZoom = null;
          updateTelemetryText();
        }
      } else if (!globeState.isDragging) {
        // Inertia decay
        if (Math.abs(globeState.velLng) > 0.01 || Math.abs(globeState.velLat) > 0.01) {
          globeState.rotLng = wrapLng(globeState.rotLng + globeState.velLng * dt * 60);
          globeState.rotLat = clamp(globeState.rotLat + globeState.velLat * dt * 60, -82, 82);
          globeState.velLng *= Math.pow(0.9, dt * 60);
          globeState.velLat *= Math.pow(0.9, dt * 60);
        } else if (globeState.autoSpin) {
          // Gentle orbital rotation when auto-spin is active & not dragging
          globeState.rotLng = wrapLng(globeState.rotLng + dt * 4.2);
        }
      }

      resizeCanvas();
      updateHudCoords();

      const w = globeState.width;
      const h = globeState.height;
      const dpr = globeState.dpr;
      const tokens = globeState.tokens;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Background subtle archival grid & radial tone
      ctx.fillStyle = tokens.paper;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.425;
      const R = baseR * globeState.zoom;

      // 1. Atmospheric rim glow outside sphere
      const atmo = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.18);
      if (tokens.isDark) {
        atmo.addColorStop(0, 'rgba(210, 168, 85, 0.0)');
        atmo.addColorStop(0.55, 'rgba(210, 168, 85, 0.14)');
        atmo.addColorStop(0.78, 'rgba(224, 108, 92, 0.09)');
        atmo.addColorStop(1, 'rgba(17, 19, 23, 0)');
      } else {
        atmo.addColorStop(0, 'rgba(155, 120, 50, 0.0)');
        atmo.addColorStop(0.58, 'rgba(155, 120, 50, 0.14)');
        atmo.addColorStop(0.8, 'rgba(184, 66, 50, 0.07)');
        atmo.addColorStop(1, 'rgba(251, 250, 244, 0)');
      }
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = atmo;
      ctx.fill();

      // 2. Sphere base disk + clip
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      const sphereGrad = ctx.createRadialGradient(
        cx - R * 0.28,
        cy - R * 0.28,
        R * 0.08,
        cx,
        cy,
        R
      );
      if (tokens.isDark) {
        sphereGrad.addColorStop(0, '#222834');
        sphereGrad.addColorStop(0.62, '#161a23');
        sphereGrad.addColorStop(1, '#0d1016');
      } else {
        sphereGrad.addColorStop(0, '#f8f4e8');
        sphereGrad.addColorStop(0.65, '#ece4d1');
        sphereGrad.addColorStop(1, '#ded2ba');
      }
      ctx.fillStyle = sphereGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // 3. Lat/Lng Graticule lines
      drawGraticule(cx, cy, R, tokens);

      // 4. Simplified Eurasia / Anatolia / Silk Road landmass polygons
      LAND_POLYGONS.forEach((ring, idx) => {
        const drawn = traceClippedPolygon(ctx, ring, globeState.rotLat, globeState.rotLng, cx, cy, R);
        if (!drawn) return;
        const isAnatolia = idx === 0;
        if (tokens.isDark) {
          ctx.fillStyle = isAnatolia ? 'rgba(210, 168, 85, 0.16)' : 'rgba(255, 255, 255, 0.045)';
          ctx.strokeStyle = isAnatolia ? 'rgba(210, 168, 85, 0.55)' : 'rgba(232, 226, 213, 0.16)';
        } else {
          ctx.fillStyle = isAnatolia ? 'rgba(155, 120, 50, 0.16)' : 'rgba(63, 60, 54, 0.065)';
          ctx.strokeStyle = isAnatolia ? 'rgba(155, 120, 50, 0.58)' : 'rgba(28, 27, 24, 0.18)';
        }
        ctx.lineWidth = isAnatolia ? 1.1 : 0.7;
        ctx.fill();
        ctx.stroke();
      });

      // 5. Silk Road subtle orbital trace
      drawSilkRoadTrace(cx, cy, R, tokens);

      // 6. Geodesic Arcs from Ankara (39.93, 32.85)
      const ankara = getAnkara();
      const originVec = toRotatedVec(ankara.lat, ankara.lng, globeState.rotLat, globeState.rotLng);
      const list = getProvinces();

      // Visited provinces (Gold quadratic geodesic arcs)
      list.forEach((p, idx) => {
        if (!p || !p.visited || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return;
        if (Number(p.plate) === 6) return;
        const destVec = toRotatedVec(p.lat, p.lng, globeState.rotLat, globeState.rotLng);
        drawGeodesicArc(
          originVec,
          destVec,
          cx,
          cy,
          R,
          tokens.gold,
          timeSec,
          (idx * 0.137) % 1,
          !globeState.highlightMeso
        );
      });

      // Mezopotamya (07_GuneydoguAnadolu) provinces (Terracotta Red quadratic geodesic arcs)
      list.forEach((p, idx) => {
        if (!p || p.region_code !== MESOPOTAMIA_CODE || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return;
        const destVec = toRotatedVec(p.lat, p.lng, globeState.rotLat, globeState.rotLng);
        drawGeodesicArc(
          originVec,
          destVec,
          cx,
          cy,
          R,
          tokens.red,
          timeSec,
          ((idx * 0.19) + 0.4) % 1,
          globeState.highlightMeso
        );
      });

      // 7. Project all 81 Turkish Provinces in 3D (depth-sorted)
      const projected = [];
      list.forEach((p) => {
        if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return;
        const v = toRotatedVec(p.lat, p.lng, globeState.rotLat, globeState.rotLng);
        if (v.z <= -0.02) return;
        const pt = projectVec(v, cx, cy, R);
        projected.push({ prov: p, v, sx: pt.sx, sy: pt.sy });
      });

      projected.sort((a, b) => a.v.z - b.v.z);
      globeState.projectedProvs = projected;

      projected.forEach(({ prov, v, sx, sy }) => {
        const isAnkara = Number(prov.plate) === 6;
        const isMeso = prov.region_code === MESOPOTAMIA_CODE;
        const isVisited = Boolean(prov.visited);
        const isHovered = globeState.hoverProv && globeState.hoverProv.key === prov.key;
        const limbAlpha = clamp((v.z + 0.02) * 5, 0.15, 1);

        let radius = 2.0;
        let fill = hexToRgba(tokens.muted, 0.58 * limbAlpha);
        let ringColor = null;

        if (isMeso) {
          radius = globeState.highlightMeso ? 4.1 : 3.0;
          fill = hexToRgba(tokens.red, 0.95 * limbAlpha);
          if (globeState.highlightMeso) {
            const pulse = 1 + 0.45 * Math.sin(timeSec * 3.8 + Number(prov.plate || 0));
            ctx.beginPath();
            ctx.arc(sx, sy, radius + 3.2 * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = hexToRgba(tokens.red, 0.42 * limbAlpha);
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
        if (isVisited) {
          radius = Math.max(radius, 3.1);
          fill = isMeso && globeState.highlightMeso
            ? hexToRgba(tokens.red, 0.96 * limbAlpha)
            : hexToRgba(tokens.gold, 0.96 * limbAlpha);
          ringColor = hexToRgba(tokens.gold, 0.35 * limbAlpha);
        }
        if (isAnkara) {
          radius = 4.5;
          fill = hexToRgba(tokens.ink, limbAlpha);
          ringColor = hexToRgba(tokens.gold, 0.9 * limbAlpha);
        }
        if (isHovered) {
          radius += 1.6;
          ringColor = hexToRgba(tokens.ink, 0.85);
        }

        if (ringColor) {
          ctx.beginPath();
          ctx.arc(sx, sy, radius + 2.4, 0, Math.PI * 2);
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = isAnkara ? 1.6 : 1.1;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();

        // Crisp center pin for Ankara
        if (isAnkara) {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = tokens.gold;
          ctx.fill();
        }

        // Show subtle labels for Mezopotamya cities when Mezopotamya highlight is active or zoomed in
        if ((globeState.highlightMeso && isMeso && v.z > 0.25) || (globeState.zoom >= 1.7 && (isVisited || isAnkara || isMeso) && v.z > 0.45)) {
          ctx.font = `600 10px ${tokens.sans}`;
          ctx.fillStyle = isMeso ? hexToRgba(tokens.red, 0.95 * limbAlpha) : hexToRgba(tokens.ink, 0.88 * limbAlpha);
          ctx.fillText(prov.name, sx + radius + 4, sy + 3);
        }
      });

      // Inner specular limb shading
      const rimShade = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R);
      rimShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rimShade.addColorStop(1, tokens.isDark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(63, 60, 54, 0.14)');
      ctx.fillStyle = rimShade;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      ctx.restore(); // end sphere clip

      // 8. Crisp sphere border ring
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(tokens.lineStrong, tokens.isDark ? 0.36 : 0.28);
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.restore();

      if (!document.hidden) {
        globeState.rafId = requestAnimationFrame(renderFrame);
      } else {
        globeState.rafId = 0;
      }
    }

    function startLoop() {
      if (globeState.rafId) return;
      globeState.lastTick = performance.now();
      globeState.rafId = requestAnimationFrame(renderFrame);
    }

    function hitTestProvince(localX, localY) {
      let best = null;
      let bestDist = 14;
      for (let i = globeState.projectedProvs.length - 1; i >= 0; i--) {
        const item = globeState.projectedProvs[i];
        const d = Math.hypot(item.sx - localX, item.sy - localY);
        if (d < bestDist) {
          bestDist = d;
          best = item;
        }
      }
      return best;
    }

    function getLocalCoords(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    // Pointer drag & click interactions
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      canvas.setPointerCapture(e.pointerId);
      globeState.isDragging = true;
      globeState.dragMoved = false;
      globeState.dragDistance = 0;
      globeState.targetLat = null;
      globeState.targetLng = null;
      globeState.targetZoom = null;
      globeState.velLng = 0;
      globeState.velLat = 0;
      globeState.lastPointerX = e.clientX;
      globeState.lastPointerY = e.clientY;
      stage.classList.add('is-dragging');
      tooltip.classList.remove('is-visible');
    });

    canvas.addEventListener('pointermove', (e) => {
      if (globeState.isDragging) {
        const dx = e.clientX - globeState.lastPointerX;
        const dy = e.clientY - globeState.lastPointerY;
        globeState.lastPointerX = e.clientX;
        globeState.lastPointerY = e.clientY;
        globeState.dragDistance += Math.hypot(dx, dy);
        if (globeState.dragDistance > 4) {
          globeState.dragMoved = true;
        }

        const sensitivity = 0.28 / globeState.zoom;
        const dLng = -dx * sensitivity;
        const dLat = dy * sensitivity;

        globeState.rotLng = wrapLng(globeState.rotLng + dLng);
        globeState.rotLat = clamp(globeState.rotLat + dLat, -82, 82);
        globeState.velLng = dLng * 0.45;
        globeState.velLat = dLat * 0.45;
        return;
      }

      const pos = getLocalCoords(e);
      const hit = hitTestProvince(pos.x, pos.y);
      if (hit) {
        globeState.hoverProv = hit.prov;
        globeState.hoverScreen = { sx: hit.sx, sy: hit.sy };
      } else {
        globeState.hoverProv = null;
        globeState.hoverScreen = null;
      }
      updateTooltip();
    });

    function endDrag(e) {
      if (!globeState.isDragging) return;
      globeState.isDragging = false;
      stage.classList.remove('is-dragging');
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}

      // Open dossier if user clicked without dragging
      if (!globeState.dragMoved) {
        const pos = getLocalCoords(e);
        const hit = hitTestProvince(pos.x, pos.y);
        if (hit && hit.prov && typeof api.openDossier === 'function') {
          api.openDossier(hit.prov.key);
        }
      }
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => {
      if (!globeState.isDragging) {
        globeState.hoverProv = null;
        globeState.hoverScreen = null;
        updateTooltip();
      }
    });

    // Control buttons
    btnSpin.addEventListener('click', () => {
      globeState.autoSpin = !globeState.autoSpin;
      btnSpin.classList.toggle('is-active', globeState.autoSpin);
      btnSpin.setAttribute('aria-pressed', String(globeState.autoSpin));
    });

    btnReset.addEventListener('click', () => {
      globeState.velLng = 0;
      globeState.velLat = 0;
      globeState.targetLat = ANATOLIA_FOCUS.lat;
      globeState.targetLng = ANATOLIA_FOCUS.lng;
      globeState.targetZoom = ANATOLIA_FOCUS.zoom;
      updateTelemetryText();
    });

    btnMeso.addEventListener('click', () => {
      globeState.highlightMeso = !globeState.highlightMeso;
      btnMeso.classList.toggle('is-active', globeState.highlightMeso);
      btnMeso.setAttribute('aria-pressed', String(globeState.highlightMeso));

      if (globeState.highlightMeso) {
        globeState.velLng = 0;
        globeState.velLat = 0;
        globeState.targetLat = MESOPOTAMIA_FOCUS.lat;
        globeState.targetLng = MESOPOTAMIA_FOCUS.lng;
        globeState.targetZoom = MESOPOTAMIA_FOCUS.zoom;
        // Pause auto-spin so Mezopotamya focus stays steady for inspection
        if (globeState.autoSpin) {
          globeState.autoSpin = false;
          btnSpin.classList.remove('is-active');
          btnSpin.setAttribute('aria-pressed', 'false');
        }
      } else {
        globeState.targetLat = ANATOLIA_FOCUS.lat;
        globeState.targetLng = ANATOLIA_FOCUS.lng;
        globeState.targetZoom = ANATOLIA_FOCUS.zoom;
      }
      updateTelemetryText();
    });

    btnZoomIn.addEventListener('click', () => {
      globeState.targetZoom = clamp((globeState.targetZoom || globeState.zoom) + 0.28, 0.85, 2.6);
      globeState.targetLat = globeState.targetLat != null ? globeState.targetLat : globeState.rotLat;
      globeState.targetLng = globeState.targetLng != null ? globeState.targetLng : globeState.rotLng;
      setTimeout(updateTelemetryText, 240);
    });

    btnZoomOut.addEventListener('click', () => {
      globeState.targetZoom = clamp((globeState.targetZoom || globeState.zoom) - 0.28, 0.85, 2.6);
      globeState.targetLat = globeState.targetLat != null ? globeState.targetLat : globeState.rotLat;
      globeState.targetLng = globeState.targetLng != null ? globeState.targetLng : globeState.rotLng;
      setTimeout(updateTelemetryText, 240);
    });

    // React to state updates (visited toggles), theme switches, and visibility changes
    window.addEventListener('anadolu:state-updated', updateTelemetryText);

    if (typeof MutationObserver !== 'undefined') {
      const themeObs = new MutationObserver(() => {
        globeState.tokens = readThemeTokens();
      });
      themeObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme']
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(stage);
    } else {
      window.addEventListener('resize', resizeCanvas);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) startLoop();
    });

    updateTelemetryText();
    resizeCanvas();
    startLoop();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaGlobe = { init };
})();
