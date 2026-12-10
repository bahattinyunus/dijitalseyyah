/* ==========================================================================
   Dijital Seyyah — 6-Chapter Editorial SPA Router (v78)
   Eliminates endless vertical scrolling by organizing the 14 sections into
   6 focused, museum-grade chapters (Fasıl I–VI) with instant switching,
   deep-link hash routing, bottom chapter pagination, and zero broken anchors.
   ========================================================================== */
(function () {
  'use strict';

  const CHAPTERS = [
    {
      id: 'atlas',
      numeral: 'FASIL I',
      label: 'Genel Merkez',
      title: 'Anadolu Haritası, Telemetri & Külliyat Vitrini',
      epigraph: '“Yol, yalnızca iki şehir arasındaki mesafe değil; insanın kendi ufkunu ölçtüğü bir terâzidir.”',
      sections: ['atlas', 'personal-journey']
    },
    {
      id: 'ecosystem',
      numeral: 'FASIL II',
      label: 'Mimar & 428 Repo',
      title: 'Bahattin Yunus ÇETİN · Mimarlık & Derin Teknoloji Külliyatı',
      epigraph: '“Mimari, önemli olan meseleler hakkındadır; silikondan yörüngeye, Kutadgu Bilig’den Anadolu yollarına tek bir şahitlik çizgisi.”',
      sections: ['ecosystem']
    },
    {
      id: 'provinces',
      numeral: 'FASIL III',
      label: '81 İl & Bölgeler',
      title: 'Yedi Bölge, 81 Menzil & Mukayese',
      epigraph: '“Her şehrin bir sesi, bir taşı, bir de akşam vakti kütüphane penceresinden görünen sükûtu vardır.”',
      sections: ['regions', 'provinces', 'compare']
    },
    {
      id: 'philosophy',
      numeral: 'FASIL IV',
      label: 'İrfan & Kutadgu Bilig',
      title: 'Sefer Der Vatan · Kutadgu Bilig & Tefekkür Kürsüsü',
      epigraph: '“Sefer, dışarıya doğru atılan her adımda insanın kendi içine biraz daha yaklaşmasıdır.”',
      sections: ['philosophy', 'manifesto', 'chronicle']
    },
    {
      id: 'heritage',
      numeral: 'FASIL V',
      label: 'Miras & Kütüphane',
      title: '86 Anıt, Yöresel Sofra & 81 Kütüphane',
      epigraph: '“Taşa işlenen dua mimari olur; kütüphanede okunan satır, o şehrin hafızasına eklenir.”',
      sections: ['monuments', 'culture']
    },
    {
      id: 'expedition',
      numeral: 'FASIL VI',
      label: '5 Gün & Rota',
      title: '5 Gün Kuralı & 2-Opt Sefer Mühendisliği',
      epigraph: '“Bir şehri anlamak için acele değil, beş gün boyunca aynı sabah ışığına uyanmak gerekir.”',
      sections: ['itinerary', 'route']
    },
    {
      id: 'archive',
      numeral: 'FASIL VII',
      label: 'Arşiv & Pasaport',
      title: 'İstatistik, 39 Mühürlü Pasaport & Yarışma',
      epigraph: '“Sayılar bir övünç değil; gidilen yolun şükrü ve henüz varılmamış menzillerin vefâsıdır.”',
      sections: ['analytics', 'passport', 'quiz']
    }
  ];

  const SECTION_TO_CHAPTER = {};
  CHAPTERS.forEach((ch) => {
    ch.sections.forEach((secId) => { SECTION_TO_CHAPTER[secId] = ch.id; });
  });

  function init(api) {
    const shell = document.querySelector('.atlas-shell');
    if (!shell) return;

    let activeId = 'atlas';

    // Create subtle Chapter Masthead Banner (hidden on Fasıl I which has its own Hero)
    let banner = document.getElementById('chapter-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'chapter-banner';
      banner.className = 'chapter-banner';
      shell.insertAdjacentElement('afterbegin', banner);
    }

    // Create Editorial Bottom Chapter Pager (Önceki Fasıl / Fasıl I–VI / Sonraki Fasıl)
    let pager = document.getElementById('chapter-pager');
    if (!pager) {
      pager = document.createElement('nav');
      pager.id = 'chapter-pager';
      pager.className = 'chapter-pager';
      pager.setAttribute('aria-label', 'Fasıl Geçişi');
      shell.appendChild(pager);
    }

    function renderChrome(ch) {
      const idx = CHAPTERS.findIndex((c) => c.id === ch.id);
      const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
      const next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;

      // Masthead banner (skip on Fasıl I since Hero is already prominent)
      if (ch.id === 'atlas') {
        banner.hidden = true;
      } else {
        banner.hidden = false;
        banner.innerHTML = `
          <div class="chapter-banner-inner">
            <span class="chapter-numeral">${ch.numeral} · 0${idx + 1} / 0${CHAPTERS.length}</span>
            <h2 class="chapter-banner-title">${ch.title}</h2>
            <p class="chapter-epigraph">${ch.epigraph}</p>
          </div>
        `;
      }

      // Bottom pager
      pager.innerHTML = `
        <div class="chapter-pager-prev">
          ${prev ? `<button type="button" class="chapter-nav-btn" data-go-chapter="${prev.id}"><span>← ${prev.numeral}</span><strong>${prev.label}</strong></button>` : '<span></span>'}
        </div>
        <div class="chapter-dots" role="tablist" aria-label="Fasıllar">
          ${CHAPTERS.map((c, i) => `
            <button type="button" class="chapter-dot ${c.id === ch.id ? 'active' : ''}" data-go-chapter="${c.id}" title="${c.numeral}: ${c.label}">
              0${i + 1}
            </button>
          `).join('')}
        </div>
        <div class="chapter-pager-next">
          ${next ? `<button type="button" class="chapter-nav-btn align-right" data-go-chapter="${next.id}"><span>${next.numeral} →</span><strong>${next.label}</strong></button>` : '<span></span>'}
        </div>
      `;

      pager.querySelectorAll('[data-go-chapter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activate(btn.getAttribute('data-go-chapter'), { scrollTop: true, pushHash: true });
        });
      });

      // Highlight header & mobile nav links
      document.querySelectorAll('[data-chapter-link]').forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('data-chapter-link') === ch.id);
      });
    }

    function activate(chapterId, opts) {
      const options = opts || {};
      const ch = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
      activeId = ch.id;

      // Show only sections belonging to the active chapter
      const allowed = new Set(ch.sections);
      Array.from(shell.children).forEach((el) => {
        if (el.tagName !== 'SECTION') return;
        const show = allowed.has(el.id);
        el.hidden = !show;
        el.classList.toggle('chapter-visible', show);
      });

      renderChrome(ch);

      if (options.pushHash && history.replaceState) {
        const targetHash = options.targetSection ? `#${options.targetSection}` : `#${ch.id}`;
        history.replaceState(null, '', targetHash);
      }

      if (options.targetSection) {
        const sec = document.getElementById(options.targetSection);
        if (sec) {
          setTimeout(() => sec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
        }
      } else if (options.scrollTop) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      // Notify maps/charts inside newly visible sections
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
        if (api && api.state && api.state.leafletMap && ch.id === 'atlas') {
          api.state.leafletMap.invalidateSize();
        }
      }, 80);
    }

    // Intercept clicks on any [data-chapter-link] or internal section anchor
    document.addEventListener('click', (e) => {
      const chLink = e.target.closest ? e.target.closest('[data-chapter-link]') : null;
      if (chLink) {
        e.preventDefault();
        const cid = chLink.getAttribute('data-chapter-link');
        activate(cid, { scrollTop: true, pushHash: true });
        const drawer = document.getElementById('mobile-nav-drawer');
        if (drawer) drawer.hidden = true;
        return;
      }

      // Intercept any hash link pointing to a section in another chapter
      const anchor = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (anchor) {
        const raw = anchor.getAttribute('href').slice(1);
        if (SECTION_TO_CHAPTER[raw]) {
          e.preventDefault();
          activate(SECTION_TO_CHAPTER[raw], {
            targetSection: raw !== SECTION_TO_CHAPTER[raw] ? raw : null,
            scrollTop: raw === SECTION_TO_CHAPTER[raw],
            pushHash: true
          });
        }
      }
    });

    // Resolve initial hash or hashchange
    function resolveHash() {
      const raw = (window.location.hash || '').replace(/^#/, '');
      if (!raw) {
        activate('atlas', { scrollTop: false, pushHash: false });
        return;
      }
      if (CHAPTERS.some((c) => c.id === raw)) {
        activate(raw, { scrollTop: false, pushHash: false });
      } else if (SECTION_TO_CHAPTER[raw]) {
        activate(SECTION_TO_CHAPTER[raw], { targetSection: raw, pushHash: false });
      } else {
        activate('atlas', { scrollTop: false, pushHash: false });
      }
    }

    window.addEventListener('hashchange', resolveHash);
    resolveHash();

    // Expose router on API so other modules (like Region cards -> Provinces) can switch cleanly
    if (api) {
      api.goChapter = (id, targetSection) => activate(id, { targetSection, scrollTop: !targetSection, pushHash: true });
      api.getActiveChapter = () => activeId;
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.chapterRouter = { init };
})();
