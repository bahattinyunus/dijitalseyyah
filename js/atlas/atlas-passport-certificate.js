/* ==========================================================================
   Dijital Seyyah — Anadolu Seyyah Pasaportu & 1920x1080 HD Sefer Beratı
   - 39 stamped archival ink passport seals (clickable to open city dossier)
   - Live customizable 1920x1080 HiDPI Canvas Expedition Certificate with
     Seljuk 8-pointed star seal & 1-click PNG download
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

  function drawSeljukStar(ctx, cx, cy, rOuter, rInner) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let s = 0; s < 2; s++) {
      ctx.save();
      ctx.rotate((s * Math.PI) / 4);
      ctx.strokeStyle = '#9b7832';
      ctx.lineWidth = 3;
      ctx.strokeRect(-rOuter * 0.7, -rOuter * 0.7, rOuter * 1.4, rOuter * 1.4);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, rInner, 0, Math.PI * 2);
    ctx.strokeStyle = '#b84232';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rOuter * 1.08, 0, Math.PI * 2);
    ctx.strokeStyle = '#9b7832';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.restore();
  }

  function generateCertificatePng(app, holderName) {
    const stats = app.state.stats || {};
    const ach = (window.TRAVEL_DATA && window.TRAVEL_DATA.achievements) || {};
    const rank = ach.rank || { title: 'Anadolu Kâşifi' };

    const W = 1920;
    const H = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d');

    // Archival parchment background
    c.fillStyle = '#fbfaf4';
    c.fillRect(0, 0, W, H);

    // Subtle 72px cartographic grid
    c.strokeStyle = 'rgba(20, 20, 20, 0.035)';
    c.lineWidth = 1;
    for (let x = 0; x <= W; x += 72) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 0; y <= H; y += 72) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

    // Double ceremonial frame
    c.strokeStyle = '#141414';
    c.lineWidth = 6;
    c.strokeRect(48, 48, W - 96, H - 96);
    c.strokeStyle = '#9b7832';
    c.lineWidth = 2;
    c.strokeRect(64, 64, W - 128, H - 128);

    // Top eyebrow & title
    c.textAlign = 'center';
    c.fillStyle = '#b84232';
    c.font = '700 22px "Plus Jakarta Sans", sans-serif';
    c.fillText('ANADOLU SEYAHATNAMESİ · SEFER DER VATAN ARŞİVİ', W / 2, 148);

    c.fillStyle = '#141414';
    c.font = '700 76px Georgia, serif';
    c.fillText('DİJİTAL SEYYAH SEFER BERATI', W / 2, 240);

    c.strokeStyle = '#d8d0c1';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(W / 2 - 340, 278);
    c.lineTo(W / 2 + 340, 278);
    c.stroke();

    // Holder Name & Rank
    c.fillStyle = '#6f685c';
    c.font = 'italic 28px Georgia, serif';
    c.fillText('İşbu berat, Anadolu\'nun kadim yollarını adımlayıp kayda geçiren', W / 2, 348);

    c.fillStyle = '#141414';
    c.font = '700 64px Georgia, serif';
    c.fillText(holderName || 'Bahattin Yunus', W / 2, 434);

    c.fillStyle = '#3f6e5c';
    c.font = '700 28px "Plus Jakarta Sans", sans-serif';
    c.fillText(`RÜTBE: ${(rank.title || 'ANADOLU KÂŞİFİ').toUpperCase()}`, W / 2, 492);

    // Ornamental Seljuk Star Seal
    drawSeljukStar(c, W / 2, 625, 72, 44);
    c.fillStyle = '#b84232';
    c.font = '700 18px Georgia, serif';
    c.fillText(`${stats.visited_cities || 39}/81`, W / 2, 632);

    // 4 Metrics Ribbon
    const metrics = [
      { l: 'ZİYARET EDİLEN İL', v: `${stats.visited_cities || 39} / 81 (%${stats.progress_pct || 48.1})` },
      { l: 'KARAYOLU İZİ', v: `${Number(stats.estimated_km || 10898).toLocaleString('tr-TR')} km` },
      { l: '5 GÜN KURALI', v: `${stats.days_on_road || 195} Gün Yolda` },
      { l: 'KÜTÜPHANE MESAİSİ', v: `${stats.library_hours || 780} Saat İlim` }
    ];
    const startX = 180;
    const colW = (W - 360) / 4;
    metrics.forEach((m, i) => {
      const cx = startX + colW * i + colW / 2;
      c.fillStyle = '#6f685c';
      c.font = '700 17px "Plus Jakarta Sans", sans-serif';
      c.fillText(m.l, cx, 785);
      c.fillStyle = '#141414';
      c.font = '700 32px Georgia, serif';
      c.fillText(m.v, cx, 832);
    });

    // Footer colophon
    c.fillStyle = '#6f685c';
    c.font = 'italic 22px Georgia, serif';
    c.fillText('"Yol açık, ufuk geniş." — Dijital Seyyah · bahattinyunus.github.io/dijitalseyyah', W / 2, 932);
    c.font = '600 16px "Plus Jakarta Sans", sans-serif';
    c.fillText(`TASDİK TARİHİ: ${new Date().toLocaleDateString('tr-TR')} · DESIGN BY ARAT DYNAMICS`, W / 2, 976);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `dijital-seyyah-sefer-berati-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
  }

  function init(app) {
    const mount = document.getElementById('passport-mount');
    if (!mount) return;

    const visited = app.state.list.filter((p) => p.visited);
    let activeReg = 'all';

    function render() {
      const filtered = visited.filter((p) => activeReg === 'all' || p.region_code === activeReg);
      mount.innerHTML = `
        <div class="ax-passport-shell">
          <div class="ax-cert-banner">
            <div>
              <p class="eyebrow">1920×1080 HD SEFER BERATI · SELÇUKLU MÜHRÜ</p>
              <h3>Kişisel Anadolu Seyahatnamesi Beratını İndir</h3>
              <p style="font-size:0.84rem;color:var(--muted);margin-top:4px;">Güncel ${visited.length}/81 il istatistiği, rütbe ve Selçuklu yıldız mührüyle baskıya hazır HD PNG berat üret.</p>
            </div>
            <div class="ax-cert-controls">
              <input type="text" id="ax-cert-name" class="search-input" style="width:210px;" value="Bahattin Yunus" aria-label="Berat Üzerindeki İsim">
              <button type="button" class="btn btn-red" id="ax-btn-cert-dl">📜 HD Berat İndir (PNG)</button>
            </div>
          </div>

          <div class="ax-passport-filters">
            <button type="button" class="btn ${activeReg === 'all' ? 'active' : ''}" data-pp-reg="all">Tüm Mühürler (${visited.length})</button>
            ${['01_Marmara', '02_Ege', '03_Akdeniz', '04_IcAnadolu', '05_Karadeniz', '06_DoguAnadolu']
              .map((code) => {
                const cnt = visited.filter((p) => p.region_code === code).length;
                const lbl = code.replace(/^\d+_/, '').replace('IcAnadolu', 'İç Anadolu').replace('DoguAnadolu', 'Doğu Anadolu');
                return `<button type="button" class="btn ${activeReg === code ? 'active' : ''}" data-pp-reg="${code}">${lbl} (${cnt})</button>`;
              })
              .join('')}
          </div>

          <div class="ax-stamps-grid">
            ${filtered
              .map((p, idx) => {
                const rot = ((p.plate % 5) - 2) * 1.4;
                return `
                  <button type="button" class="ax-stamp-seal" style="transform:rotate(${rot}deg)" data-stamp-city="${esc(p.key)}">
                    <span class="ax-stamp-top">SEFER DER VATAN</span>
                    <strong class="ax-stamp-plate">${String(p.plate).padStart(2, '0')}</strong>
                    <span class="ax-stamp-city">${esc(p.name)}</span>
                    <small class="ax-stamp-reg">${esc(p.region.replace(' Bölgesi', ''))} · #${idx + 1}</small>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;

      mount.querySelector('#ax-btn-cert-dl').addEventListener('click', () => {
        const name = (mount.querySelector('#ax-cert-name').value || '').trim() || 'Bahattin Yunus';
        generateCertificatePng(app, name);
      });

      mount.querySelectorAll('[data-pp-reg]').forEach((b) => {
        b.addEventListener('click', () => {
          activeReg = b.getAttribute('data-pp-reg');
          render();
        });
      });

      mount.querySelectorAll('[data-stamp-city]').forEach((b) => {
        b.addEventListener('click', () => app.openDossier(b.getAttribute('data-stamp-city')));
      });
    }

    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.passportCertificate = { init };
})();
