/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi
   Archival Extension: Expedition Playback & 1600x1100 Cartographic Poster
   ========================================================================== */
(function () {
  'use strict';

  const POSTER_W = 1600;
  const POSTER_H = 1100;
  const BOUNDS = { minLng: 25.5, maxLng: 45.0, minLat: 35.6, maxLat: 42.4 };
  const STEP_MS = 900;

  const KEY_CITY_PLATES = new Set([
    1, 6, 7, 10, 16, 17, 21, 22, 25, 27, 31, 34, 35, 36, 38, 42, 47, 48, 50, 55, 57, 58, 61, 63, 65
  ]);

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function formatPlate(plate) {
    return String(Number(plate) || 0).padStart(2, '0');
  }

  function getVisitedStops(app) {
    const list = (app && app.state && Array.isArray(app.state.list)) ? app.state.list : [];
    return list
      .filter((p) => p && p.visited && Number.isFinite(p.lat) && Number.isFinite(p.lng))
      .slice()
      .sort((a, b) => (a.lng - b.lng) || (a.lat - b.lat));
  }

  function createButton(id, text) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    if (id) btn.id = id;
    btn.textContent = text;
    return btn;
  }

  function clearSvgHighlight() {
    const svg = document.querySelector('#svg-pane svg');
    if (!svg) return;
    svg.querySelectorAll('g[data-plakakodu].is-current').forEach((el) => {
      el.classList.remove('is-current');
    });
  }

  function highlightProvince(plate) {
    const svg = document.querySelector('#svg-pane svg');
    if (!svg) return;
    clearSvgHighlight();
    const padded = formatPlate(plate);
    const raw = String(Number(plate));
    const target =
      svg.querySelector('g[data-plakakodu="' + padded + '"]') ||
      svg.querySelector('g[data-plakakodu="' + raw + '"]');
    if (target) {
      target.classList.add('is-current');
    }
  }

  function panLeafletIfVisible(app, prov) {
    const leafletPane = document.getElementById('leaflet-pane');
    const map = app && app.state ? app.state.leafletMap : null;
    if (map && leafletPane && !leafletPane.hidden && Number.isFinite(prov.lat) && Number.isFinite(prov.lng)) {
      map.panTo([prov.lat, prov.lng], { animate: true });
    }
  }

  function projectToRect(lat, lng, rect) {
    const midLatRad = (((BOUNDS.minLat + BOUNDS.maxLat) / 2) * Math.PI) / 180;
    const cosLat = Math.cos(midLatRad);
    const spanX = (BOUNDS.maxLng - BOUNDS.minLng) * cosLat;
    const spanY = BOUNDS.maxLat - BOUNDS.minLat;
    const scale = Math.min(rect.w / spanX, rect.h / spanY);
    const drawnW = spanX * scale;
    const drawnH = spanY * scale;
    const offsetX = rect.x + (rect.w - drawnW) / 2;
    const offsetY = rect.y + (rect.h - drawnH) / 2;

    const x = offsetX + (lng - BOUNDS.minLng) * cosLat * scale;
    const y = offsetY + (BOUNDS.maxLat - lat) * scale;
    return { x, y };
  }

  function triggerPngDownload(canvas, filename) {
    const downloadUrl = (url, revoke) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        if (revoke) URL.revokeObjectURL(url);
      }, 250);
    };

    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          downloadUrl(URL.createObjectURL(blob), true);
        } else {
          downloadUrl(canvas.toDataURL('image/png'), false);
        }
      }, 'image/png');
      return;
    }
    downloadUrl(canvas.toDataURL('image/png'), false);
  }

  function boxesOverlap(a, b, pad) {
    return !(
      a.x + a.w + pad < b.x ||
      b.x + b.w + pad < a.x ||
      a.y + a.h + pad < b.y ||
      b.y + b.h + pad < a.y
    );
  }

  function drawArchivalPoster(app) {
    const state = (app && app.state) || {};
    const list = Array.isArray(state.list) ? state.list : [];
    const stats = state.stats || {};
    const monuments = Array.isArray(state.monuments) ? state.monuments : [];

    const canvas = document.createElement('canvas');
    canvas.width = POSTER_W;
    canvas.height = POSTER_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Archival paper base & 72px cartographic grid
    ctx.fillStyle = '#fbfaf4';
    ctx.fillRect(0, 0, POSTER_W, POSTER_H);

    ctx.strokeStyle = 'rgba(20, 20, 20, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 72; x < POSTER_W; x += 72) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, POSTER_H);
    }
    for (let y = 72; y < POSTER_H; y += 72) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(POSTER_W, y + 0.5);
    }
    ctx.stroke();

    // 2. Double archival border (#141414 + #d8d0c1)
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, POSTER_W - 56, POSTER_H - 56);

    ctx.strokeStyle = '#d8d0c1';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 40, POSTER_W - 80, POSTER_H - 80);

    // 3. Header typography
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#b84232';
    ctx.font = '700 14px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('KARTOGRAFİK SEFER POSTERİ', 76, 86);

    ctx.fillStyle = '#141414';
    ctx.font = '700 34px "Newsreader", Georgia, serif';
    ctx.fillText('ANADOLU SEYAHATNAMESİ — DİJİTAL SEYYAH ATLASI', 76, 130);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#6f685c';
    ctx.font = '600 13px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('35.6°–42.4° N  ·  25.5°–45.0° E  ·  81 İL ARŞİVİ', POSTER_W - 76, 126);
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#d8d0c1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(76, 152);
    ctx.lineTo(POSTER_W - 76, 152);
    ctx.stroke();

    // 4. Map viewport & subtle graticule
    const mapRect = { x: 90, y: 176, w: POSTER_W - 180, h: 684 };

    ctx.strokeStyle = 'rgba(20, 20, 20, 0.06)';
    ctx.lineWidth = 1;
    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#a89f90';

    [36, 38, 40, 42].forEach((lat) => {
      const pLeft = projectToRect(lat, BOUNDS.minLng, mapRect);
      const pRight = projectToRect(lat, BOUNDS.maxLng, mapRect);
      ctx.beginPath();
      ctx.moveTo(pLeft.x, pLeft.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.stroke();
      ctx.fillText(lat + '°N', pLeft.x - 34, pLeft.y + 4);
    });

    [28, 32, 36, 40, 44].forEach((lng) => {
      const pTop = projectToRect(BOUNDS.maxLat, lng, mapRect);
      const pBot = projectToRect(BOUNDS.minLat, lng, mapRect);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.stroke();
      ctx.fillText(lng + '°E', pTop.x - 12, pTop.y - 8);
    });

    // 5. Plot visited route segments (#b84232)
    const validProvinces = list.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    const visitedOrdered = validProvinces
      .filter((p) => p.visited)
      .slice()
      .sort((a, b) => (a.lng - b.lng) || (a.lat - b.lat));

    if (visitedOrdered.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#b84232';
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      visitedOrdered.forEach((p, idx) => {
        const pt = projectToRect(p.lat, p.lng, mapRect);
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 6. Plot pending dots (#a89f90) then visited dots (#3f6e5c)
    validProvinces
      .filter((p) => !p.visited)
      .forEach((p) => {
        const pt = projectToRect(p.lat, p.lng, mapRect);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#a89f90';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#fbfaf4';
        ctx.stroke();
      });

    visitedOrdered.forEach((p) => {
      const pt = projectToRect(p.lat, p.lng, mapRect);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#3f6e5c';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fbfaf4';
      ctx.stroke();
    });

    // 7. Key city labels with collision avoidance
    const labelCandidates = validProvinces
      .slice()
      .sort((a, b) => {
        const aKey = KEY_CITY_PLATES.has(Number(a.plate)) ? 1 : 0;
        const bKey = KEY_CITY_PLATES.has(Number(b.plate)) ? 1 : 0;
        if (aKey !== bKey) return bKey - aKey;
        return (b.visited ? 1 : 0) - (a.visited ? 1 : 0);
      });

    const placedBoxes = [];
    ctx.font = '600 12px "Plus Jakarta Sans", -apple-system, sans-serif';
    labelCandidates.forEach((p) => {
      if (!KEY_CITY_PLATES.has(Number(p.plate)) && !p.visited) return;
      const pt = projectToRect(p.lat, p.lng, mapRect);
      const label = String(p.name || '');
      const metrics = ctx.measureText(label);
      const box = {
        x: pt.x + 10,
        y: pt.y - 10,
        w: metrics.width + 6,
        h: 15
      };

      // Reserve the dot center too
      const dotClash = placedBoxes.some((b) => boxesOverlap(box, b, 4));
      if (dotClash) return;

      placedBoxes.push(box);
      ctx.fillStyle = 'rgba(251, 250, 244, 0.84)';
      ctx.fillRect(box.x - 2, box.y - 1, box.w, box.h);

      ctx.fillStyle = p.visited ? '#141414' : '#6f685c';
      ctx.fillText(label, box.x + 1, pt.y + 2);
    });

    // 8. Map legend strip above footer
    const legendY = 898;
    ctx.font = '600 13px "Plus Jakarta Sans", -apple-system, sans-serif';

    ctx.beginPath();
    ctx.arc(84, legendY - 4, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#3f6e5c';
    ctx.fill();
    ctx.fillStyle = '#3f3c36';
    ctx.fillText('Ziyaret Edilen İl', 98, legendY);

    ctx.beginPath();
    ctx.arc(248, legendY - 4, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#a89f90';
    ctx.fill();
    ctx.fillStyle = '#3f3c36';
    ctx.fillText('Keşif Bekleyen İl', 262, legendY);

    ctx.strokeStyle = '#b84232';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(410, legendY - 4);
    ctx.lineTo(438, legendY - 4);
    ctx.stroke();
    ctx.fillStyle = '#3f3c36';
    ctx.fillText('Sefer İzi (Batı → Doğu)', 446, legendY);

    // 9. Footer Metric Bar
    const footerTop = 928;
    const footerH = 104;
    const footerX = 76;
    const footerW = POSTER_W - 152;

    ctx.fillStyle = '#f3efe5';
    ctx.fillRect(footerX, footerTop, footerW, footerH);
    ctx.strokeStyle = '#d8d0c1';
    ctx.lineWidth = 1;
    ctx.strokeRect(footerX, footerTop, footerW, footerH);

    const visitedCount = list.filter((p) => p.visited).length || Number(stats.visited_cities || 0);
    const pct = stats.progress_pct != null ? stats.progress_pct : ((visitedCount / 81) * 100).toFixed(1);
    const km = Number(stats.estimated_km || 0).toLocaleString('tr-TR');
    const days = stats.days_on_road != null ? stats.days_on_road : visitedCount * 5;
    const photos = Number(stats.total_photos || 162) + monuments.length;

    const cells = [
      { label: 'ZİYARET EDİLEN', value: `${visitedCount}/81 İl` },
      { label: 'KEŞİF ORANI', value: `%${pct}` },
      { label: 'SEYAHAT İZİ', value: `${km} km` },
      { label: 'YOLCULUK SÜRESİ', value: `${days} Gün` },
      { label: 'ÖZGÜN ARŞİV', value: `${photos} Özgün Fotoğraf` }
    ];

    const colW = footerW / cells.length;
    cells.forEach((cell, i) => {
      const cx = footerX + i * colW;
      if (i > 0) {
        ctx.strokeStyle = '#d8d0c1';
        ctx.beginPath();
        ctx.moveTo(cx, footerTop + 16);
        ctx.lineTo(cx, footerTop + footerH - 16);
        ctx.stroke();
      }
      ctx.fillStyle = '#6f685c';
      ctx.font = '700 12px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(cell.label, cx + 24, footerTop + 38);

      ctx.fillStyle = '#141414';
      ctx.font = '700 24px "Newsreader", Georgia, serif';
      ctx.fillText(cell.value, cx + 24, footerTop + 76);
    });

    triggerPngDownload(canvas, 'anadolu-seyahatnamesi-poster.png');
  }

  function init(app) {
    if (!app || !app.state) return;

    const mapStageCard = document.querySelector('.map-stage-card');
    const mapStageBar = document.querySelector('.map-stage-bar');
    const mapTabs = document.querySelector('.map-stage-bar .map-tabs');
    if (!mapStageCard || !mapStageBar || !mapTabs) return;

    // 1. Append toolbar buttons cleanly
    let btnPlay = document.getElementById('ax-btn-play');
    if (!btnPlay) {
      btnPlay = createButton('ax-btn-play', '▶ Seferi Oynat');
      mapTabs.appendChild(btnPlay);
    }

    let btnPoster = document.getElementById('ax-btn-poster');
    if (!btnPoster) {
      btnPoster = createButton('ax-btn-poster', '🖼️ Harita Posteri İndir');
      mapTabs.appendChild(btnPoster);
    }

    // 2. Insert #ax-play-bar right after .map-stage-bar
    let playBar = document.getElementById('ax-play-bar');
    if (!playBar) {
      playBar = document.createElement('div');
      playBar.id = 'ax-play-bar';
      playBar.className = 'ax-play-bar';
      playBar.setAttribute('hidden', '');
      playBar.style.display = 'none';
      playBar.setAttribute('aria-live', 'polite');

      playBar.innerHTML =
        '<strong id="ax-play-caption"></strong>' +
        '<span id="ax-play-meta"></span>' +
        '<button type="button" class="btn" id="ax-play-pause">⏸ Duraklat</button>' +
        '<button type="button" class="btn" id="ax-play-stop">■ Durdur</button>';

      mapStageBar.insertAdjacentElement('afterend', playBar);
    }

    const captionEl = document.getElementById('ax-play-caption');
    const metaEl = document.getElementById('ax-play-meta');
    const pauseBtn = document.getElementById('ax-play-pause');
    const stopBtn = document.getElementById('ax-play-stop');

    const playback = {
      timer: null,
      stops: [],
      index: -1,
      cumulativeKm: 0,
      paused: false
    };

    function clearTimer() {
      if (playback.timer !== null) {
        clearInterval(playback.timer);
        playback.timer = null;
      }
    }

    function renderStep(idx) {
      const stop = playback.stops[idx];
      if (!stop) return;

      if (idx > 0) {
        playback.cumulativeKm += roadKm(playback.stops[idx - 1], stop);
      }

      highlightProvince(stop.plate);
      panLeafletIfVisible(app, stop);

      if (captionEl) {
        const regionLabel = stop.region ? ` (${stop.region})` : '';
        captionEl.innerHTML = `${esc(formatPlate(stop.plate))} · ${esc(stop.name)}${esc(regionLabel)}`;
      }
      if (metaEl) {
        const total = playback.stops.length;
        const doneSuffix = idx === total - 1 ? ' · Sefer Tamamlandı' : '';
        metaEl.textContent = `Durak ${idx + 1} / ${total} · ${playback.cumulativeKm.toLocaleString('tr-TR')} km${doneSuffix}`;
      }
    }

    function stopPlayback() {
      clearTimer();
      playback.stops = [];
      playback.index = -1;
      playback.cumulativeKm = 0;
      playback.paused = false;
      clearSvgHighlight();
      if (pauseBtn) {
        pauseBtn.textContent = '⏸ Duraklat';
        pauseBtn.disabled = false;
      }
      playBar.hidden = true;
      playBar.style.display = 'none';
      btnPlay.classList.remove('active');
    }

    function startTicker() {
      clearTimer();
      playback.timer = setInterval(() => {
        if (playback.paused) return;
        const nextIdx = playback.index + 1;
        if (nextIdx >= playback.stops.length) {
          clearTimer();
          btnPlay.classList.remove('active');
          if (pauseBtn) pauseBtn.disabled = true;
          return;
        }
        playback.index = nextIdx;
        renderStep(nextIdx);
        if (nextIdx >= playback.stops.length - 1) {
          clearTimer();
          btnPlay.classList.remove('active');
          if (pauseBtn) pauseBtn.disabled = true;
        }
      }, STEP_MS);
    }

    function startPlayback() {
      const stops = getVisitedStops(app);
      clearTimer();
      playback.stops = stops;
      playback.index = 0;
      playback.cumulativeKm = 0;
      playback.paused = false;

      if (!stops.length) {
        playBar.hidden = false;
        playBar.style.display = '';
        if (captionEl) captionEl.textContent = 'Ziyaret edilmiş il bulunamadı.';
        if (metaEl) metaEl.textContent = '0 / 0 Durak';
        if (pauseBtn) pauseBtn.disabled = true;
        return;
      }

      playBar.hidden = false;
      playBar.style.display = '';
      btnPlay.classList.add('active');
      if (pauseBtn) {
        pauseBtn.disabled = false;
        pauseBtn.textContent = '⏸ Duraklat';
      }

      renderStep(0);
      if (stops.length > 1) {
        startTicker();
      } else {
        btnPlay.classList.remove('active');
        if (pauseBtn) pauseBtn.disabled = true;
      }
    }

    btnPlay.addEventListener('click', startPlayback);

    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        if (!playback.stops.length || playback.index >= playback.stops.length - 1) return;
        playback.paused = !playback.paused;
        if (playback.paused) {
          clearTimer();
          pauseBtn.textContent = '▶ Devam Et';
        } else {
          pauseBtn.textContent = '⏸ Duraklat';
          startTicker();
        }
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener('click', stopPlayback);
    }

    btnPoster.addEventListener('click', () => {
      drawArchivalPoster(app);
    });
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.playbackPoster = { init };
})();
