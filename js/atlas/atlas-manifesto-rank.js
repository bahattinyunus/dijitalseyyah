/* ==========================================================================
   Dijital Seyyah — Seyyah Rütbesi, 8 Başarım Rozeti, Hikmet & 7 Makale Okuyucusu
   Surfaces TRAVEL_DATA.achievements, TRAVEL_DATA.quotes, and medium_yazilari/*_v2.md
   in the exact archival editorial paper & ink aesthetic.
   ========================================================================== */
(function () {
  'use strict';

  const ESSAYS = [
    {
      num: '01',
      file: 'medium_yazilari/01_manifesto_v2.md',
      title: 'Yarı Göçebe, Tam Seyyah: Dijital Keşif Manifestosu',
      tag: 'Manifesto'
    },
    {
      num: '02',
      file: 'medium_yazilari/02_seyahatsever_rehberi_v2.md',
      title: 'Bütçesizliğin Özgürlüğü: GSB Seyahatsever Rehberi',
      tag: 'Seyahatsever'
    },
    {
      num: '03',
      file: 'medium_yazilari/03_kutuphane_ofisleri_v2.md',
      title: 'Zihinsel Kök Salma: Şehir Kütüphanelerini Ofise Dönüştürmek',
      tag: 'Kütüphane'
    },
    {
      num: '04',
      file: 'medium_yazilari/04_bes_gun_kurali_v2.md',
      title: 'Zamanın Sindirilmesi: Neden Her Şehirde En Az 5 Gün?',
      tag: '5 Gün Kuralı'
    },
    {
      num: '05',
      file: 'medium_yazilari/05_kod_ve_yol_v2.md',
      title: 'Kod ve Yol: Seyahatnamemi Python ile Nasıl Otomatize Ettim?',
      tag: 'Mühendislik'
    },
    {
      num: '06',
      file: 'medium_yazilari/06_yedi_bolge_yedi_ders_v2.md',
      title: 'Anadolu\'nun Ruhu: 7 Bölge, 7 Farklı Yaşam Dersi',
      tag: 'Tefekkür'
    },
    {
      num: '07',
      file: 'medium_yazilari/07_rota_optimizasyonu_v2.md',
      title: 'Enerji Ekonomisi: Sırt Çantalı Gezginler İçin 2-Opt Rota',
      tag: 'Algoritma'
    }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderSimpleMarkdown(md) {
    const lines = String(md || '').split(/\r?\n/);
    let html = '';
    let inList = false;

    const inline = (s) =>
      esc(s)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        if (inList) { html += '</ul>'; inList = false; }
        continue;
      }
      if (line.startsWith('### ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h4>${inline(line.slice(4))}</h4>`;
      } else if (line.startsWith('## ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h3>${inline(line.slice(3))}</h3>`;
      } else if (line.startsWith('# ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h2>${inline(line.slice(2))}</h2>`;
      } else if (line.startsWith('> ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<blockquote class="dossier-quote">${inline(line.slice(2))}</blockquote>`;
      } else if (/^[-*]\s+/.test(line)) {
        if (!inList) { html += '<ul class="ax-dossier-list">'; inList = true; }
        html += `<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`;
      } else if (line === '---') {
        if (inList) { html += '</ul>'; inList = false; }
        html += '<hr style="border:0;border-top:1px solid var(--line);margin:14px 0;">';
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<p>${inline(line)}</p>`;
      }
    }
    if (inList) html += '</ul>';
    return html;
  }

  function init() {
    const mount = document.getElementById('manifesto-mount');
    if (!mount) return;

    const raw = window.TRAVEL_DATA || {};
    const ach = raw.achievements || {};
    const rank = ach.rank || { icon: '🗺️', title: 'Anadolu Kâşifi', desc: '' };
    const nextRank = ach.next_rank || null;
    const badges = Array.isArray(ach.badges) ? ach.badges : [];
    const quotes = Array.isArray(raw.quotes) && raw.quotes.length
      ? raw.quotes
      : [{ quote: 'Dünya bir kitaptır ve seyahat etmeyenler onun sadece bir sayfasını okur.', author: 'Aurelius Augustinus' }];

    let quoteIdx = new Date().getDate() % quotes.length;

    mount.innerHTML = `
      <div class="ax-manifesto-grid">
        <div class="ax-analytics-card">
          <div class="ax-rank-head">
            <div>
              <p class="eyebrow">SEYYAH RÜTBESİ &amp; BAŞARIMLAR</p>
              <h3>${esc(rank.icon)} ${esc(rank.title)}</h3>
              <p style="font-size:0.84rem;color:var(--muted);margin-top:4px;">${esc(rank.desc)}</p>
            </div>
            ${
              nextRank
                ? `<div class="ax-next-rank"><small>Sonraki Mertebe</small><strong>${esc(nextRank.icon)} ${esc(nextRank.title)}</strong><span>+${ach.cities_to_next_rank || 0} il kaldı</span></div>`
                : ''
            }
          </div>

          <div class="ax-badges-grid">
            ${badges
              .map((b) => {
                const pct = b.target ? Math.min(100, Math.round((b.current / b.target) * 100)) : 0;
                return `
                  <div class="ax-badge-card ${b.unlocked ? 'unlocked' : ''}">
                    <div class="ax-badge-top">
                      <span>${esc(b.icon)} <strong>${esc(b.title)}</strong></span>
                      <small>${b.unlocked ? 'Açıldı' : `%${pct}`}</small>
                    </div>
                    <p>${esc(b.desc)}</p>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="ax-analytics-card">
          <div class="ax-quote-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
              <p class="eyebrow" style="margin:0;">GÜNÜN TEFEKKÜR HİKMETİ</p>
              <button type="button" class="btn" id="ax-btn-next-quote">Yeni Hikmet</button>
            </div>
            <blockquote class="dossier-quote" id="ax-daily-quote">"${esc(quotes[quoteIdx].quote)}"</blockquote>
            <div id="ax-daily-author" style="margin-top:8px;font-size:0.82rem;font-weight:700;color:var(--muted);">— ${esc(quotes[quoteIdx].author)}</div>
          </div>

          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--line);">
            <p class="eyebrow">SEYYAH YAZILIM SERİSİ · 7 ÖZGÜN MAKALE</p>
            <div class="ax-essays-list">
              ${ESSAYS.map(
                (e) => `
                <button type="button" class="ax-essay-row" data-essay-file="${esc(e.file)}" data-essay-title="${esc(e.title)}">
                  <span class="ax-essay-num">${e.num}</span>
                  <span class="ax-essay-title">${esc(e.title)}</span>
                  <span class="ax-essay-tag">${esc(e.tag)}</span>
                </button>
              `
              ).join('')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
              <a class="btn" href="travel_map.html" target="_blank" rel="noopener">🗺️ Tam Ekran Folium Haritası ↗</a>
              <a class="btn" href="https://github.com/bahattinyunus/dijitalseyyah/blob/main/ANADOLU_SEYAHATNAMESI.md" target="_blank" rel="noopener">📚 ANADOLU_SEYAHATNAMESI.md ↗</a>
            </div>
          </div>
        </div>
      </div>
    `;

    const nextBtn = mount.querySelector('#ax-btn-next-quote');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        quoteIdx = (quoteIdx + 1) % quotes.length;
        mount.querySelector('#ax-daily-quote').textContent = `"${quotes[quoteIdx].quote}"`;
        mount.querySelector('#ax-daily-author').textContent = `— ${quotes[quoteIdx].author}`;
      });
    }

    mount.querySelectorAll('[data-essay-file]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const file = btn.getAttribute('data-essay-file');
        const title = btn.getAttribute('data-essay-title');
        const backdrop = document.getElementById('dossier-backdrop');
        const modal = document.getElementById('dossier-modal');
        if (!backdrop || !modal) return;

        modal.innerHTML = `
          <div style="padding:20px 24px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px;background:var(--paper-warm);">
            <div>
              <p class="eyebrow" style="margin-bottom:4px;">SEYYAH YAZILIM SERİSİ</p>
              <h2 style="font-family:var(--serif);font-size:1.35rem;">${esc(title)}</h2>
            </div>
            <button type="button" class="btn" id="ax-essay-close">&times; Kapat</button>
          </div>
          <div class="dossier-body ax-essay-reader" id="ax-essay-body">
            <p style="color:var(--muted);">Makale yükleniyor…</p>
          </div>
        `;
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';

        document.getElementById('ax-essay-close').addEventListener('click', () => {
          backdrop.classList.remove('open');
          document.body.style.overflow = '';
        });

        try {
          const res = await fetch(file);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const md = await res.text();
          const bodyEl = document.getElementById('ax-essay-body');
          if (bodyEl) bodyEl.innerHTML = renderSimpleMarkdown(md);
        } catch (err) {
          const bodyEl = document.getElementById('ax-essay-body');
          if (bodyEl) {
            bodyEl.innerHTML = `<p>Makale yüklenemedi. <a class="btn" href="https://github.com/bahattinyunus/dijitalseyyah/blob/main/${esc(file)}" target="_blank" rel="noopener">GitHub'da Oku ↗</a></p>`;
          }
        }
      });
    });
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.manifestoRank = { init };
})();
