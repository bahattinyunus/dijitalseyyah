(function () {
  'use strict';

  const STYLE_ID = 'uto-voice-styles';
  const BAR_ID = 'uto-voice-bar';
  const SPEEDS = [0.9, 1.0, 1.15];

  const ICON_SPEAKER =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
    '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
    '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
    '</svg>';

  const ICON_STOP =
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<rect x="5" y="5" width="14" height="14" rx="2"></rect>' +
    '</svg>';

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanSpeechText(val) {
    if (!val) return '';
    return String(val)
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`~#>]+/g, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function splitIntoChunks(parts) {
    const out = [];
    const maxLen = 220;

    parts.forEach((raw) => {
      const text = String(raw || '').trim();
      if (!text) return;

      const sentences = text.split(/(?<=[.!?…;:])\s+/);
      let buffer = '';

      sentences.forEach((sentence) => {
        const s = sentence.trim();
        if (!s) return;

        if (s.length > maxLen) {
          if (buffer) {
            out.push(buffer);
            buffer = '';
          }
          const words = s.split(/\s+/);
          let line = '';
          words.forEach((w) => {
            if (line && line.length + w.length + 1 > maxLen) {
              out.push(line);
              line = w;
            } else {
              line = line ? line + ' ' + w : w;
            }
          });
          if (line) out.push(line);
          return;
        }

        if (buffer && buffer.length + s.length + 1 > maxLen) {
          out.push(buffer);
          buffer = s;
        } else {
          buffer = buffer ? buffer + ' ' + s : s;
        }
      });

      if (buffer) out.push(buffer);
    });

    return out;
  }

  function ensurePeriod(str) {
    if (!str) return '';
    return /[.!?…]$/.test(str) ? str : str + '.';
  }

  function buildNarrationParts(city) {
    if (!city) return [];
    const parts = [];

    const name = cleanSpeechText(city.name);
    const region = cleanSpeechText(city.region);
    if (name && region) {
      parts.push(ensurePeriod(`${name}, ${region} Bölgesi`));
    } else if (name) {
      parts.push(ensurePeriod(name));
    }

    const quote = cleanSpeechText(city.custom_quote || city.quote);
    if (quote) {
      parts.push(ensurePeriod(quote));
    }

    const history = cleanSpeechText(city.history);
    if (history) {
      parts.push(ensurePeriod(`Tarihsel arka plan. ${history}`));
    }

    const landmarks = Array.isArray(city.landmarks)
      ? city.landmarks.map(cleanSpeechText).filter(Boolean)
      : [];
    if (landmarks.length) {
      parts.push(ensurePeriod(`Öne çıkan duraklar: ${landmarks.join(', ')}`));
    }

    const reflection = cleanSpeechText(city.reflection);
    if (reflection) {
      parts.push(ensurePeriod(`Seyyahın not defterinden. ${reflection}`));
    }

    return parts;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .dossier-ai-btn.dossier-voice-btn {
        gap: 6px;
        font-family: var(--sans);
      }
      .dossier-ai-btn + .dossier-voice-btn,
      .dossier-voice-btn + .dossier-ai-btn {
        margin-left: 8px;
      }
      .dossier-ai-btn.dossier-voice-btn.is-speaking {
        background: var(--red);
        border-color: var(--red);
        color: #fff;
      }
      .dossier-ai-btn.dossier-voice-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      #${BAR_ID} {
        position: fixed;
        left: 20px;
        bottom: 20px;
        z-index: 95;
        display: none;
        align-items: center;
        gap: 12px;
        max-width: calc(100vw - 40px);
        padding: 10px 14px;
        border-radius: 10px;
        border: 1px solid var(--line-strong);
        background: var(--surface);
        color: var(--ink);
        box-shadow: 0 12px 32px rgba(20, 20, 20, 0.18);
        font-family: var(--sans);
      }
      :root[data-theme="dark"] #${BAR_ID} {
        background: var(--paper-warm);
        border-color: var(--line);
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.48);
      }
      #${BAR_ID}.is-visible {
        display: flex;
      }

      .uto-voice-meta {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
      }
      .uto-voice-pulse {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--red);
        flex-shrink: 0;
        box-shadow: 0 0 0 0 rgba(184, 66, 50, 0.55);
        animation: utoVoicePulse 1.6s infinite;
      }
      @keyframes utoVoicePulse {
        0% { box-shadow: 0 0 0 0 rgba(184, 66, 50, 0.55); }
        70% { box-shadow: 0 0 0 7px rgba(184, 66, 50, 0); }
        100% { box-shadow: 0 0 0 0 rgba(184, 66, 50, 0); }
      }
      .uto-voice-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .uto-voice-kicker {
        font-size: 0.62rem;
        font-weight: 700;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        color: var(--gold);
        line-height: 1.1;
      }
      .uto-voice-city {
        font-family: var(--serif);
        font-size: 0.96rem;
        font-weight: 600;
        color: var(--ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 190px;
      }

      .uto-voice-speeds {
        display: inline-flex;
        align-items: center;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--paper);
        padding: 2px;
        gap: 2px;
        flex-shrink: 0;
      }
      .uto-voice-speed-btn {
        border: 0;
        background: transparent;
        color: var(--muted);
        font-size: 0.7rem;
        font-weight: 600;
        padding: 3px 6px;
        border-radius: 4px;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease;
      }
      .uto-voice-speed-btn:hover {
        color: var(--ink);
        background: var(--paper-warm);
      }
      .uto-voice-speed-btn.is-active {
        background: var(--line-strong);
        color: var(--paper);
      }

      .uto-voice-stop {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        border: 1px solid var(--red);
        background: var(--red);
        color: #fff;
        font-size: 0.74rem;
        font-weight: 600;
        padding: 5px 10px;
        border-radius: 6px;
        cursor: pointer;
        flex-shrink: 0;
        transition: opacity 0.15s ease;
      }
      .uto-voice-stop:hover {
        opacity: 0.88;
      }

      @media (max-width: 640px) {
        #${BAR_ID} {
          left: 12px;
          bottom: 14px;
          max-width: calc(100vw - 24px);
          padding: 8px 10px;
          gap: 8px;
          flex-wrap: wrap;
        }
        .uto-voice-city {
          max-width: 140px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaVoice = {
    init(api) {
      if (!api || this._initialized) return;
      this._initialized = true;

      injectStyles();

      const synth =
        typeof window !== 'undefined' && 'speechSynthesis' in window
          ? window.speechSynthesis
          : null;
      const speechSupported =
        Boolean(synth) && typeof window.SpeechSynthesisUtterance === 'function';

      let currentKey = null;
      let currentCity = null;
      let isSpeaking = false;
      let currentRate = 1.0;
      let chunks = [];
      let chunkIndex = 0;
      let playbackToken = 0;
      let cachedTrVoice = null;
      let activeUtterance = null;
      let rateTimer = null;

      function resolveTrVoice() {
        if (!synth || typeof synth.getVoices !== 'function') return null;
        const voices = synth.getVoices() || [];
        if (!voices.length) return cachedTrVoice;

        const exact = voices.find(
          (v) => v.lang && v.lang.toLowerCase().replace('_', '-') === 'tr-tr'
        );
        const partial =
          exact ||
          voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('tr'));
        if (partial) cachedTrVoice = partial;
        return cachedTrVoice;
      }

      if (synth) {
        resolveTrVoice();
        if (typeof synth.addEventListener === 'function') {
          synth.addEventListener('voiceschanged', resolveTrVoice);
        } else if ('onvoiceschanged' in synth) {
          synth.onvoiceschanged = resolveTrVoice;
        }
      }

      function lookupCity(key) {
        if (!key || !api.state) return null;
        if (api.state.provinces && api.state.provinces[key]) {
          return api.state.provinces[key];
        }
        if (Array.isArray(api.state.list)) {
          return api.state.list.find((p) => p.key === key) || null;
        }
        return null;
      }

      function syncDossierButton() {
        const modal = document.getElementById('dossier-modal');
        if (!modal) return;
        const btn = modal.querySelector('.dossier-voice-btn');
        if (!btn) return;

        const activeHere = isSpeaking && btn.getAttribute('data-city-key') === currentKey;
        btn.classList.toggle('is-speaking', activeHere);
        btn.setAttribute('aria-pressed', activeHere ? 'true' : 'false');
        btn.innerHTML = activeHere
          ? `${ICON_STOP}<span>Durdur</span>`
          : `${ICON_SPEAKER}<span>Sesli Dinle</span>`;
      }

      function ensureBar() {
        let bar = document.getElementById(BAR_ID);
        if (bar) return bar;

        bar = document.createElement('aside');
        bar.id = BAR_ID;
        bar.setAttribute('role', 'region');
        bar.setAttribute('aria-label', 'Sesli Anlatım Denetimi');
        bar.hidden = true;
        document.body.appendChild(bar);
        return bar;
      }

      function renderBar() {
        const bar = ensureBar();
        if (!isSpeaking || !currentCity) {
          bar.classList.remove('is-visible');
          bar.hidden = true;
          bar.innerHTML = '';
          return;
        }

        const plateLabel = currentCity.plate
          ? String(currentCity.plate).padStart(2, '0') + ' · '
          : '';
        const cityLabel = `${plateLabel}${currentCity.name || ''}`;

        bar.innerHTML = `
          <div class="uto-voice-meta">
            <span class="uto-voice-pulse" aria-hidden="true"></span>
            <div class="uto-voice-text">
              <span class="uto-voice-kicker">Sesli Anlatım</span>
              <span class="uto-voice-city" title="${esc(cityLabel)}">${esc(cityLabel)}</span>
            </div>
          </div>
          <div class="uto-voice-speeds" role="group" aria-label="Anlatım Hızı">
            ${SPEEDS.map(
              (spd) => `
              <button
                type="button"
                class="uto-voice-speed-btn${spd === currentRate ? ' is-active' : ''}"
                data-uto-rate="${esc(spd)}"
                aria-pressed="${spd === currentRate ? 'true' : 'false'}"
              >${esc(spd)}x</button>
            `
            ).join('')}
          </div>
          <button type="button" class="uto-voice-stop" data-uto-stop="1" aria-label="Anlatımı durdur">
            ${ICON_STOP}<span>Durdur</span>
          </button>
        `;

        bar.hidden = false;
        bar.classList.add('is-visible');

        bar.querySelectorAll('[data-uto-rate]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const nextRate = parseFloat(btn.getAttribute('data-uto-rate'));
            if (!Number.isNaN(nextRate)) setRate(nextRate);
          });
        });

        const stopBtn = bar.querySelector('[data-uto-stop]');
        if (stopBtn) {
          stopBtn.addEventListener('click', () => stopNarration());
        }
      }

      function stopNarration() {
        playbackToken += 1;
        if (rateTimer) {
          clearTimeout(rateTimer);
          rateTimer = null;
        }
        isSpeaking = false;
        activeUtterance = null;
        chunks = [];
        chunkIndex = 0;

        if (synth) {
          try {
            synth.cancel();
          } catch (_) {}
        }

        syncDossierButton();
        renderBar();
      }

      function speakChunk(index, token) {
        if (token !== playbackToken || !isSpeaking || !speechSupported) return;
        if (index >= chunks.length) {
          stopNarration();
          return;
        }

        chunkIndex = index;
        const utter = new window.SpeechSynthesisUtterance(chunks[index]);
        utter.lang = 'tr-TR';
        utter.rate = currentRate;
        utter.pitch = 1.0;

        const voice = resolveTrVoice();
        if (voice) utter.voice = voice;

        utter.onend = () => {
          if (token !== playbackToken || !isSpeaking) return;
          speakChunk(index + 1, token);
        };

        utter.onerror = (ev) => {
          if (token !== playbackToken) return;
          const errCode = ev && ev.error;
          if (errCode === 'interrupted' || errCode === 'canceled') return;
          stopNarration();
        };

        activeUtterance = utter;
        try {
          synth.speak(utter);
        } catch (_) {
          stopNarration();
        }
      }

      function setRate(nextRate) {
        if (!SPEEDS.includes(nextRate) || nextRate === currentRate) return;
        currentRate = nextRate;

        if (!isSpeaking || !speechSupported) {
          renderBar();
          return;
        }

        renderBar();
        const resumeIndex = chunkIndex;
        const token = ++playbackToken;
        if (rateTimer) clearTimeout(rateTimer);
        try {
          synth.cancel();
        } catch (_) {}

        rateTimer = setTimeout(() => {
          rateTimer = null;
          speakChunk(resumeIndex, token);
        }, 40);
      }

      function startNarration(city) {
        if (!city || !speechSupported) return;

        const nextChunks = splitIntoChunks(buildNarrationParts(city));
        if (!nextChunks.length) return;

        const wasBusy = Boolean(synth.speaking || synth.pending || isSpeaking);
        playbackToken += 1;
        if (rateTimer) {
          clearTimeout(rateTimer);
          rateTimer = null;
        }
        if (wasBusy) {
          try {
            synth.cancel();
          } catch (_) {}
        }

        currentKey = city.key;
        currentCity = city;
        chunks = nextChunks;
        chunkIndex = 0;
        isSpeaking = true;

        const token = playbackToken;
        syncDossierButton();
        renderBar();

        if (wasBusy) {
          rateTimer = setTimeout(() => {
            rateTimer = null;
            speakChunk(0, token);
          }, 40);
        } else {
          speakChunk(0, token);
        }
      }

      function injectDossierVoiceButton(key) {
        const modal = document.getElementById('dossier-modal');
        const heroText = modal && modal.querySelector('.dossier-hero-text');
        const city = lookupCity(key);
        if (!heroText || !city || heroText.querySelector('.dossier-voice-btn')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dossier-ai-btn dossier-voice-btn';
        btn.setAttribute('data-city-key', String(city.key));

        if (!speechSupported) {
          btn.disabled = true;
          btn.title = 'Tarayıcınız Web Speech API sesli anlatımı desteklemiyor.';
          btn.innerHTML = `${ICON_SPEAKER}<span>Sesli Dinle</span>`;
        } else {
          const activeHere = isSpeaking && currentKey === city.key;
          btn.classList.toggle('is-speaking', activeHere);
          btn.setAttribute('aria-pressed', activeHere ? 'true' : 'false');
          btn.innerHTML = activeHere
            ? `${ICON_STOP}<span>Durdur</span>`
            : `${ICON_SPEAKER}<span>Sesli Dinle</span>`;

          btn.addEventListener('click', () => {
            if (isSpeaking && currentKey === city.key) {
              stopNarration();
            } else {
              startNarration(city);
            }
          });
        }

        heroText.appendChild(btn);
      }

      if (typeof api.openDossier === 'function') {
        const origOpen = api.openDossier;
        api.openDossier = function (key) {
          if (isSpeaking && currentKey && key !== currentKey) {
            stopNarration();
          }
          const ret = origOpen.apply(this, arguments);
          try {
            injectDossierVoiceButton(key);
          } catch (_) {}
          return ret;
        };
      }

      if (typeof api.closeDossier === 'function') {
        const origClose = api.closeDossier;
        api.closeDossier = function () {
          stopNarration();
          return origClose.apply(this, arguments);
        };
      }

      window.addEventListener('beforeunload', stopNarration);
    }
  };
})();
