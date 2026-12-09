/* ==========================================================================
   Dijital Seyyah — Kütüphane İnziva & Pomodoro Odak Stüdyosu + Reading Progress
   - Header button "🍅 Odak" opens a clean floating archival Pomodoro card
     paired with all 81 İl Halk Kütüphanesi workspaces (25 / 50 dk)
   - Subtle 2px terracotta reading progress hairline under sticky header
   - Clean "↑ Yukarı" button appearing after 600px scroll
   ========================================================================== */
(function () {
  'use strict';

  const SESS_KEY = 'dijital_seyyah_pomo_sessions_v73';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initReadingProgressAndTop() {
    const bar = document.createElement('div');
    bar.id = 'ax-read-progress';
    bar.className = 'ax-read-progress';
    document.body.appendChild(bar);

    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.id = 'ax-scroll-top';
    topBtn.className = 'ax-scroll-top';
    topBtn.setAttribute('aria-label', 'Yukarı Çık');
    topBtn.textContent = '↑';
    document.body.appendChild(topBtn);

    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    function onScroll() {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.width = `${Math.min(100, (y / max) * 100).toFixed(2)}%`;
      topBtn.classList.toggle('visible', y > 600);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initPomodoro(app) {
    const actions = document.querySelector('.header-actions');
    if (!actions || document.getElementById('ax-btn-pomo')) return;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = 'ax-btn-pomo';
    trigger.className = 'btn-hdr-icon';
    trigger.title = 'İl Halk Kütüphanesi Pomodoro Odak Zamanlayıcısı';
    trigger.setAttribute('aria-label', 'Kütüphane Pomodoro Odak Zamanlayıcısı');
    trigger.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/><path d="M12 2v3"/></svg>';
    actions.insertBefore(trigger, document.getElementById('btn-random'));

    let durationMin = 25;
    let remainingSec = durationMin * 60;
    let timerId = null;
    let sessions = 0;
    try { sessions = Number(localStorage.getItem(SESS_KEY) || 0); } catch (e) {}

    const panel = document.createElement('aside');
    panel.id = 'ax-pomo-panel';
    panel.className = 'ax-pomo-panel';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="ax-pomo-head">
        <span>🏛️ Kütüphane İnziva Odak</span>
        <button type="button" id="ax-pomo-close" aria-label="Kapat">&times;</button>
      </div>
      <select id="ax-pomo-lib" class="select-input" style="width:100%;font-size:0.78rem;">
        ${(app.state.list || [])
          .map(
            (p) =>
              `<option value="${esc(p.key)}">${String(p.plate).padStart(2, '0')} ${esc(p.name)} — ${esc((p.custom_library || p.library || 'İl Halk Kütüphanesi').slice(0, 36))}</option>`
          )
          .join('')}
      </select>
      <div class="ax-pomo-clock" id="ax-pomo-clock">25:00</div>
      <div class="ax-pomo-modes">
        <button type="button" class="btn active" data-pmin="25">25 dk</button>
        <button type="button" class="btn" data-pmin="50">50 dk</button>
        <button type="button" class="btn" data-pmin="10">10 dk Mola</button>
      </div>
      <div class="ax-pomo-actions">
        <button type="button" class="btn btn-ink" id="ax-pomo-start" style="flex:1;">▶ Başlat</button>
        <button type="button" class="btn" id="ax-pomo-reset">↺</button>
      </div>
      <div class="ax-pomo-foot">Tamamlanan Seans: <strong id="ax-pomo-sess">${sessions}</strong></div>
    `;
    document.body.appendChild(panel);

    const clockEl = panel.querySelector('#ax-pomo-clock');
    const startBtn = panel.querySelector('#ax-pomo-start');
    const sessEl = panel.querySelector('#ax-pomo-sess');

    function fmt(sec) {
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      return `${m}:${s}`;
    }

    function stopTimer() {
      if (timerId) { clearInterval(timerId); timerId = null; }
      startBtn.textContent = '▶ Başlat';
      trigger.classList.remove('active');
    }

    trigger.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
    });
    panel.querySelector('#ax-pomo-close').addEventListener('click', () => { panel.hidden = true; });

    panel.querySelectorAll('[data-pmin]').forEach((b) => {
      b.addEventListener('click', () => {
        stopTimer();
        durationMin = Number(b.getAttribute('data-pmin')) || 25;
        remainingSec = durationMin * 60;
        clockEl.textContent = fmt(remainingSec);
        panel.querySelectorAll('[data-pmin]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });

    startBtn.addEventListener('click', () => {
      if (timerId) {
        stopTimer();
        return;
      }
      startBtn.textContent = '⏸ Duraklat';
      trigger.classList.add('active');
      timerId = setInterval(() => {
        remainingSec -= 1;
        clockEl.textContent = fmt(Math.max(0, remainingSec));
        if (remainingSec <= 0) {
          stopTimer();
          sessions += 1;
          sessEl.textContent = String(sessions);
          try { localStorage.setItem(SESS_KEY, String(sessions)); } catch (e) {}
          remainingSec = durationMin * 60;
          clockEl.textContent = fmt(remainingSec);
        }
      }, 1000);
    });

    panel.querySelector('#ax-pomo-reset').addEventListener('click', () => {
      stopTimer();
      remainingSec = durationMin * 60;
      clockEl.textContent = fmt(remainingSec);
    });
  }

  function init(app) {
    initReadingProgressAndTop();
    initPomodoro(app);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.libraryPomodoro = { init };
})();
