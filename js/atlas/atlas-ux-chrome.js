/* ==========================================================================
   Dijital Seyyah — Archival UX Chrome (v78)
   - 2px terracotta reading progress bar & scroll elevation on sticky header
   - Responsive Mobile Navigation Drawer (< 1080px) synced with 6-chapter router
   ========================================================================== */
(function () {
  'use strict';

  function init() {
    const header = document.querySelector('.site-header');
    const chapterLinks = Array.from(document.querySelectorAll('.nav-links a[data-chapter-link]'));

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

    // 2. Responsive Mobile Navigation Drawer
    const actions = document.querySelector('.header-actions');
    if (actions && chapterLinks.length && !document.getElementById('btn-mobile-nav')) {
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
      drawer.setAttribute('aria-label', 'Mobil Fasıl Gezinmesi');
      drawer.hidden = true;
      drawer.innerHTML = chapterLinks
        .map((a) => `<a href="${a.getAttribute('href')}" data-chapter-link="${a.getAttribute('data-chapter-link')}">${a.textContent}</a>`)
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
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
    }

    // 3. Refined Scroll-to-Top Floating Button (sits cleanly above Seyyah AI FAB)
    if (!document.getElementById('atlas-top-btn')) {
      const topBtn = document.createElement('button');
      topBtn.type = 'button';
      topBtn.id = 'atlas-top-btn';
      topBtn.className = 'atlas-top-btn';
      topBtn.title = 'Yukarı Çık';
      topBtn.setAttribute('aria-label', 'Sayfa başına dön');
      topBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>';
      topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
      document.body.appendChild(topBtn);

      const syncTop = () => topBtn.classList.toggle('is-visible', window.scrollY > 380);
      window.addEventListener('scroll', syncTop, { passive: true });
      syncTop();
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.uxChrome = { init };
})();
