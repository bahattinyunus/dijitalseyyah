/* ==========================================================================
   Dijital Seyyah — Editoryal Seyahatname Akışı (#storyMap)
   Scroll-driven map storytelling architecture inspired by mapbox/storytelling
   (BSD-3) paired with dnomak/svg-turkiye-haritasi (MIT) 81-province SVG map.
   Registers on window.SEYYAH_MODULES.storyMap = { render(container, ctx) }
   ========================================================================== */
(function () {
  'use strict';

  window.SEYYAH_MODULES = window.SEYYAH_MODULES || {};

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function render(container, ctx) {
    const data = (ctx && ctx.data) || window.TRAVEL_DATA || {};
    const provincesObj = data.provinces || {};
    const visited = Object.entries(provincesObj)
      .map(([key, p]) => ({ key, ...p }))
      .filter((p) => p.visited)
      .sort((a, b) => (a.lng - b.lng) || (a.lat - b.lat));

    let svgMarkup = '';
    try {
      if (window.SEYYAH_MODULES.realTurkeyMapHero) {
        svgMarkup = await window.SEYYAH_MODULES.realTurkeyMapHero.loadTurkeySvg();
      } else {
        const res = await fetch('assets/svg-turkiye-haritasi.svg');
        svgMarkup = await res.text();
      }
    } catch (e) {
      svgMarkup = '<p style="color:var(--ed-text-3)">SVG harita yüklenemedi.</p>';
    }

    container.innerHTML = `
      <div class="storymap-layout">
        <div class="storymap-chapters" id="storymap-chapters">
          <div class="storymap-intro">
            <h2>📖 Editoryal Anadolu Seyahatnamesi</h2>
            <p>Batıdan doğuya ziyaret edilen ${visited.length} ilin hikâyesini aşağı kaydırarak okuyun; sağdaki gerçek 81 il haritası okuduğunuz menzile otomatik olarak odaklanır.</p>
          </div>
          ${visited
            .map(
              (c, idx) => `
            <article class="story-chapter ${idx === 0 ? 'active' : ''}" data-story-plate="${c.plate}" data-story-key="${escapeHtml(c.key)}">
              <img class="story-chapter-img" src="${escapeHtml(c.banner_rel || 'assets/banner.jpg')}" alt="${escapeHtml(c.name)}" loading="lazy" decoding="async" />
              <div class="story-chapter-body">
                <div class="story-chapter-kicker">Bölüm ${idx + 1} / ${visited.length} • ${String(c.plate).padStart(2, '0')} ${escapeHtml(c.region)}</div>
                <h3>${escapeHtml(c.name)}</h3>
                <p class="story-chapter-quote">"${escapeHtml(c.custom_quote || c.quote || '')}"</p>
                <div class="story-chapter-meta">
                  <strong>Öne Çıkan Duraklar:</strong> ${escapeHtml((c.landmarks || []).slice(0, 4).join(' • '))}<br/>
                  <strong>Kütüphane Ofisi:</strong> ${escapeHtml(c.custom_library || c.library || '')}
                </div>
                <a class="rtm-btn active" href="#city/${encodeURIComponent(c.key)}">İl Dosyasını Aç ➔</a>
              </div>
            </article>
          `
            )
            .join('')}
        </div>

        <aside class="storymap-sticky-col">
          <div class="storymap-active-bar">
            <strong id="storymap-active-title">${visited[0] ? `${String(visited[0].plate).padStart(2, '0')} • ${escapeHtml(visited[0].name)}` : 'Anadolu'}</strong>
            <span id="storymap-active-step">Bölüm 1 / ${visited.length}</span>
          </div>
          <div class="rtm-map-stage" id="storymap-svg-stage">
            ${svgMarkup}
          </div>
          <div class="rtm-footer">
            <span>Kaydırdıkça aktif il haritada vurgulanır</span>
            <a class="rtm-btn" href="#dashboard">← Ana Harita</a>
          </div>
        </aside>
      </div>
    `;

    const svgEl = container.querySelector('#storymap-svg-stage svg');
    if (!svgEl) return;

    const visitedPlates = new Set(visited.map((v) => Number(v.plate)));
    const groups = Array.from(svgEl.querySelectorAll('g[data-plakakodu]'));
    groups.forEach((g) => {
      const p = Number(g.getAttribute('data-plakakodu'));
      g.classList.toggle('is-visited', visitedPlates.has(p));
    });

    const activeTitleEl = container.querySelector('#storymap-active-title');
    const activeStepEl = container.querySelector('#storymap-active-step');

    function highlightPlate(plate, idx, name) {
      groups.forEach((g) => {
        g.classList.toggle('is-active', Number(g.getAttribute('data-plakakodu')) === Number(plate));
      });
      if (activeTitleEl) activeTitleEl.textContent = `${String(plate).padStart(2, '0')} • ${name}`;
      if (activeStepEl) activeStepEl.textContent = `Bölüm ${idx + 1} / ${visited.length}`;
    }

    if (visited[0]) {
      highlightPlate(visited[0].plate, 0, visited[0].name);
    }

    const chapters = Array.from(container.querySelectorAll('.story-chapter'));
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const el = entry.target;
              const idx = chapters.indexOf(el);
              chapters.forEach((ch) => ch.classList.toggle('active', ch === el));
              const city = visited[idx];
              if (city) highlightPlate(city.plate, idx, city.name);
            }
          });
        },
        { rootMargin: '-25% 0px -45% 0px', threshold: 0.1 }
      );
      chapters.forEach((ch) => observer.observe(ch));
    }

    // Allow clicking any province on sticky map to jump to its chapter or city
    svgEl.addEventListener('click', (e) => {
      const g = e.target && e.target.closest ? e.target.closest('g[data-plakakodu]') : null;
      if (!g) return;
      const plate = Number(g.getAttribute('data-plakakodu'));
      const targetChapter = chapters.find((ch) => Number(ch.getAttribute('data-story-plate')) === plate);
      if (targetChapter) {
        targetChapter.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  window.SEYYAH_MODULES.storyMap = { render };
})();
