/* ==========================================================================
   Dijital Seyyah — Utopia Cursor Kinematics & Viewport Reveal Engine
   - Featherweight 60fps pointer sheen (--mx, --my) on archival cards (desktop fine pointers)
   - Smooth IntersectionObserver scroll-reveal (.uto-in-view)
   - Strict prefers-reduced-motion compliance, zero layout thrashing
   ========================================================================== */
(function () {
  'use strict';

  var SHEEN_SELECTOR = '.metric-cell, .region-card, .uto-card';
  var REVEAL_SELECTOR = '.uto-card, .region-card, .monument-card';
  var STYLE_ID = 'uto-kinematics-style';
  var READY_CLASS = 'uto-kinematics-ready';
  var IN_VIEW_CLASS = 'uto-in-view';
  var HOVER_CLASS = 'is-uto-hovered';

  var initialized = false;
  var activeCard = null;
  var pendingCard = null;
  var pendingX = 0;
  var pendingY = 0;
  var rafId = 0;
  var mutationRafId = 0;
  var pendingRoots = [];

  var io = null;
  var mo = null;
  var observedSet = typeof WeakSet === 'function' ? new WeakSet() : null;
  var motionQuery = null;
  var pointerQuery = null;
  var pointerBound = false;

  function prefersReducedMotion() {
    return !!(motionQuery && motionQuery.matches);
  }

  function hasFinePointer() {
    if (!pointerQuery) return false;
    return pointerQuery.matches;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      ':where(.uto-card) { position: relative; }',
      ':where(.metric-cell, .region-card, .uto-card)::after {',
      '  content: "";',
      '  position: absolute;',
      '  inset: 0;',
      '  pointer-events: none;',
      '  z-index: 2;',
      '  border-radius: inherit;',
      '  clip-path: inset(0);',
      '  opacity: 0;',
      '  transition: opacity 0.28s ease;',
      '  background: radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(155, 120, 50, 0.12) 0%, rgba(155, 120, 50, 0.04) 44%, transparent 72%);',
      '  background: radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--gold) 13%, transparent) 0%, color-mix(in srgb, var(--gold) 4%, transparent) 44%, transparent 72%);',
      '}',
      ':root[data-theme="dark"] :where(.metric-cell, .region-card, .uto-card)::after {',
      '  background: radial-gradient(250px circle at var(--mx, 50%) var(--my, 50%), rgba(210, 168, 85, 0.16) 0%, rgba(210, 168, 85, 0.05) 45%, transparent 74%);',
      '  background: radial-gradient(250px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--gold) 16%, transparent) 0%, color-mix(in srgb, var(--gold) 5%, transparent) 45%, transparent 74%);',
      '}',
      ':where(.metric-cell, .region-card, .uto-card).' + HOVER_CLASS + '::after {',
      '  opacity: 1;',
      '}',
      ':where(html.' + READY_CLASS + ') :where(.uto-card, .region-card, .monument-card):not(.' + IN_VIEW_CLASS + ') {',
      '  opacity: 0;',
      '  transform: translate3d(0, 14px, 0);',
      '}',
      ':where(html.' + READY_CLASS + ') :where(.uto-card, .region-card, .monument-card) {',
      '  transition: opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1),',
      '              transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),',
      '              box-shadow 0.24s cubic-bezier(0.22, 1, 0.36, 1),',
      '              border-color 0.2s ease;',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  :where(html.' + READY_CLASS + ') :where(.uto-card, .region-card, .monument-card):not(.' + IN_VIEW_CLASS + ') {',
      '    opacity: 1;',
      '    transform: none;',
      '  }',
      '  :where(.metric-cell, .region-card, .uto-card)::after {',
      '    display: none;',
      '  }',
      '}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  function clearActiveSheen() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    pendingCard = null;
    if (activeCard) {
      activeCard.classList.remove(HOVER_CLASS);
      activeCard = null;
    }
  }

  function flushPointerFrame() {
    rafId = 0;
    if (prefersReducedMotion() || !hasFinePointer()) {
      clearActiveSheen();
      return;
    }

    var target = pendingCard && pendingCard.isConnected ? pendingCard : null;
    // Read phase: single layout read before any style/class writes
    var rect = target ? target.getBoundingClientRect() : null;

    // Write phase
    if (activeCard && activeCard !== target) {
      activeCard.classList.remove(HOVER_CLASS);
    }

    if (target && rect && rect.width > 0 && rect.height > 0) {
      var lx = (pendingX - rect.left).toFixed(1) + 'px';
      var ly = (pendingY - rect.top).toFixed(1) + 'px';
      target.style.setProperty('--mx', lx);
      target.style.setProperty('--my', ly);
      if (activeCard !== target) {
        target.classList.add(HOVER_CLASS);
      }
      activeCard = target;
    } else {
      activeCard = null;
    }
  }

  function onPointerMove(e) {
    if (prefersReducedMotion() || !hasFinePointer()) return;
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

    var el = e.target && e.target.closest ? e.target.closest(SHEEN_SELECTOR) : null;
    if (!el && !activeCard) return;

    pendingCard = el;
    pendingX = e.clientX;
    pendingY = e.clientY;

    if (!rafId) {
      rafId = window.requestAnimationFrame(flushPointerFrame);
    }
  }

  function bindPointerTracking() {
    if (pointerBound || prefersReducedMotion() || !hasFinePointer()) return;
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', clearActiveSheen, { passive: true });
    window.addEventListener('blur', clearActiveSheen, { passive: true });
    pointerBound = true;
  }

  function unbindPointerTracking() {
    if (!pointerBound) return;
    document.removeEventListener('pointermove', onPointerMove);
    document.documentElement.removeEventListener('mouseleave', clearActiveSheen);
    window.removeEventListener('blur', clearActiveSheen);
    pointerBound = false;
    clearActiveSheen();
  }

  function markRevealedImmediate(root) {
    var scope = root || document;
    if (scope.matches && scope.matches(REVEAL_SELECTOR)) {
      scope.classList.add(IN_VIEW_CLASS);
    }
    if (!scope.querySelectorAll) return;
    var nodes = scope.querySelectorAll(REVEAL_SELECTOR);
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].classList.add(IN_VIEW_CLASS);
      if (io) io.unobserve(nodes[i]);
    }
  }

  function observeElement(el) {
    if (!el || el.classList.contains(IN_VIEW_CLASS)) return;
    if (prefersReducedMotion() || !io) {
      el.classList.add(IN_VIEW_CLASS);
      return;
    }
    if (observedSet) {
      if (observedSet.has(el)) return;
      observedSet.add(el);
    }
    io.observe(el);
  }

  function scanAndObserve(root) {
    var scope = root || document;
    if (scope.nodeType === 1 && scope.matches && scope.matches(REVEAL_SELECTOR)) {
      observeElement(scope);
    }
    if (!scope.querySelectorAll) return;
    var nodes = scope.querySelectorAll(REVEAL_SELECTOR);
    for (var i = 0; i < nodes.length; i++) {
      observeElement(nodes[i]);
    }
  }

  function flushPendingMutations() {
    mutationRafId = 0;
    if (!pendingRoots.length) return;
    var roots = pendingRoots.splice(0, pendingRoots.length);
    for (var i = 0; i < roots.length; i++) {
      if (roots[i].isConnected) {
        scanAndObserve(roots[i]);
      }
    }
  }

  function setupObservers() {
    if (prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
      document.documentElement.classList.remove(READY_CLASS);
      markRevealedImmediate(document);
      return;
    }

    document.documentElement.classList.add(READY_CLASS);

    if (!io) {
      io = new window.IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            if (entry.isIntersecting || entry.intersectionRatio > 0) {
              entry.target.classList.add(IN_VIEW_CLASS);
              io.unobserve(entry.target);
            }
          }
        },
        {
          root: null,
          rootMargin: '0px 0px -4% 0px',
          threshold: 0.04
        }
      );
    }

    scanAndObserve(document);

    if (!mo && typeof window.MutationObserver === 'function' && document.body) {
      mo = new window.MutationObserver(function (mutations) {
        if (prefersReducedMotion()) return;
        for (var i = 0; i < mutations.length; i++) {
          var added = mutations[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var node = added[j];
            if (node.nodeType === 1) {
              pendingRoots.push(node);
            }
          }
        }
        if (pendingRoots.length && !mutationRafId) {
          mutationRafId = window.requestAnimationFrame(flushPendingMutations);
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  function teardownObservers() {
    if (mutationRafId) {
      window.cancelAnimationFrame(mutationRafId);
      mutationRafId = 0;
    }
    pendingRoots.length = 0;
    if (io) {
      io.disconnect();
      io = null;
    }
    if (mo) {
      mo.disconnect();
      mo = null;
    }
    observedSet = typeof WeakSet === 'function' ? new WeakSet() : null;
  }

  function syncEnvironment() {
    if (prefersReducedMotion()) {
      unbindPointerTracking();
      teardownObservers();
      document.documentElement.classList.remove(READY_CLASS);
      markRevealedImmediate(document);
      return;
    }

    if (hasFinePointer()) {
      bindPointerTracking();
    } else {
      unbindPointerTracking();
    }

    setupObservers();
  }

  function watchMedia(mq, handler) {
    if (!mq) return;
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handler);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(handler);
    }
  }

  function init(_api) {
    if (initialized) {
      scanAndObserve(document);
      return;
    }
    initialized = true;

    motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    pointerQuery = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;

    injectStyles();
    syncEnvironment();

    watchMedia(motionQuery, syncEnvironment);
    watchMedia(pointerQuery, syncEnvironment);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaKinematics = {
    init: init,
    refresh: function () {
      if (initialized) scanAndObserve(document);
    }
  };
})();
