/* ==========================================================================
   Dijital Seyyah — 5 Gün Kuralı (GSB Seyahatsever Itinerary Planner) (v76)
   Generates a structured 5-day archival schedule for ANY of the 81 provinces
   using real libraries, landmarks, specialties, quotes, monuments & nearest
   unvisited transition suggestions, with Markdown (.md) export.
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

  function downloadMd(filename, text) {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  function buildDays(p, mons, nextNeighbors) {
    const lm = Array.isArray(p.landmarks) && p.landmarks.length ? p.landmarks : ['Tarihî Şehir Merkezi', 'Ulu Cami', 'Arkeoloji Müzesi', 'Eski Çarşı', 'Seyir Tepesi'];
    const sp = Array.isArray(p.specialties) && p.specialties.length ? p.specialties : ['Yöresel Çorba', 'Ana Yemek', 'Tatlı'];
    const lib = p.custom_library || p.library || `${p.name} İl Halk Kütüphanesi`;
    const nextHint = nextNeighbors[0]
      ? `${nextNeighbors[0].name} (~${nextNeighbors[0].km} km karayolu)`
      : 'Bir sonraki Anadolu menzili';

    return [
      {
        day: '1. Gün',
        theme: 'Varış, Kütüphane Kurulumu & İlk Keşif',
        morning: `GSB Seyahatsever yurduna yerleşme ve ${lib} okuma salonunda çalışma masası kurulumu (Wi-Fi & kaynak taraması).`,
        afternoon: `İlk temas durağı: ${lm[0] || p.name + ' Merkez'}${lm[1] ? ` ve ${lm[1]}` : ''} yürüyüşü.`,
        evening: `Şehrin ilk lezzet durağı: ${sp[0]} tadımı ve ilk izlenim notları.`
      },
      {
        day: '2. Gün',
        theme: 'Derin İlim Mesaisi & Kadim Mimari',
        morning: `09:00–13:00 — ${lib} bünyesinde odaklanmış yazılım, okuma ve repo dokümantasyonu (4 Pomodoro).`,
        afternoon: `Mimari miras rotası: ${lm[1] || lm[0]}${lm[2] ? ` ➔ ${lm[2]}` : ''} fotoğraf çekimi ve tarihî notlar.`,
        evening: `Akşam sofrası: ${sp[1] || sp[0]} eşliğinde yerel esnaf ve çarşı sohbeti.`
      },
      {
        day: '3. Gün',
        theme: 'Tam Gün Saha Keşfi & Çevre Menzilleri',
        morning: `Erken sabah ışığında ${lm[2] || lm[0]} ve çevresindeki tarihî doku ziyareti.`,
        afternoon: `Şehrin öne çıkan kültür durağı: ${lm[3] || lm[lm.length - 1]}${mons[0] ? ` (Arşiv Anıtı: ${mons[0].title})` : ''}.`,
        evening: `Gastronomi keşfi: ${sp[2] || sp[0]} ve gün batımında tefekkür yürüyüşü.`
      },
      {
        day: '4. Gün',
        theme: 'Kodlama, Arşivleme & Yerel Kültür',
        morning: `09:00–13:30 — ${lib} salonunda çekilen fotoğrafların işlenmesi ve GitHub seyahatname commit hazırlığı.`,
        afternoon: `Gizli köşeler: ${lm[4] || lm[lm.length - 1]} ve şehrin sahafları / yerel kültür merkezleri.`,
        evening: `Geleneksel tatlar: ${sp[3] || sp[sp.length - 1]} ve gece yürüyüşü.`
      },
      {
        day: '5. Gün',
        theme: 'Tefekkür, Veda & Yeni Menzile Hareket',
        morning: `Sabah şükür yürüyüşü, ${p.name} README.md seyahatname kaydının son düzenlemesi.`,
        afternoon: `Son kahve molası ve bir sonraki hedefe geçiş planı: ${nextHint}.`,
        evening: `Yolculuk defterinin mühürlenmesi ve yeni menzile uğurlanış.`
      }
    ];
  }

  function toMarkdown(p, days, nextNeighbors) {
    const lines = [
      `# ${String(p.plate).padStart(2, '0')} ${p.name} — 5 Gün Kuralı Sefer Programı`,
      '',
      `- **Bölge:** ${p.region}`,
      `- **Kütüphane Ofisi:** ${p.custom_library || p.library || `${p.name} İl Halk Kütüphanesi`}`,
      `- **Durum:** ${p.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor'}`,
      `- **Öne Çıkan Miras:** ${(p.landmarks || []).join(', ')}`,
      `- **Yöresel Tatlar:** ${(p.specialties || []).join(', ')}`,
      '',
      '## Günlük Program',
      ''
    ];
    days.forEach((d) => {
      lines.push(`### ${d.day}: ${d.theme}`);
      lines.push(`- **Sabah:** ${d.morning}`);
      lines.push(`- **Öğleden Sonra:** ${d.afternoon}`);
      lines.push(`- **Akşam:** ${d.evening}`);
      lines.push('');
    });
    if (nextNeighbors.length) {
      lines.push('## Sonraki En Yakın Keşfedilmemiş Menziller');
      nextNeighbors.forEach((n) => {
        lines.push(`- **${String(n.plate).padStart(2, '0')} ${n.name}** (${n.region}) — ~${n.km} km`);
      });
      lines.push('');
    }
    lines.push('---');
    lines.push('*Dijital Seyyah — Bahattin Yunus | GSB Seyahatsever 5 Gün Kuralı*');
    return lines.join('\n');
  }

  function init(api) {
    const mount = document.getElementById('itinerary-mount');
    if (!mount || !api || !api.state || !api.state.list.length) return;

    let selectedKey = api.state.provinces['07_GuneydoguAnadolu/Mardin']
      ? '07_GuneydoguAnadolu/Mardin'
      : api.state.list[0].key;

    function getNearestUnvisited(p) {
      const calcKm = api.roadKm || (() => 120);
      return api.state.list
        .filter((other) => other.key !== p.key && !other.visited)
        .map((other) => ({ ...other, km: calcKm(p, other) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 3);
    }

    function render() {
      const p = api.state.list.find((item) => item.key === selectedKey) || api.state.list[0];
      const mons = api.state.monByKey[p.key] || [];
      const neighbors = getNearestUnvisited(p);
      const days = buildDays(p, mons, neighbors);
      const lib = p.custom_library || p.library || `${p.name} İl Halk Kütüphanesi`;

      mount.innerHTML = `
        <div class="itinerary-shell">
          <div class="itinerary-toolbar">
            <div class="itinerary-picker-group">
              <label for="itinerary-city-select" class="itinerary-label">Hedef İl:</label>
              <select id="itinerary-city-select" class="select-input">
                ${api.state.list.map((c) => `<option value="${esc(c.key)}" ${c.key === p.key ? 'selected' : ''}>${String(c.plate).padStart(2, '0')} · ${esc(c.name)} (${c.visited ? 'Gezildi' : 'Bekliyor'})</option>`).join('')}
              </select>
              <button type="button" class="btn" id="btn-itin-random">Rastgele Bekleyen İl</button>
            </div>
            <div class="itinerary-actions">
              <button type="button" class="btn" id="btn-itin-dossier">İl Dosyasını Aç</button>
              <button type="button" class="btn btn-ink" id="btn-itin-md">Markdown (.md) İndir</button>
            </div>
          </div>

          <div class="itinerary-hero">
            <div class="itinerary-hero-img">
              <img src="${esc(p.banner_rel || 'assets/banner.jpg')}" alt="${esc(p.name)}" loading="lazy" decoding="async">
              <span class="city-plate-tag">${String(p.plate).padStart(2, '0')}</span>
              <span class="city-status-tag ${p.visited ? 'visited' : ''}">${p.visited ? 'Gezildi' : 'Hedef Menzil'}</span>
            </div>
            <div class="itinerary-hero-meta">
              <p class="eyebrow">${esc(p.region)} · 5 GÜN KURALI</p>
              <h3>${esc(p.name)} 5 Günlük Sefer Planı</h3>
              <p class="itinerary-lib"><strong>Kütüphane Ofisi:</strong> ${esc(lib)}</p>
              <p class="itinerary-quote">${esc((p.custom_quote || p.quote || '').slice(0, 180))}</p>
              <div class="itinerary-chips">
                <span>${(p.landmarks || []).length} Miras Durağı</span>
                <span>${(p.specialties || []).length} Yöresel Lezzet</span>
                <span>20 Saat Kütüphane Mesaisi</span>
              </div>
            </div>
          </div>

          <div class="itinerary-days-grid">
            ${days.map((d) => `
              <article class="itin-day-card">
                <div class="itin-day-head">
                  <span class="itin-day-num">${esc(d.day)}</span>
                  <h4>${esc(d.theme)}</h4>
                </div>
                <ul class="itin-slots">
                  <li><strong>Sabah · İlim:</strong> ${esc(d.morning)}</li>
                  <li><strong>Öğleden Sonra · Miras:</strong> ${esc(d.afternoon)}</li>
                  <li><strong>Akşam · Sofra &amp; Tefekkür:</strong> ${esc(d.evening)}</li>
                </ul>
              </article>
            `).join('')}
          </div>

          ${neighbors.length ? `
            <div class="itinerary-next">
              <div class="itinerary-next-title">5. Gün Sonrası En Yakın Keşfedilmemiş Geçişler:</div>
              <div class="itinerary-next-list">
                ${neighbors.map((n) => `
                  <button type="button" class="btn itin-jump-btn" data-itin-key="${esc(n.key)}">
                    ${String(n.plate).padStart(2, '0')} ${esc(n.name)} · ~${n.km} km ➔
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;

      const sel = document.getElementById('itinerary-city-select');
      if (sel) {
        sel.addEventListener('change', (e) => {
          selectedKey = e.target.value;
          render();
        });
      }

      const btnRand = document.getElementById('btn-itin-random');
      if (btnRand) {
        btnRand.addEventListener('click', () => {
          const pool = api.state.list.filter((c) => !c.visited);
          const src = pool.length ? pool : api.state.list;
          selectedKey = src[Math.floor(Math.random() * src.length)].key;
          render();
        });
      }

      const btnDossier = document.getElementById('btn-itin-dossier');
      if (btnDossier) btnDossier.addEventListener('click', () => api.openDossier(p.key));

      const btnMd = document.getElementById('btn-itin-md');
      if (btnMd) {
        btnMd.addEventListener('click', () => {
          const slug = (p.slug || p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
          downloadMd(`${String(p.plate).padStart(2, '0')}-${slug}-5-gun-programi.md`, toMarkdown(p, days, neighbors));
        });
      }

      mount.querySelectorAll('[data-itin-key]').forEach((b) => {
        b.addEventListener('click', () => {
          selectedKey = b.getAttribute('data-itin-key');
          render();
        });
      });
    }

    render();
    window.addEventListener('anadolu:state-updated', render);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.fiveDayPlanner = { init };
})();
