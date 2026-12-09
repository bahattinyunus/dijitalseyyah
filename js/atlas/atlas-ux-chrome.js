/* ==========================================================================
   Dijital Seyyah — Archival UX Chrome (v77)
   - 2px terracotta reading progress bar & scroll elevation on sticky header
   - "Keşfet ▾" archival dropdown menu (click, outside click, Escape)
   - IntersectionObserver active section scroll-spy (including dropdown children)
   - Responsive Mobile Navigation Drawer (< 1080px)
   ========================================================================== */
(function () {
  'use strict';

  function init() {
    const header = document.querySelector('.site-header');
    const primaryLinks = Array.from(document.querySelectorAll('.nav-links > a[href^="#"]'));
    const dropdownLinks = Array.from(document.querySelectorAll('.nav-dropdown a[href^="#"]'));
    const allLinks = primaryLinks.concat(dropdownLinks);

    // 1. Reading progress bar & sticky shadow on scroll
    if (header && !document.getElementById('atlas-scroll-bar')) {
      const bar = document.createElement('div');
      bar.id = 'atlas-scroll-bar';
      bar.className = 'atlas-scroll-bar';
      header.appendChild(bar);

      const updateScroll = () => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
        bar.style.width = `${pct.toFixed(1)}%`;
        header.classList.toggle('is-scrolled', window.scrollY > 12);
      };
      window.addEventListener('scroll', updateScroll, { passive: true });
      updateScroll();
    }

    // 2. "Keşfet ▾" Dropdown Popover
    const moreWrap = document.getElementById('nav-more');
    const moreBtn = document.getElementById('btn-nav-more');
    const dropdown = document.getElementById('nav-dropdown');

    const closeDropdown = () => {
      if (!dropdown || !moreBtn) return;
      dropdown.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
    };

    if (moreBtn && dropdown) {
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextOpen = dropdown.hidden;
        dropdown.hidden = !nextOpen;
        moreBtn.setAttribute('aria-expanded', String(nextOpen));
      });
      dropdownLinks.forEach((a) => a.addEventListener('click', closeDropdown));
      document.addEventListener('click', (e) => {
        if (moreWrap && !moreWrap.contains(e.target)) closeDropdown();
      });
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDropdown();
      });
    }

    // 3. Active Section Scroll-Spy
    const sections = allLinks
      .map((a) => ({ a, el: document.querySelector(a.getAttribute('href')) }))
      .filter((x) => x.el);

    if (sections.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = `#${entry.target.id}`;
            let dropdownActive = false;
            primaryLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
            dropdownLinks.forEach((a) => {
              const hit = a.getAttribute('href') === id;
              a.classList.toggle('is-active', hit);
              if (hit) dropdownActive = true;
            });
            if (moreBtn) moreBtn.classList.toggle('is-active', dropdownActive);
          });
        },
        { rootMargin: '-18% 0px -68% 0px', threshold: 0.01 }
      );
      sections.forEach((s) => io.observe(s.el));
    }

    // 4. Responsive Mobile Navigation Drawer
    const actions = document.querySelector('.header-actions');
    if (actions && allLinks.length && !document.getElementById('btn-mobile-nav')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btn-mobile-nav';
      btn.className = 'btn-hdr-icon mobile-nav-btn';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'mobile-nav-drawer');
      btn.setAttribute('aria-label', 'Menüyü aç');
      btn.title = 'Menü';
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
      actions.appendChild(btn);

      const drawer = document.createElement('nav');
      drawer.id = 'mobile-nav-drawer';
      drawer.className = 'mobile-nav-drawer';
      drawer.setAttribute('aria-label', 'Mobil Gezinme');
      drawer.hidden = true;
      drawer.innerHTML = allLinks
        .map((a) => {
          const title = a.querySelector('strong') ? a.querySelector('strong').textContent : a.textContent;
          return `<a href="${a.getAttribute('href')}">${title}</a>`;
        })
        .join('');
      header.insertAdjacentElement('afterend', drawer);

      const closeDrawer = () => {
        drawer.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      };

      btn.addEventListener('click', () => {
        const nextOpen = drawer.hidden;
        drawer.hidden = !nextOpen;
        btn.setAttribute('aria-expanded', String(nextOpen));
      });
      drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeDrawer));
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.uxChrome = { init };
})();
