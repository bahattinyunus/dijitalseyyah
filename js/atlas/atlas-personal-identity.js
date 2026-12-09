/* ==========================================================================
   Dijital Seyyah — Bahattin Yunus Kişisel Kimlik, Ney Taksimi & Mezopotamya (0/9)
   Aligns the site 100% with the author's real manifesto (01_manifesto_v2.md):
     - Real Irak Makamı Ney Taksimi player (assets/ney_tasavvuf.mp3) in header
     - "İki Zamanlı Yaşam" (Sabah Kütüphane / Öğleden Sonra Şehir / GSB 5 Gün)
     - "Sıradaki Büyük Sefer: Mezopotamya (0/9)" interactive 9-province card + GPX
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

  function initNeyPlayer() {
    const actions = document.querySelector('.header-actions');
    if (!actions || document.getElementById('ax-btn-ney')) return;

    const audio = new Audio('assets/ney_tasavvuf.mp3');
    audio.loop = true;
    audio.volume = 0.42;

    const ICON_PLAY = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
    const ICON_PAUSE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ax-btn-ney';
    btn.className = 'btn-hdr-icon';
    btn.title = 'Irak Makamı Tasavvuf Ney Taksimi';
    btn.setAttribute('aria-label', 'Irak Makamı Tasavvuf Ney Taksimi');
    btn.innerHTML = ICON_PLAY;
    const randomBtn = document.getElementById('btn-random');
    if (randomBtn && randomBtn.parentNode === actions) {
      actions.insertBefore(btn, randomBtn);
    } else {
      actions.appendChild(btn);
    }

    let playing = false;
    btn.addEventListener('click', () => {
      if (playing) {
        audio.pause();
        playing = false;
        btn.classList.remove('active');
        btn.innerHTML = ICON_PLAY;
      } else {
        audio.play().then(() => {
          playing = true;
          btn.classList.add('active');
          btn.innerHTML = ICON_PAUSE;
        }).catch(() => {});
      }
    });
  }

  function renderPersonalStrip(app) {
    const mount = document.getElementById('personal-journey-mount');
    if (!mount) return;

    const stats = app.state.stats || {};
    const visited = stats.visited_cities || 39;
    const days = stats.days_on_road || visited * 5;
    const libHours = stats.library_hours || visited * 20;
    const gsbSavings = (visited * 5 * 2200).toLocaleString('tr-TR');

    // Mezopotamya (07_GuneydoguAnadolu) 9 provinces sorted west-to-east
    const mesoList = app.state.list
      .filter((p) => p.region_code === '07_GuneydoguAnadolu')
      .sort((a, b) => a.lng - b.lng);
    const mesoVisited = mesoList.filter((p) => p.visited).length;
    let mesoKm = 0;
    for (let i = 1; i < mesoList.length; i++) {
      mesoKm += roadKm(mesoList[i - 1], mesoList[i]);
    }

    mount.innerHTML = `
      <div class="ax-personal-grid">
        <article class="ax-personal-card">
          <p class="eyebrow">İKİ ZAMANLI YAŞAM · BAHATTİN YUNUS</p>
          <h3>Sabahın İnzivası, Öğleden Sonranın Fethi</h3>
          <p class="ax-personal-text">
            Ağustos 2023'ten bu yana bir laptop, bir sırt çantası ve <strong>5 Günlük Demirleme</strong> disipliniyle Anadolu yollarında.
            Sabahları <strong>İl Halk Kütüphanesi</strong>'nde yazılım ve araştırma mesaisi, öğleden sonraları şehrin kadim sokaklarında tefekkür.
          </p>
          <div class="ax-rhythm-pills">
            <div><small>Kütüphane Mesaisi</small><strong>${libHours} saat</strong></div>
            <div><small>GSB Tasarruf</small><strong>~${gsbSavings} ₺</strong></div>
            <div><small>Yolda Geçen</small><strong>${days} gün</strong></div>
          </div>
          <div class="ax-author-links">
            <a class="btn btn-ink" href="https://github.com/bahattinyunus/dijitalseyyah" target="_blank" rel="noopener">GitHub (@bahattinyunus) ↗</a>
            <a class="btn" href="#manifesto">7 Makaleyi Oku ➔</a>
          </div>
        </article>

        <article class="ax-personal-card meso-card">
          <div class="ax-meso-head">
            <div>
              <p class="eyebrow">SIRADAKİ BÜYÜK SEFER · ${mesoVisited}/${mesoList.length} İL</p>
              <h3>Mezopotamya Özel Seferi (45 Gün)</h3>
            </div>
            <button type="button" class="btn" id="ax-btn-meso-gpx">📡 Mezopotamya GPX</button>
          </div>
          <p class="ax-personal-text">
            Güneydoğu Anadolu'nun henüz keşfedilmemiş ${mesoList.length - mesoVisited} kadim ili boyunca <strong>~${mesoKm.toLocaleString('tr-TR')} km</strong>'lik batıdan doğuya sefer hattı:
          </p>
          <div class="ax-meso-chips">
            ${mesoList
              .map(
                (p, idx) => `
              <button type="button" class="chip btn-chip" data-meso-city="${esc(p.key)}">
                ${idx + 1}. ${String(p.plate).padStart(2, '0')} ${esc(p.name)}
              </button>
            `
              )
              .join('')}
          </div>
          <div class="ax-meso-foot">
            <span>"Yol açık, ufuk geniş." — <em>Ankebût, 20</em></span>
          </div>
        </article>
      </div>
    `;

    mount.querySelectorAll('[data-meso-city]').forEach((btn) => {
      btn.addEventListener('click', () => app.openDossier(btn.getAttribute('data-meso-city')));
    });

    const gpxBtn = mount.querySelector('#ax-btn-meso-gpx');
    if (gpxBtn) {
      gpxBtn.addEventListener('click', () => {
        const wpts = mesoList
          .map((s, i) => `  <wpt lat="${s.lat}" lon="${s.lng}"><name>${i + 1}. ${esc(s.name)}</name></wpt>`)
          .join('\n');
        const rtepts = mesoList
          .map((s) => `    <rtept lat="${s.lat}" lon="${s.lng}"><name>${esc(s.name)}</name></rtept>`)
          .join('\n');
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Bahattin Yunus - Dijital Seyyah" xmlns="http://www.topografix.com/GPX/1/1">\n${wpts}\n  <rte><name>Mezopotamya 9 Il Ozel Seferi</name>\n${rtepts}\n  </rte>\n</gpx>`;
        const blob = new Blob([xml], { type: 'application/gpx+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mezopotamya-9-il-seferi.gpx';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
      });
    }
  }

  function init(app) {
    initNeyPlayer();
    renderPersonalStrip(app);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.personalIdentity = { init };
})();
