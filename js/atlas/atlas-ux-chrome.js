/* ==========================================================================
   Dijital Seyyah — Archival UX Chrome (v76)
   - 2px terracotta reading progress bar on sticky header
   - IntersectionObserver active section scroll-spy on .nav-links
   - Responsive Mobile Navigation Drawer (< 980px)
   - Floating Back-to-Top pill
   ========================================================================== */
(function () {
  'use strict';

  function init() {
    const header = document.querySelector('.site-header');
    const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));

    // 1. Reading progress bar
    if (header && !document.getElementById('atlas-scroll-bar')) {
      const bar = document.createElement('div');
      bar.id = 'atlas-scroll-bar';
      bar.className = 'atlas-scroll-bar';
      header.appendChild(bar);

      const updateBar = () => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
        bar.style.width = `${pct.toFixed(1)}%`;
      };
      window.addEventListener('scroll', updateBar, { passive: true });
      updateBar();
    }

    // 2. Active Section Scroll-Spy
    const sections = navLinks
      .map((a) => ({ a, el: document.querySelector(a.getAttribute('href')) }))
      .filter((x) => x.el);

    if (sections.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = `#${entry.target.id}`;
            navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
          });
        },
        { rootMargin: '-18% 0px -68% 0px', threshold: 0.01 }
      );
      sections.forEach((s) => io.observe(s.el));
    }

    // 3. Mobile Navigation Drawer
    const actions = document.querySelector('.header-actions');
    if (actions && navLinks.length && !document.getElementById('btn-mobile-nav')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btn-mobile-nav';
      btn.className = 'btn mobile-nav-btn';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'mobile-nav-drawer');
      btn.textContent = 'Menü';
      actions.appendChild(btn);

      const drawer = document.createElement('nav');
      drawer.id = 'mobile-nav-drawer';
      drawer.className = 'mobile-nav-drawer';
      drawer.setAttribute('aria-label', 'Mobil Gezinme');
      drawer.hidden = true;
      drawer.innerHTML = navLinks
        .map((a) => `<a href="${a.getAttribute('href')}">${a.textContent}</a>`)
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

    // 4. Floating Back-to-Top Pill
    if (!document.getElementById('btn-back-top')) {
      const topBtn = document.createElement('button');
      topBtn.type = 'button';
      topBtn.id = 'btn-back-top';
      topBtn.className = 'back-top-pill';
      topBtn.setAttribute('aria-label', 'Sayfanın başına dön');
      topBtn.innerHTML = '↑ Yukarı';
      document.body.appendChild(topBtn);

      topBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      const toggleTop = () => {
        topBtn.classList.toggle('visible', window.scrollY > 420);
      };
      window.addEventListener('scroll', toggleTop, { passive: true });
      toggleTop();
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.uxChrome = { init };
})();
