/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi
   Extension: Heritage Curator (#monuments search, category counts, province jump)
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

  function normTr(str) {
    if (!str) return '';
    return String(str)
      .replace(/İ/g, 'i')
      .replace(/I/g, 'ı')
      .toLowerCase()
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/û/g, 'u')
      .trim();
  }

  function resolveProvince(provinces, provKey) {
    if (!provKey) return { key: '', name: '' };
    const entry = provinces && provinces[provKey];
    const name = entry && entry.name ? entry.name : provKey.split('/').pop() || '';
    return { key: provKey, name };
  }

  function init(app) {
    if (!app || !app.state) return;

    const section = document.getElementById('monuments');
    const grid = document.getElementById('monuments-grid');
    if (!section || !grid) return;

    const filterRight = section.querySelector('.section-head .filter-right');
    let searchInput = document.getElementById('ax-mon-search');
    if (filterRight && !searchInput) {
      searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.id = 'ax-mon-search';
      searchInput.className = 'search-input';
      searchInput.placeholder = 'Anıt veya il ara…';
      searchInput.setAttribute('aria-label', 'Anıt veya il ara');
      filterRight.prepend(searchInput);
    }

    const monuments = Array.isArray(app.state.monuments) ? app.state.monuments : [];
    const provinces = app.state.provinces || {};

    // Update category buttons with exact catalog counts
    const counts = Object.create(null);
    monuments.forEach((m) => {
      if (m && m.category) {
        counts[m.category] = (counts[m.category] || 0) + 1;
      }
    });

    const catButtons = Array.from(section.querySelectorAll('[data-mon-cat]'));
    catButtons.forEach((btn) => {
      const cat = btn.getAttribute('data-mon-cat');
      const count = cat === 'all' ? monuments.length : (counts[cat] || 0);
      const baseLabel = btn.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
      btn.textContent = `${baseLabel} (${count})`;
    });

    function render() {
      const activeCat = app.state.monCat || 'all';
      const query = normTr(searchInput ? searchInput.value : '');

      const shown = monuments.filter((m) => {
        if (!m) return false;
        if (activeCat !== 'all' && m.category !== activeCat) return false;
        if (query) {
          const provNames = (Array.isArray(m.provinces) ? m.provinces : [])
            .map((pk) => resolveProvince(provinces, pk).name)
            .filter(Boolean)
            .join(' ');
          const haystack = normTr(`${m.title || ''} ${m.category || ''} ${provNames}`);
          if (!haystack.includes(query)) return false;
        }
        return true;
      });

      if (!shown.length) {
        grid.innerHTML =
          '<p class="ax-mon-empty" style="grid-column:1/-1;padding:28px;text-align:center;color:var(--muted);">Arama kriterlerine uygun anıt bulunamadı.</p>';
        return;
      }

      grid.innerHTML = shown
        .map((m) => {
          const primaryKey = Array.isArray(m.provinces) && m.provinces.length ? m.provinces[0] : '';
          const prov = resolveProvince(provinces, primaryKey);
          const cap = `${m.title || ''} — ${m.category || ''}`;
          const provBtnHtml = prov.key
            ? `<button type="button" class="ax-mon-prov-btn" data-prov-key="${esc(prov.key)}">📍 ${esc(prov.name)} ➔</button>`
            : '';

          return `
            <figure class="mon-card" data-lb-src="${esc(m.src)}" data-lb-cap="${esc(cap)}">
              <img src="${esc(m.src)}" alt="${esc(m.title)}" loading="lazy" decoding="async">
              <figcaption class="mon-overlay">
                <div class="mon-cat">${esc(m.category)}</div>
                <h4>${esc(m.title)}</h4>
                ${provBtnHtml}
              </figcaption>
            </figure>
          `;
        })
        .join('');

      grid.querySelectorAll('.ax-mon-prov-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const provKey = btn.getAttribute('data-prov-key');
          if (provKey && typeof app.openDossier === 'function') {
            app.openDossier(provKey);
          }
        });
      });

      grid.querySelectorAll('.mon-card').forEach((card) => {
        card.addEventListener('click', () => {
          const src = card.getAttribute('data-lb-src');
          const cap = card.getAttribute('data-lb-cap');
          if (src && typeof app.openLightbox === 'function') {
            app.openLightbox(src, cap || '');
          }
        });
      });
    }

    if (searchInput && !searchInput.dataset.axBound) {
      searchInput.dataset.axBound = '1';
      searchInput.addEventListener('input', render);
      searchInput.addEventListener('search', render);
    }

    catButtons.forEach((btn) => {
      if (!btn.dataset.axBound) {
        btn.dataset.axBound = '1';
        btn.addEventListener('click', () => {
          app.state.monCat = btn.getAttribute('data-mon-cat') || 'all';
          catButtons.forEach((b) => b.classList.toggle('active', b === btn));
          render();
        });
      }
    });

    app.renderMonuments = render;
    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.heritageCurator = { init };
})();
