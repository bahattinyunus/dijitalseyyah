/* ==========================================================================
   Dijital Seyyah — Anadolu 81 İl Takımyıldızı · Gökyüzü Kartografyası
   Maps all 81 provinces onto a deep midnight observatory sky canvas using
   real geographic coordinates (lng: 25.6..44.9, lat: 35.8..42.2).
   ========================================================================== */
(function () {
  'use strict';

  const LNG_MIN = 25.6;
  const LNG_MAX = 44.9;
  const LAT_MIN = 35.8;
  const LAT_MAX = 42.2;
  const CANVAS_HEIGHT = 360;
  const COS_MID_LAT = Math.cos((39 * Math.PI) / 180);

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectStyles() {
    if (document.getElementById('uto-sky-styles')) return;
    const style = document.createElement('style');
    style.id = 'uto-sky-styles';
    style.textContent = `
      .uto-card {
        background: var(--surface, #ffffff);
        border: 1px solid var(--line, #d8d0c1);
        border-radius: 10px;
        margin-top: 22px;
        margin-bottom: 18px;
        overflow: hidden;
        color: var(--ink, #141414);
        font-family: var(--sans, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif);
        transition: border-color 0.2s ease, background-color 0.2s ease;
      }
      .uto-sky-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px 16px;
        padding: 16px 20px;
        background: var(--paper-warm, #f3efe5);
        border-bottom: 1px solid var(--line, #d8d0c1);
      }
      .uto-card.is-collapsed .uto-sky-header {
        border-bottom-color: transparent;
      }
      .uto-sky-heading {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 220px;
      }
      .uto-sky-eyebrow {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--gold, #9b7832);
      }
      .uto-sky-title {
        margin: 0;
        font-family: var(--serif, Georgia, serif);
        font-size: 19px;
        font-weight: 600;
        line-height: 1.25;
        color: var(--ink, #141414);
        letter-spacing: -0.01em;
      }
      .uto-sky-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .uto-sky-btn {
        appearance: none;
        border: 1px solid var(--line, #d8d0c1);
        background: var(--surface, #ffffff);
        color: var(--ink-soft, #3f3c36);
        font-family: var(--sans, sans-serif);
        font-size: 12px;
        font-weight: 600;
        line-height: 1;
        padding: 8px 12px;
        border-radius: 6px;
        cursor: pointer;
        transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
      }
      .uto-sky-btn:hover {
        border-color: var(--line-strong, #1c1b18);
        color: var(--ink, #141414);
      }
      .uto-sky-btn.is-active {
        background: var(--ink, #141414);
        color: var(--paper, #fbfaf4);
        border-color: var(--ink, #141414);
      }
      .uto-sky-btn-collapse {
        padding: 8px 10px;
        color: var(--muted, #6f685c);
      }
      .uto-sky-body {
        display: block;
      }
      .uto-card.is-collapsed .uto-sky-body {
        display: none;
      }
      .uto-sky-stage {
        position: relative;
        width: 100%;
        height: 360px;
        background: #0c111b;
        overflow: hidden;
      }
      .uto-sky-canvas {
        display: block;
        width: 100%;
        height: 360px;
        cursor: default;
      }
      .uto-sky-tooltip {
        position: absolute;
        top: 0;
        left: 0;
        pointer-events: none;
        opacity: 0;
        transform: translate(-50%, calc(-100% - 12px));
        background: rgba(12, 17, 27, 0.94);
        color: #f2efe9;
        border: 1px solid rgba(210, 168, 85, 0.55);
        border-radius: 6px;
        padding: 6px 10px;
        font-size: 12px;
        font-weight: 500;
        letter-spacing: 0.01em;
        white-space: nowrap;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
        transition: opacity 0.12s ease;
        z-index: 4;
      }
      .uto-sky-tooltip.is-visible {
        opacity: 1;
      }
      .uto-sky-tooltip-dot {
        display: inline-block;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        margin-right: 6px;
        vertical-align: middle;
      }
      .uto-sky-tooltip-dot.is-visited {
        background: #d2a855;
        box-shadow: 0 0 6px rgba(210, 168, 85, 0.85);
      }
      .uto-sky-tooltip-dot.is-pending {
        background: #7d8ba1;
      }
      .uto-sky-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px 18px;
        padding: 11px 20px;
        background: var(--paper, #fbfaf4);
        border-top: 1px solid var(--line, #d8d0c1);
        font-size: 12px;
        color: var(--muted, #6f685c);
      }
      .uto-sky-legend {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 14px;
      }
      .uto-sky-legend-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: var(--ink-soft, #3f3c36);
        font-weight: 500;
      }
      .uto-sky-swatch {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        display: inline-block;
      }
      .uto-sky-swatch-gold {
        background: #d2a855;
        box-shadow: 0 0 0 3px rgba(210, 168, 85, 0.22);
      }
      .uto-sky-swatch-slate {
        background: #7d8ba1;
        box-shadow: 0 0 0 3px rgba(125, 139, 161, 0.2);
      }
      .uto-sky-swatch-line {
        width: 16px;
        height: 2px;
        border-radius: 1px;
        background: #d2a855;
      }
      .uto-sky-meta {
        font-size: 11px;
        letter-spacing: 0.03em;
        color: var(--muted, #6f685c);
      }
      @media (max-width: 680px) {
        .uto-sky-header {
          padding: 14px 14px;
        }
        .uto-sky-title {
          font-size: 17px;
        }
        .uto-sky-footer {
          padding: 10px 14px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function createSeededStars(count) {
    const stars = [];
    let seed = 1071081;
    function nextRand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < count; i += 1) {
      stars.push({
        nx: nextRand(),
        ny: nextRand(),
        r: 0.45 + nextRand() * 1.15,
        baseAlpha: 0.14 + nextRand() * 0.42,
        phase: nextRand() * Math.PI * 2,
        speed: 0.5 + nextRand() * 1.2
      });
    }
    return stars;
  }

  function formatPlate(plate) {
    const n = Number(plate);
    if (!Number.isFinite(n)) return String(plate || '');
    return n < 10 ? '0' + n : String(n);
  }

  function init(api) {
    if (!api || !api.state || !Array.isArray(api.state.list) || !api.state.list.length) return;
    const atlas = document.getElementById('personal-journey') || document.getElementById('atlas');
    if (!atlas || document.getElementById('utopia-celestial-card')) return;

    injectStyles();

    let mode = 'all'; // 'all' | 'visited'
    let showLines = true;
    let isCollapsed = false;
    let hoveredKey = null;
    let rafId = null;
    let canvasWidth = 0;
    let dpr = 1;
    let projectedPoints = [];

    const bgStars = createSeededStars(170);
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const card = document.createElement('section');
    card.id = 'utopia-celestial-card';
    card.className = 'uto-card uto-sky-card';
    card.setAttribute('aria-label', 'Anadolu 81 İl Takımyıldızı Gökyüzü Kartografyası');

    const visitedCountInit = api.state.list.filter((p) => Boolean(p.visited)).length;

    card.innerHTML = `
      <header class="uto-sky-header">
        <div class="uto-sky-heading">
          <span class="uto-sky-eyebrow">GÖKYÜZÜ KARTOGRAFYASI · KOORDİNAT ARŞİVİ</span>
          <h2 class="uto-sky-title">Anadolu 81 İl Takımyıldızı · Gökyüzü Kartografyası</h2>
        </div>
        <div class="uto-sky-controls" role="toolbar" aria-label="Takımyıldızı kontrolleri">
          <button type="button" class="uto-sky-btn is-active" data-uto-mode="all" aria-pressed="true">Tüm 81 Yıldız</button>
          <button type="button" class="uto-sky-btn" data-uto-mode="visited" aria-pressed="false">Sadece Gezilenler (${esc(visitedCountInit)})</button>
          <button type="button" class="uto-sky-btn is-active" data-uto-lines="toggle" aria-pressed="true">Bağlantı Çizgileri</button>
          <button type="button" class="uto-sky-btn uto-sky-btn-collapse" data-uto-collapse="toggle" aria-expanded="true" title="Kartı daralt veya genişlet">Daralt</button>
        </div>
      </header>
      <div class="uto-sky-body">
        <div class="uto-sky-stage">
          <canvas class="uto-sky-canvas" aria-label="Anadolu 81 il gökyüzü haritası"></canvas>
          <div class="uto-sky-tooltip" role="status" aria-live="polite"></div>
        </div>
        <footer class="uto-sky-footer">
          <div class="uto-sky-legend">
            <span class="uto-sky-legend-item"><span class="uto-sky-swatch uto-sky-swatch-gold" aria-hidden="true"></span>Gezilen İller (<span data-uto-visited-count>${esc(visitedCountInit)}</span>)</span>
            <span class="uto-sky-legend-item"><span class="uto-sky-swatch uto-sky-swatch-slate" aria-hidden="true"></span>Bekleyen İller (<span data-uto-pending-count>${esc(api.state.list.length - visitedCountInit)}</span>)</span>
            <span class="uto-sky-legend-item"><span class="uto-sky-swatch-line" aria-hidden="true"></span>Batıdan Doğuya Güzergâh</span>
          </div>
          <span class="uto-sky-meta">İzdüşüm: 25.6°D–44.9°D · 35.8°K–42.2°K · İl dosyası için yıldıza tıklayın</span>
        </footer>
      </div>
    `;

    if (atlas.id === 'personal-journey') {
      atlas.appendChild(card);
    } else {
      const banner = document.getElementById('comm-home-banner');
      if (banner && banner.parentNode === atlas) {
        atlas.insertBefore(card, banner);
      } else {
        atlas.appendChild(card);
      }
    }

    const canvas = card.querySelector('.uto-sky-canvas');
    const stage = card.querySelector('.uto-sky-stage');
    const tooltip = card.querySelector('.uto-sky-tooltip');
    const btnAll = card.querySelector('[data-uto-mode="all"]');
    const btnVisited = card.querySelector('[data-uto-mode="visited"]');
    const btnLines = card.querySelector('[data-uto-lines="toggle"]');
    const btnCollapse = card.querySelector('[data-uto-collapse="toggle"]');
    const visitedSpan = card.querySelector('[data-uto-visited-count]');
    const pendingSpan = card.querySelector('[data-uto-pending-count]');
    const ctx = canvas.getContext('2d');

    function getProvinces() {
      return api.state.list.filter(
        (p) => p && Number.isFinite(Number(p.lng)) && Number.isFinite(Number(p.lat))
      );
    }

    function syncCounts() {
      const list = getProvinces();
      const visited = list.filter((p) => Boolean(p.visited)).length;
      const pending = Math.max(0, list.length - visited);
      if (btnVisited) btnVisited.textContent = 'Sadece Gezilenler (' + visited + ')';
      if (visitedSpan) visitedSpan.textContent = String(visited);
      if (pendingSpan) pendingSpan.textContent = String(pending);
    }

    function computeProjection(width, height) {
      const padX = Math.max(24, Math.min(48, width * 0.045));
      const padTop = 34;
      const padBottom = 38;
      const drawW = Math.max(120, width - padX * 2);
      const drawH = Math.max(100, height - padTop - padBottom);

      const geoW = (LNG_MAX - LNG_MIN) * COS_MID_LAT;
      const geoH = LAT_MAX - LAT_MIN;
      const scale = Math.min(drawW / geoW, drawH / geoH);
      const mapW = geoW * scale;
      const mapH = geoH * scale;
      const offsetX = (width - mapW) / 2;
      const offsetY = padTop + (drawH - mapH) / 2;

      return {
        scale,
        offsetX,
        offsetY,
        mapW,
        mapH,
        project(lng, lat) {
          return {
            x: offsetX + (lng - LNG_MIN) * COS_MID_LAT * scale,
            y: offsetY + (LAT_MAX - lat) * scale
          };
        }
      };
    }

    function resizeCanvas() {
      if (!stage || !canvas) return;
      const rect = stage.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width || card.clientWidth || 760));
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvasWidth = w;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(CANVAS_HEIGHT * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = CANVAS_HEIGHT + 'px';
    }

    function drawFrame(nowMs) {
      if (!ctx || isCollapsed) return;
      if (!canvasWidth) resizeCanvas();

      const w = canvasWidth;
      const h = CANVAS_HEIGHT;
      const t = (nowMs || 0) * 0.001;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Deep midnight observatory radial gradient (#0c111b)
      const skyGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.44,
        Math.min(w, h) * 0.08,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      skyGrad.addColorStop(0, '#162033');
      skyGrad.addColorStop(0.52, '#0c111b');
      skyGrad.addColorStop(1, '#070a12');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      const proj = computeProjection(w, h);

      // 2. Subtle observatory astrolabe arcs & coordinate graticule
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 139, 161, 0.11)';
      ctx.lineWidth = 0.8;
      for (let lat = 36; lat <= 42; lat += 2) {
        const pLeft = proj.project(LNG_MIN, lat);
        const pRight = proj.project(LNG_MAX, lat);
        ctx.beginPath();
        ctx.moveTo(pLeft.x, pLeft.y);
        ctx.lineTo(pRight.x, pRight.y);
        ctx.stroke();
      }
      for (let lng = 26; lng <= 44; lng += 3) {
        const pTop = proj.project(lng, LAT_MAX);
        const pBot = proj.project(lng, LAT_MIN);
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.stroke();
      }

      // Faint celestial horizon ring
      ctx.strokeStyle = 'rgba(210, 168, 85, 0.08)';
      ctx.beginPath();
      ctx.ellipse(
        w * 0.5,
        h * 0.5,
        proj.mapW * 0.56,
        proj.mapH * 0.76,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();

      // 3. Subtle background starfield
      for (let i = 0; i < bgStars.length; i += 1) {
        const s = bgStars[i];
        const twinkle = reducedMotion ? 1 : 0.7 + 0.3 * Math.sin(t * s.speed + s.phase);
        ctx.fillStyle = 'rgba(220, 229, 244, ' + (s.baseAlpha * twinkle).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(s.nx * w, s.ny * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Project all 81 provinces
      const list = getProvinces();
      const points = [];
      const visitedPoints = [];
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i];
        const lng = Number(p.lng);
        const lat = Number(p.lat);
        const xy = proj.project(lng, lat);
        const item = {
          province: p,
          x: xy.x,
          y: xy.y,
          lng,
          lat,
          visited: Boolean(p.visited)
        };
        points.push(item);
        if (item.visited) visitedPoints.push(item);
      }

      // 5. Golden constellation lines connecting visited provinces west-to-east
      if (showLines && visitedPoints.length > 1) {
        const sorted = visitedPoints.slice().sort((a, b) => {
          if (a.lng !== b.lng) return a.lng - b.lng;
          return Number(a.province.plate) - Number(b.province.plate);
        });

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Soft golden aura pass
        ctx.strokeStyle = 'rgba(210, 168, 85, 0.16)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(sorted[0].x, sorted[0].y);
        for (let i = 1; i < sorted.length; i += 1) {
          ctx.lineTo(sorted[i].x, sorted[i].y);
        }
        ctx.stroke();

        // Crisp constellation filament
        ctx.strokeStyle = 'rgba(210, 168, 85, 0.58)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sorted[0].x, sorted[0].y);
        for (let i = 1; i < sorted.length; i += 1) {
          ctx.lineTo(sorted[i].x, sorted[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 6. Draw visible province stars
      const visiblePoints = [];
      for (let i = 0; i < points.length; i += 1) {
        const pt = points[i];
        if (mode === 'visited' && !pt.visited) continue;
        visiblePoints.push(pt);
      }
      projectedPoints = visiblePoints;

      // Draw pending stars first, then visited stars on top
      for (let pass = 0; pass < 2; pass += 1) {
        const drawVisitedPass = pass === 1;
        for (let i = 0; i < visiblePoints.length; i += 1) {
          const pt = visiblePoints[i];
          if (pt.visited !== drawVisitedPass) continue;

          const isHovered = hoveredKey === pt.province.key;
          const plateNum = Number(pt.province.plate) || i;

          if (pt.visited) {
            const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.1 + plateNum * 0.45);
            const haloR = (isHovered ? 17 : 10.5) + pulse * 3.5;

            const halo = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, haloR);
            halo.addColorStop(0, isHovered ? 'rgba(245, 214, 140, 0.72)' : 'rgba(210, 168, 85, 0.46)');
            halo.addColorStop(0.5, 'rgba(210, 168, 85, 0.14)');
            halo.addColorStop(1, 'rgba(210, 168, 85, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, haloR, 0, Math.PI * 2);
            ctx.fill();

            if (isHovered) {
              ctx.strokeStyle = 'rgba(244, 219, 157, 0.9)';
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 9.5, 0, Math.PI * 2);
              ctx.stroke();
            }

            const coreR = isHovered ? 4.8 : 3.4;
            ctx.fillStyle = '#d2a855';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, coreR, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fff3d6';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, coreR * 0.48, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const haloR = isHovered ? 12 : 6.5;
            const halo = ctx.createRadialGradient(pt.x, pt.y, 0.4, pt.x, pt.y, haloR);
            halo.addColorStop(0, isHovered ? 'rgba(179, 194, 218, 0.58)' : 'rgba(125, 139, 161, 0.28)');
            halo.addColorStop(1, 'rgba(125, 139, 161, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, haloR, 0, Math.PI * 2);
            ctx.fill();

            if (isHovered) {
              ctx.strokeStyle = 'rgba(195, 209, 230, 0.85)';
              ctx.lineWidth = 1.15;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 8.2, 0, Math.PI * 2);
              ctx.stroke();
            }

            const coreR = isHovered ? 3.9 : 2.5;
            ctx.fillStyle = isHovered ? '#b7c6dc' : '#7d8ba1';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, coreR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 7. Subtle sky coordinate annotation
      ctx.fillStyle = 'rgba(125, 139, 161, 0.52)';
      ctx.font = '500 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('25.6°D · Batı Ufku', 14, h - 12);
      ctx.textAlign = 'right';
      ctx.fillText('44.9°D · Doğu Ufku', w - 14, h - 12);

      ctx.restore();
    }

    function updateTooltip(hit) {
      if (!tooltip) return;
      if (!hit) {
        tooltip.classList.remove('is-visible');
        return;
      }
      const p = hit.province;
      const statusText = hit.visited ? 'Gezildi' : 'Beklemede';
      const dotCls = hit.visited ? 'is-visited' : 'is-pending';
      tooltip.innerHTML =
        '<span class="uto-sky-tooltip-dot ' +
        dotCls +
        '" aria-hidden="true"></span>' +
        esc(formatPlate(p.plate) + ' · ' + p.name + ' · ' + statusText);

      const clampedX = Math.max(76, Math.min(canvasWidth - 76, hit.x));
      const clampedY = Math.max(42, hit.y);
      tooltip.style.left = clampedX + 'px';
      tooltip.style.top = clampedY + 'px';
      tooltip.classList.add('is-visible');
    }

    function findHit(x, y) {
      let best = null;
      let bestDist = 14;
      for (let i = 0; i < projectedPoints.length; i += 1) {
        const pt = projectedPoints[i];
        const dx = pt.x - x;
        const dy = pt.y - y;
        const d = Math.hypot(dx, dy);
        // Prefer visited stars slightly when overlapping
        const threshold = pt.visited ? 14 : 12;
        if (d <= threshold && (d < bestDist || (best && !best.visited && pt.visited && d <= bestDist + 2))) {
          best = pt;
          bestDist = d;
        }
      }
      return best;
    }

    function handlePointerMove(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const hit = findHit(x, y);
      const nextKey = hit ? hit.province.key : null;
      if (nextKey !== hoveredKey) {
        hoveredKey = nextKey;
        canvas.style.cursor = hit ? 'pointer' : 'default';
        if (reducedMotion) drawFrame(performance.now());
      }
      updateTooltip(hit);
    }

    function startLoop() {
      if (reducedMotion || isCollapsed || document.hidden) {
        if (!isCollapsed) drawFrame(performance.now());
        return;
      }
      if (rafId !== null) return;
      const tick = (now) => {
        if (isCollapsed || document.hidden) {
          rafId = null;
          return;
        }
        drawFrame(now);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function requestDraw() {
      if (isCollapsed) return;
      if (reducedMotion || rafId === null) {
        drawFrame(performance.now());
      }
    }

    // Event wiring
    canvas.addEventListener('mousemove', (e) => {
      handlePointerMove(e.clientX, e.clientY);
    });

    canvas.addEventListener('mouseleave', () => {
      if (hoveredKey !== null) {
        hoveredKey = null;
        canvas.style.cursor = 'default';
        if (reducedMotion) drawFrame(performance.now());
      }
      updateTooltip(null);
    });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const hit = findHit(e.clientX - rect.left, e.clientY - rect.top);
      if (hit && typeof api.openDossier === 'function') {
        api.openDossier(hit.province.key);
      }
    });

    if (btnAll) {
      btnAll.addEventListener('click', () => {
        mode = 'all';
        btnAll.classList.add('is-active');
        btnAll.setAttribute('aria-pressed', 'true');
        if (btnVisited) {
          btnVisited.classList.remove('is-active');
          btnVisited.setAttribute('aria-pressed', 'false');
        }
        hoveredKey = null;
        canvas.style.cursor = 'default';
        updateTooltip(null);
        requestDraw();
      });
    }

    if (btnVisited) {
      btnVisited.addEventListener('click', () => {
        mode = 'visited';
        btnVisited.classList.add('is-active');
        btnVisited.setAttribute('aria-pressed', 'true');
        if (btnAll) {
          btnAll.classList.remove('is-active');
          btnAll.setAttribute('aria-pressed', 'false');
        }
        hoveredKey = null;
        canvas.style.cursor = 'default';
        updateTooltip(null);
        requestDraw();
      });
    }

    if (btnLines) {
      btnLines.addEventListener('click', () => {
        showLines = !showLines;
        btnLines.classList.toggle('is-active', showLines);
        btnLines.setAttribute('aria-pressed', showLines ? 'true' : 'false');
        requestDraw();
      });
    }

    if (btnCollapse) {
      btnCollapse.addEventListener('click', () => {
        isCollapsed = !isCollapsed;
        card.classList.toggle('is-collapsed', isCollapsed);
        btnCollapse.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
        btnCollapse.textContent = isCollapsed ? 'Genişlet' : 'Daralt';
        if (isCollapsed) {
          stopLoop();
          updateTooltip(null);
        } else {
          resizeCanvas();
          startLoop();
        }
      });
    }

    window.addEventListener('noble:wing-changed', () => {
      if (!isCollapsed && !card.classList.contains('is-wing-hidden')) {
        resizeCanvas();
        drawFrame(performance.now());
      }
    });

    window.addEventListener('resize', () => {
      if (!isCollapsed && !card.classList.contains('is-wing-hidden')) {
        resizeCanvas();
        requestDraw();
      }
    });

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        if (!isCollapsed && !card.classList.contains('is-wing-hidden')) {
          resizeCanvas();
          requestDraw();
        }
      });
      ro.observe(stage);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopLoop();
      } else if (!isCollapsed) {
        startLoop();
      }
    });

    // Synchronize if visit state changes dynamically
    if (typeof api.recalculateAndRender === 'function' && !api._utoSkyRecalcWrapped) {
      api._utoSkyRecalcWrapped = true;
      const origRecalc = api.recalculateAndRender;
      api.recalculateAndRender = function () {
        const res = origRecalc.apply(this, arguments);
        syncCounts();
        requestDraw();
        return res;
      };
    }

    resizeCanvas();
    startLoop();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaCelestialSky = { init };
})();
