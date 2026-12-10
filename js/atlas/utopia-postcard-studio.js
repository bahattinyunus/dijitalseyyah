/* ==========================================================================
   Dijital Seyyah — Anadolu Kartpostal & Sergi Afişi Atölyesi
   Mounts #utopia-postcard-card at the bottom of #passport (Fasıl VI).
   - 81-province archival selector (01 · Adana .. 81 · Düzce)
   - 3 institutional design templates: Arşiv Kağıdı, Gece Mürekkebi, Selçuklu Altın
   - Custom dedication / quote editor (defaults to province quote)
   - Live 540×675 Canvas preview + 1080×1350 HD PNG export
   ========================================================================== */
(function () {
  'use strict';

  const PREVIEW_W = 540;
  const PREVIEW_H = 675;
  const EXPORT_W = 1080;
  const EXPORT_H = 1350;

  const TEMPLATES = {
    archive: {
      id: 'archive',
      label: 'Arşiv Kağıdı',
      desc: 'Fildişi parşömen, kartografik ızgara ve müze çerçevesi',
      bg: '#fbfaf4',
      bgInner: '#f3efe5',
      grid: 'rgba(20, 20, 20, 0.036)',
      frameOuter: '#141414',
      frameInner: '#9b7832',
      matBg: '#ffffff',
      matBorder: '#d8d0c1',
      ink: '#141414',
      inkSoft: '#3f3c36',
      muted: '#6f685c',
      accent: '#b84232',
      gold: '#9b7832',
      visitedColor: '#3f6e5c',
      badgeBg: '#fbfaf4',
      scrimTop: 'rgba(20, 20, 20, 0.04)',
      scrimBottom: 'rgba(20, 20, 20, 0.28)',
      photoOverlay: null,
      swatch: 'linear-gradient(135deg, #fbfaf4 0%, #f3efe5 65%, #b84232 100%)'
    },
    night: {
      id: 'night',
      label: 'Gece Mürekkebi',
      desc: 'Koyu mürekkep zemini, varak altın hatlar ve gece sergisi',
      bg: '#12151b',
      bgInner: '#181c24',
      grid: 'rgba(210, 168, 85, 0.045)',
      frameOuter: '#d2a855',
      frameInner: '#363d4b',
      matBg: '#1b2029',
      matBorder: '#434b5c',
      ink: '#f2efe9',
      inkSoft: '#d7d1c5',
      muted: '#9b9487',
      accent: '#e06c5c',
      gold: '#d2a855',
      visitedColor: '#58a683',
      badgeBg: '#12151b',
      scrimTop: 'rgba(12, 14, 18, 0.12)',
      scrimBottom: 'rgba(12, 14, 18, 0.42)',
      photoOverlay: 'rgba(14, 18, 26, 0.08)',
      swatch: 'linear-gradient(135deg, #12151b 0%, #1b2029 65%, #d2a855 100%)'
    },
    seljuk: {
      id: 'seljuk',
      label: 'Selçuklu Altın',
      desc: 'Sekiz köşeli Selçuklu yıldızı, sıcak varak ve tezhip bordürü',
      bg: '#f5ecda',
      bgInner: '#ede0c6',
      grid: 'rgba(122, 91, 33, 0.048)',
      frameOuter: '#7a5b21',
      frameInner: '#9b7832',
      matBg: '#fbf6ea',
      matBorder: '#c6ad79',
      ink: '#1e1710',
      inkSoft: '#3a2f22',
      muted: '#6e5d46',
      accent: '#9c3628',
      gold: '#9b7832',
      visitedColor: '#355f4f',
      badgeBg: '#fbf6ea',
      scrimTop: 'rgba(60, 42, 14, 0.05)',
      scrimBottom: 'rgba(42, 28, 10, 0.30)',
      photoOverlay: 'rgba(155, 120, 50, 0.09)',
      swatch: 'linear-gradient(135deg, #f5ecda 0%, #d9be87 60%, #7a5b21 100%)'
    }
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectStyles() {
    if (document.getElementById('uto-postcard-styles')) return;
    const style = document.createElement('style');
    style.id = 'uto-postcard-styles';
    style.textContent = `
      .uto-card.uto-post-card {
        margin-top: 28px;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 10px;
        padding: 24px;
        box-shadow: 0 10px 30px rgba(20, 20, 20, 0.04);
      }
      .uto-post-head {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 14px;
        padding-bottom: 18px;
        border-bottom: 1px solid var(--line);
        margin-bottom: 22px;
      }
      .uto-post-eyebrow {
        font-family: var(--sans);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--red);
        margin-bottom: 6px;
      }
      .uto-post-title {
        font-family: var(--serif);
        font-size: clamp(1.32rem, 2.2vw, 1.75rem);
        font-weight: 700;
        line-height: 1.18;
        color: var(--ink);
      }
      .uto-post-sub {
        font-size: 0.88rem;
        color: var(--muted);
        max-width: 52ch;
        margin-top: 6px;
        line-height: 1.5;
      }
      .uto-post-head-meta {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .uto-post-spec {
        font-size: 0.74rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--gold);
        background: var(--paper-warm);
        border: 1px solid var(--line);
        padding: 6px 11px;
        border-radius: 999px;
      }
      .uto-post-grid {
        display: grid;
        grid-template-columns: minmax(290px, 1fr) minmax(300px, 460px);
        gap: 28px;
        align-items: start;
      }
      .uto-post-controls {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .uto-post-field {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .uto-post-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .uto-post-label {
        font-family: var(--sans);
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        color: var(--ink-soft);
      }
      .uto-post-hint {
        font-size: 0.76rem;
        color: var(--muted);
      }
      .uto-post-select,
      .uto-post-textarea {
        width: 100%;
        background: var(--paper);
        color: var(--ink);
        border: 1px solid var(--line);
        border-radius: 7px;
        padding: 10px 12px;
        font-family: var(--sans);
        font-size: 0.92rem;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
      }
      .uto-post-textarea {
        font-family: var(--serif);
        font-size: 0.98rem;
        line-height: 1.5;
        resize: vertical;
        min-height: 98px;
      }
      .uto-post-select:focus,
      .uto-post-textarea:focus {
        outline: none;
        border-color: var(--gold);
        box-shadow: 0 0 0 3px rgba(155, 120, 50, 0.14);
      }
      .uto-post-templates {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }
      .uto-post-tpl-btn {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 7px;
        text-align: left;
        padding: 11px 12px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--paper);
        color: var(--ink);
        cursor: pointer;
        transition: border-color 0.18s ease, transform 0.18s ease, background 0.18s ease;
      }
      .uto-post-tpl-btn:hover {
        border-color: var(--gold);
        transform: translateY(-1px);
      }
      .uto-post-tpl-btn.is-active {
        border-color: var(--line-strong);
        background: var(--paper-warm);
        box-shadow: inset 0 0 0 1px var(--line-strong);
      }
      .uto-post-tpl-swatch {
        width: 100%;
        height: 18px;
        border-radius: 4px;
        border: 1px solid var(--line);
      }
      .uto-post-tpl-name {
        font-size: 0.82rem;
        font-weight: 700;
        color: var(--ink);
      }
      .uto-post-tpl-desc {
        font-size: 0.72rem;
        line-height: 1.35;
        color: var(--muted);
      }
      .uto-post-city-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 12px 14px;
        background: var(--paper-warm);
        border: 1px solid var(--line);
        border-radius: 8px;
        align-items: center;
        justify-content: space-between;
      }
      .uto-post-city-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .uto-post-chip {
        font-size: 0.74rem;
        font-weight: 600;
        color: var(--ink-soft);
        background: var(--surface);
        border: 1px solid var(--line);
        padding: 4px 9px;
        border-radius: 999px;
      }
      .uto-post-chip.is-visited {
        color: var(--green);
        border-color: var(--green);
      }
      .uto-post-link-btn {
        background: transparent;
        border: 1px solid var(--line);
        color: var(--ink);
        font-size: 0.76rem;
        font-weight: 700;
        padding: 6px 11px;
        border-radius: 6px;
        cursor: pointer;
        transition: border-color 0.16s ease, color 0.16s ease;
      }
      .uto-post-link-btn:hover {
        border-color: var(--red);
        color: var(--red);
      }
      .uto-post-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
        padding-top: 4px;
      }
      .uto-post-dl-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        background: var(--red);
        color: #ffffff;
        border: 1px solid var(--red);
        border-radius: 7px;
        padding: 12px 18px;
        font-family: var(--sans);
        font-size: 0.88rem;
        font-weight: 700;
        letter-spacing: 0.02em;
        cursor: pointer;
        transition: opacity 0.16s ease, transform 0.16s ease;
      }
      .uto-post-dl-btn:hover {
        opacity: 0.92;
        transform: translateY(-1px);
      }
      .uto-post-dl-btn:disabled {
        opacity: 0.6;
        cursor: wait;
        transform: none;
      }
      .uto-post-reset-btn {
        background: var(--paper);
        color: var(--ink-soft);
        border: 1px solid var(--line);
        border-radius: 7px;
        padding: 11px 14px;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
      }
      .uto-post-reset-btn:hover {
        border-color: var(--line-strong);
        color: var(--ink);
      }
      .uto-post-status {
        font-size: 0.78rem;
        color: var(--muted);
        min-height: 1.2em;
      }
      .uto-post-preview-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        background: var(--paper-warm);
        border: 1px solid var(--line);
        border-radius: 10px;
        padding: 18px;
      }
      .uto-post-canvas {
        display: block;
        width: 100%;
        max-width: 420px;
        height: auto;
        aspect-ratio: 4 / 5;
        border-radius: 4px;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.14);
        background: var(--paper);
      }
      .uto-post-caption {
        font-size: 0.74rem;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--muted);
        text-align: center;
      }
      @media (max-width: 900px) {
        .uto-post-grid {
          grid-template-columns: 1fr;
        }
        .uto-post-preview-wrap {
          order: -1;
        }
      }
      @media (max-width: 560px) {
        .uto-card.uto-post-card {
          padding: 16px;
        }
        .uto-post-templates {
          grid-template-columns: 1fr;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function defaultProvinceQuote(p) {
    if (!p) return '';
    const q = (p.custom_quote || p.quote || '').trim();
    if (q) return q;
    const region = (p.region || 'Anadolu').replace(/\s+Bölgesi$/i, '');
    return `${p.name}, ${region} coğrafyasının kadim duraklarından biri olarak Anadolu hafızasında yerini korur.`;
  }

  function formatCoords(p) {
    const lat = Number(p && p.lat);
    const lng = Number(p && p.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
      return 'ANADOLU ENLEMİ';
    }
    return `${lat.toFixed(2)}° K · ${lng.toFixed(2)}° D`;
  }

  function drawSeljukStar(ctx, cx, cy, outerR, strokeColor, lineWidth) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      const side = outerR * 1.38;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(-side / 2, -side / 2, side, side);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth * 0.85;
    ctx.stroke();
    ctx.restore();
  }

  function drawImageCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const words = clean.split(' ');
    const lines = [];
    let current = '';

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) {
          lines.push(current);
          if (lines.length >= maxLines) {
            const last = lines[lines.length - 1];
            let trimmed = last;
            while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
              trimmed = trimmed.slice(0, -1).trim();
            }
            lines[lines.length - 1] = `${trimmed}…`;
            return lines;
          }
          current = word;
        } else {
          let chunk = word;
          while (chunk.length > 1 && ctx.measureText(`${chunk}…`).width > maxWidth) {
            chunk = chunk.slice(0, -1);
          }
          lines.push(`${chunk}…`);
          if (lines.length >= maxLines) return lines;
          current = '';
        }
      }
    }

    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    return lines;
  }

  function drawFallbackArtwork(ctx, x, y, w, h, tpl, province) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, tpl.bgInner);
    grad.addColorStop(1, tpl.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Subtle meridian & parallel lines
    ctx.strokeStyle = tpl.grid;
    ctx.lineWidth = 1.5;
    for (let gx = x + 60; gx < x + w; gx += 60) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y + 60; gy < y + h; gy += 60) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    const cx = x + w / 2;
    const cy = y + h / 2;

    // Compass rings
    ctx.strokeStyle = tpl.frameInner;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, 185, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    drawSeljukStar(ctx, cx, cy, 84, tpl.gold, 2.4);

    ctx.globalAlpha = 0.85;
    ctx.fillStyle = tpl.muted;
    ctx.textAlign = 'center';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KARTOGRAFİK ARŞİV LEVHASI', cx, cy + 126);
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(formatCoords(province), cx, cy + 154);

    ctx.restore();
  }

  function drawPostcard(ctx, canvasW, canvasH, opts) {
    const province = opts.province;
    const tpl = TEMPLATES[opts.templateId] || TEMPLATES.archive;
    const quoteText = (opts.quote || '').trim() || defaultProvinceQuote(province);
    const img = opts.image || null;

    ctx.save();
    ctx.scale(canvasW / EXPORT_W, canvasH / EXPORT_H);

    const W = EXPORT_W;
    const H = EXPORT_H;

    // 1. Base Archival Paper / Ink Background
    ctx.fillStyle = tpl.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial ambient tone for depth
    const rad = ctx.createRadialGradient(W * 0.5, H * 0.34, 60, W * 0.5, H * 0.45, W * 0.78);
    rad.addColorStop(0, tpl.bgInner);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    // 72px cartographic grid
    ctx.strokeStyle = tpl.grid;
    ctx.lineWidth = 1.2;
    for (let x = 0; x <= W; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 72) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 2. Archival Double Frame
    ctx.strokeStyle = tpl.frameOuter;
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.strokeStyle = tpl.frameInner;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // Corner ornaments (Seljuk rosettes on Seljuk template, L-brackets on others)
    const corners = [
      [52, 52],
      [W - 52, 52],
      [52, H - 52],
      [W - 52, H - 52]
    ];
    if (tpl.id === 'seljuk') {
      corners.forEach(([cx, cy]) => {
        ctx.fillStyle = tpl.bg;
        ctx.fillRect(cx - 18, cy - 18, 36, 36);
        drawSeljukStar(ctx, cx, cy, 13, tpl.gold, 2);
      });
    } else {
      ctx.strokeStyle = tpl.accent;
      ctx.lineWidth = 3;
      const len = 22;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(64, 64 + len); ctx.lineTo(64, 64); ctx.lineTo(64 + len, 64);
      // Top-right
      ctx.moveTo(W - 64 - len, 64); ctx.lineTo(W - 64, 64); ctx.lineTo(W - 64, 64 + len);
      // Bottom-left
      ctx.moveTo(64, H - 64 - len); ctx.lineTo(64, H - 64); ctx.lineTo(64 + len, H - 64);
      // Bottom-right
      ctx.moveTo(W - 64 - len, H - 64); ctx.lineTo(W - 64, H - 64); ctx.lineTo(W - 64, H - 64 - len);
      ctx.stroke();
    }

    // 3. Header Metadata Band
    const headerY = 104;
    ctx.textAlign = 'left';
    ctx.fillStyle = tpl.accent;
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ANADOLU SEYAHATNAMESİ · SERGİ AFİŞİ', 88, headerY);

    ctx.textAlign = 'right';
    ctx.fillStyle = tpl.muted;
    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(formatCoords(province), W - 88, headerY);

    // Thin divider rule under header
    ctx.strokeStyle = tpl.matBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(88, 124);
    ctx.lineTo(W - 88, 124);
    ctx.stroke();

    // 4. Photographic Passe-Partout Frame
    const matX = 88;
    const matY = 148;
    const matW = W - 176;
    const matH = 548;

    ctx.fillStyle = tpl.matBg;
    ctx.fillRect(matX, matY, matW, matH);
    ctx.strokeStyle = tpl.matBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(matX, matY, matW, matH);

    const imgPad = 14;
    const imgX = matX + imgPad;
    const imgY = matY + imgPad;
    const imgW = matW - imgPad * 2;
    const imgH = matH - imgPad * 2;

    if (img && (img.naturalWidth || img.width)) {
      drawImageCover(ctx, img, imgX, imgY, imgW, imgH);
      if (tpl.photoOverlay) {
        ctx.fillStyle = tpl.photoOverlay;
        ctx.fillRect(imgX, imgY, imgW, imgH);
      }
      const scrim = ctx.createLinearGradient(0, imgY, 0, imgY + imgH);
      scrim.addColorStop(0, tpl.scrimTop);
      scrim.addColorStop(0.65, 'rgba(0,0,0,0)');
      scrim.addColorStop(1, tpl.scrimBottom);
      ctx.fillStyle = scrim;
      ctx.fillRect(imgX, imgY, imgW, imgH);
    } else {
      drawFallbackArtwork(ctx, imgX, imgY, imgW, imgH, tpl, province);
    }

    ctx.strokeStyle = tpl.frameInner;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(imgX, imgY, imgW, imgH);

    // 5. Archival Plate Badge (anchored cleanly at top-left of photo frame)
    const plateStr = String(province.plate || 0).padStart(2, '0');
    const badgeX = imgX + 24;
    const badgeY = imgY + 24;
    const badgeW = 136;
    const badgeH = 52;

    ctx.fillStyle = tpl.badgeBg;
    ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
    ctx.strokeStyle = tpl.frameOuter;
    ctx.lineWidth = 2;
    ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

    ctx.textAlign = 'center';
    ctx.fillStyle = tpl.accent;
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PLAKA NO', badgeX + badgeW / 2, badgeY + 19);
    ctx.fillStyle = tpl.ink;
    ctx.font = '700 24px "Newsreader", Georgia, serif';
    ctx.fillText(plateStr, badgeX + badgeW / 2, badgeY + 43);

    // Visited / Exploration seal on top-right of photo frame
    const statusLabel = province.visited ? 'ADIMLANDI' : 'KEŞİF ROTASI';
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    const stW = Math.max(134, ctx.measureText(statusLabel).width + 34);
    const stX = imgX + imgW - 24 - stW;
    const stY = imgY + 24;
    ctx.fillStyle = tpl.badgeBg;
    ctx.fillRect(stX, stY, stW, 38);
    ctx.strokeStyle = province.visited ? tpl.visitedColor : tpl.gold;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(stX, stY, stW, 38);
    ctx.fillStyle = province.visited ? tpl.visitedColor : tpl.gold;
    ctx.textAlign = 'center';
    ctx.fillText(statusLabel, stX + stW / 2, stY + 24);

    // 6. Editorial Title & Region Block
    const titleBaseY = 776;
    ctx.textAlign = 'center';
    ctx.fillStyle = tpl.ink;

    // Fit long province names gracefully
    let titleSize = 82;
    ctx.font = `700 ${titleSize}px "Newsreader", "Playfair Display", Georgia, serif`;
    while (titleSize > 50 && ctx.measureText(province.name || '').width > W - 180) {
      titleSize -= 4;
      ctx.font = `700 ${titleSize}px "Newsreader", "Playfair Display", Georgia, serif`;
    }
    ctx.fillText(province.name || '', W / 2, titleBaseY);

    // Region & landmark count subtitle
    const regionTxt = String(province.region || 'Anadolu').toUpperCase();
    const stopCount = Array.isArray(province.landmarks) ? province.landmarks.length : 0;
    const metaLine = stopCount > 0 ? `${regionTxt} · ${stopCount} SEÇKİN DURAK` : regionTxt;

    ctx.fillStyle = tpl.gold;
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(metaLine, W / 2, titleBaseY + 42);

    // Ornamental divider with center diamond / star
    const divY = titleBaseY + 72;
    ctx.strokeStyle = tpl.matBorder;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(160, divY);
    ctx.lineTo(W / 2 - 28, divY);
    ctx.moveTo(W / 2 + 28, divY);
    ctx.lineTo(W - 160, divY);
    ctx.stroke();
    drawSeljukStar(ctx, W / 2, divY, 10, tpl.accent, 1.8);

    // 7. Wrapped Dedication / Quote
    const formattedQuote = `“${quoteText.replace(/^["“]+|["”]+$/g, '')}”`;
    ctx.fillStyle = tpl.inkSoft;
    ctx.font = 'italic 30px "Newsreader", "Playfair Display", Georgia, serif';
    const quoteLines = wrapLines(ctx, formattedQuote, W - 210, 5);
    const lineHeight = 44;
    const totalQuoteH = quoteLines.length * lineHeight;
    const quoteZoneTop = divY + 34;
    const quoteZoneBottom = H - 150;
    const quoteStartY = quoteZoneTop + Math.max(24, (quoteZoneBottom - quoteZoneTop - totalQuoteH) / 2) + 20;

    ctx.textAlign = 'center';
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, quoteStartY + idx * lineHeight);
    });

    // 8. Colophon Footer
    const footLineY = H - 122;
    ctx.strokeStyle = tpl.matBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(88, footLineY);
    ctx.lineTo(W - 88, footLineY);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = tpl.ink;
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Dijital Seyyah · Anadolu Seyahatnamesi', 88, H - 82);

    ctx.textAlign = 'right';
    ctx.fillStyle = tpl.muted;
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    const archiveStamp = `ARŞİV NO: ${plateStr}/81 · ${new Date().getFullYear()}`;
    ctx.fillText(archiveStamp, W - 88, H - 82);

    ctx.restore();
  }

  function canExportImageSafely(img) {
    if (!img) return false;
    try {
      const test = document.createElement('canvas');
      test.width = 2;
      test.height = 2;
      const tctx = test.getContext('2d');
      tctx.drawImage(img, 0, 0, 2, 2);
      test.toDataURL('image/png');
      return true;
    } catch (_err) {
      return false;
    }
  }

  function loadBannerImage(src) {
    return new Promise((resolve) => {
      const targetSrc = (src || '').trim() || 'assets/banner.jpg';
      let settled = false;

      function finish(img, corsSafe) {
        if (settled) return;
        settled = true;
        resolve({ img, corsSafe });
      }

      // First try with crossOrigin='anonymous' so HD PNG export never taints canvas
      const imgCors = new Image();
      imgCors.crossOrigin = 'anonymous';
      imgCors.onload = () => {
        finish(imgCors, canExportImageSafely(imgCors));
      };
      imgCors.onerror = () => {
        // Fallback without crossOrigin so preview can still display local/legacy assets
        const imgPlain = new Image();
        imgPlain.onload = () => {
          finish(imgPlain, canExportImageSafely(imgPlain));
        };
        imgPlain.onerror = () => {
          if (targetSrc !== 'assets/banner.jpg') {
            const fallback = new Image();
            fallback.crossOrigin = 'anonymous';
            fallback.onload = () => finish(fallback, canExportImageSafely(fallback));
            fallback.onerror = () => finish(null, true);
            fallback.src = 'assets/banner.jpg';
          } else {
            finish(null, true);
          }
        };
        imgPlain.src = targetSrc;
      };
      imgCors.src = targetSrc;
    });
  }

  function init(api) {
    const passportSection = document.getElementById('passport');
    if (!passportSection || !api || !api.state || !Array.isArray(api.state.list)) return;

    const provinces = [...api.state.list].sort((a, b) => (Number(a.plate) || 0) - (Number(b.plate) || 0));
    if (!provinces.length) return;

    injectStyles();

    const prevCard = document.getElementById('utopia-postcard-card');
    if (prevCard) prevCard.remove();

    let selectedKey = provinces[0].key;
    let activeTemplate = 'archive';
    let currentQuote = defaultProvinceQuote(provinces[0]);
    let loadedBanner = { key: null, img: null, corsSafe: true };
    let renderToken = 0;

    const card = document.createElement('article');
    card.id = 'utopia-postcard-card';
    card.className = 'uto-card uto-post-card';
    card.setAttribute('aria-label', 'Anadolu Kartpostal ve Sergi Afişi Atölyesi');

    card.innerHTML = `
      <div class="uto-post-head">
        <div>
          <p class="uto-post-eyebrow">KÜRATORYAL BASKI ATÖLYESİ · FASIL VI</p>
          <h3 class="uto-post-title">Anadolu Kartpostal &amp; Sergi Afişi Atölyesi</h3>
          <p class="uto-post-sub">81 ilin arşiv fotoğrafı, koordinat mührü ve şahsî ithafınızla 1080×1350 yüksek çözünürlüklü sergi kartpostalı hazırlayın.</p>
        </div>
        <div class="uto-post-head-meta">
          <span class="uto-post-spec">540×675 ÖNİZLEME · 1080×1350 HD PNG</span>
        </div>
      </div>

      <div class="uto-post-grid">
        <div class="uto-post-controls">
          <div class="uto-post-field">
            <div class="uto-post-label-row">
              <label class="uto-post-label" for="uto-post-province">İl Seçimi (81 Vilayet)</label>
              <span class="uto-post-hint" id="uto-post-coord-hint"></span>
            </div>
            <select id="uto-post-province" class="uto-post-select">
              ${provinces
                .map((p) => {
                  const plate = String(p.plate || 0).padStart(2, '0');
                  return `<option value="${esc(p.key)}">${plate} · ${esc(p.name)}</option>`;
                })
                .join('')}
            </select>
          </div>

          <div class="uto-post-city-meta" id="uto-post-city-meta"></div>

          <div class="uto-post-field">
            <span class="uto-post-label">Kurumsal Tasarım Şablonu</span>
            <div class="uto-post-templates" role="radiogroup" aria-label="Kartpostal Şablonu">
              ${Object.values(TEMPLATES)
                .map((t) => `
                  <button type="button" class="uto-post-tpl-btn ${t.id === activeTemplate ? 'is-active' : ''}" data-uto-tpl="${esc(t.id)}" aria-pressed="${t.id === activeTemplate ? 'true' : 'false'}">
                    <span class="uto-post-tpl-swatch" style="background:${esc(t.swatch)}"></span>
                    <span class="uto-post-tpl-name">${esc(t.label)}</span>
                    <span class="uto-post-tpl-desc">${esc(t.desc)}</span>
                  </button>
                `)
                .join('')}
            </div>
          </div>

          <div class="uto-post-field">
            <div class="uto-post-label-row">
              <label class="uto-post-label" for="uto-post-quote">İthaf / Şehir İktibası</label>
              <span class="uto-post-hint">Kartpostalda en fazla 5 satır dizilir</span>
            </div>
            <textarea id="uto-post-quote" class="uto-post-textarea" rows="3" maxlength="280" placeholder="Şehre dair bir ithaf veya hatıra notu yazın..."></textarea>
          </div>

          <div class="uto-post-actions">
            <button type="button" class="uto-post-dl-btn" id="uto-post-download">
              <span>1080×1350 HD Kartpostal İndir (PNG)</span>
            </button>
            <button type="button" class="uto-post-reset-btn" id="uto-post-reset-quote">İl Sözüne Dön</button>
          </div>
          <p class="uto-post-status" id="uto-post-status" aria-live="polite"></p>
        </div>

        <div class="uto-post-preview-wrap">
          <canvas id="uto-post-canvas" class="uto-post-canvas" width="${PREVIEW_W}" height="${PREVIEW_H}" aria-label="Canlı Kartpostal Önizlemesi"></canvas>
          <p class="uto-post-caption" id="uto-post-caption">Canlı Baskı Önizlemesi · 540×675 px</p>
        </div>
      </div>
    `;

    passportSection.appendChild(card);

    const selectEl = card.querySelector('#uto-post-province');
    const quoteEl = card.querySelector('#uto-post-quote');
    const coordHintEl = card.querySelector('#uto-post-coord-hint');
    const cityMetaEl = card.querySelector('#uto-post-city-meta');
    const statusEl = card.querySelector('#uto-post-status');
    const captionEl = card.querySelector('#uto-post-caption');
    const canvasEl = card.querySelector('#uto-post-canvas');
    const dlBtn = card.querySelector('#uto-post-download');
    const resetBtn = card.querySelector('#uto-post-reset-quote');
    const tplBtns = card.querySelectorAll('[data-uto-tpl]');

    quoteEl.value = currentQuote;

    function getSelectedProvince() {
      return (api.state.provinces && api.state.provinces[selectedKey]) ||
        provinces.find((p) => p.key === selectedKey) ||
        provinces[0];
    }

    function updateMetaUI(p) {
      const plate = String(p.plate || 0).padStart(2, '0');
      const stops = Array.isArray(p.landmarks) ? p.landmarks.length : 0;
      const specs = Array.isArray(p.specialties) ? p.specialties.length : 0;
      coordHintEl.textContent = formatCoords(p);
      cityMetaEl.innerHTML = `
        <div class="uto-post-city-badges">
          <span class="uto-post-chip ${p.visited ? 'is-visited' : ''}">${p.visited ? 'Ziyaret Edildi' : 'Bekleyen Durak'}</span>
          <span class="uto-post-chip">${esc(p.region || 'Anadolu')}</span>
          <span class="uto-post-chip">${stops} Durak · ${specs} Değer</span>
        </div>
        <button type="button" class="uto-post-link-btn" id="uto-post-open-dossier">İl Dosyasını Aç</button>
      `;
      const openBtn = cityMetaEl.querySelector('#uto-post-open-dossier');
      if (openBtn && typeof api.openDossier === 'function') {
        openBtn.addEventListener('click', () => api.openDossier(p.key));
      }
      const tplLabel = (TEMPLATES[activeTemplate] && TEMPLATES[activeTemplate].label) || 'Arşiv Kağıdı';
      captionEl.textContent = `${plate} · ${p.name} — ${tplLabel} (540×675 Önizleme)`;
    }

    function paintPreview(p, imgObj) {
      const ctx = canvasEl.getContext('2d');
      if (!ctx) return;
      drawPostcard(ctx, PREVIEW_W, PREVIEW_H, {
        province: p,
        templateId: activeTemplate,
        quote: currentQuote,
        image: imgObj
      });
    }

    async function refreshCanvas(forceReloadImage) {
      const p = getSelectedProvince();
      updateMetaUI(p);

      // Paint immediately with cached image or fallback frame while new image loads
      if (!forceReloadImage && loadedBanner.key === p.key) {
        paintPreview(p, loadedBanner.img);
        return;
      }

      paintPreview(p, null);
      const token = ++renderToken;
      const result = await loadBannerImage(p.banner_rel);
      if (token !== renderToken) return;

      loadedBanner = { key: p.key, img: result.img, corsSafe: result.corsSafe };
      paintPreview(p, result.img);
      if (!result.img) {
        statusEl.textContent = 'İl kapak görseli yüklenemedi; kartografik arşiv levhası kullanılıyor.';
      } else {
        statusEl.textContent = '';
      }
    }

    selectEl.addEventListener('change', () => {
      selectedKey = selectEl.value;
      const p = getSelectedProvince();
      currentQuote = defaultProvinceQuote(p);
      quoteEl.value = currentQuote;
      refreshCanvas(true);
    });

    quoteEl.addEventListener('input', () => {
      currentQuote = quoteEl.value;
      refreshCanvas(false);
    });

    resetBtn.addEventListener('click', () => {
      const p = getSelectedProvince();
      currentQuote = defaultProvinceQuote(p);
      quoteEl.value = currentQuote;
      refreshCanvas(false);
      statusEl.textContent = 'İl iktibası varsayılan arşiv metnine döndürüldü.';
    });

    tplBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTemplate = btn.getAttribute('data-uto-tpl') || 'archive';
        tplBtns.forEach((b) => {
          const active = b.getAttribute('data-uto-tpl') === activeTemplate;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        refreshCanvas(false);
      });
    });

    dlBtn.addEventListener('click', async () => {
      const p = getSelectedProvince();
      dlBtn.disabled = true;
      statusEl.textContent = '1080×1350 HD sergi afişi hazırlanıyor...';

      try {
        if (loadedBanner.key !== p.key) {
          const res = await loadBannerImage(p.banner_rel);
          loadedBanner = { key: p.key, img: res.img, corsSafe: res.corsSafe };
        }

        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = EXPORT_W;
        exportCanvas.height = EXPORT_H;
        const ectx = exportCanvas.getContext('2d');

        const usePhoto = loadedBanner.img && loadedBanner.corsSafe;
        drawPostcard(ectx, EXPORT_W, EXPORT_H, {
          province: p,
          templateId: activeTemplate,
          quote: currentQuote,
          image: usePhoto ? loadedBanner.img : null
        });

        let dataUrl = '';
        try {
          dataUrl = exportCanvas.toDataURL('image/png');
        } catch (_secErr) {
          // Graceful fallback if local file:// origin restricts pixel export
          drawPostcard(ectx, EXPORT_W, EXPORT_H, {
            province: p,
            templateId: activeTemplate,
            quote: currentQuote,
            image: null
          });
          dataUrl = exportCanvas.toDataURL('image/png');
        }

        const plate = String(p.plate || 0).padStart(2, '0');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `dijital-seyyah-${plate}-${p.key}-${activeTemplate}-1080x1350.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();

        statusEl.textContent = usePhoto
          ? `${plate} · ${p.name} kartpostalı 1080×1350 PNG olarak indirildi.`
          : `${plate} · ${p.name} kartpostalı kartografik levha ile 1080×1350 PNG olarak indirildi.`;
      } catch (_err) {
        statusEl.textContent = 'Kartpostal dışa aktarılırken beklenmeyen bir tarayıcı kısıtı oluştu.';
      } finally {
        dlBtn.disabled = false;
      }
    });

    refreshCanvas(true);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaPostcard = { init };
})();
