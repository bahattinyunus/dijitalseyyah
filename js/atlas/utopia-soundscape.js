/* ==========================================================================
   Dijital Seyyah — Anadolu Ses Manzarası (Generative Web Audio Soundscape)
   - Pure Web Audio API synthesis (zero external audio files)
   - 3 archival ambient channels:
     1. Kütüphane Yağmuru (low-pass filtered pink noise)
     2. Bozkır Rüzgarı (slow LFO-modulated bandpass wind)
     3. Irak Makamı Dem Sesi (146.83 Hz D3 + 220 Hz A3 + 293.66 Hz D4 drone)
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'uto_soundscape_vols_v1';

  const CHANNELS = [
    {
      id: 'rain',
      title: 'Kütüphane Yağmuru',
      subtitle: 'Alçak geçiren pembe gürültü',
      defaultVol: 55
    },
    {
      id: 'wind',
      title: 'Bozkır Rüzgarı',
      subtitle: 'Yavaş LFO bant geçiren rüzgâr',
      defaultVol: 50
    },
    {
      id: 'drone',
      title: 'Irak Makamı Dem Sesi',
      subtitle: '146.83 Hz · 220 Hz · 293.66 Hz armonik dem',
      defaultVol: 45
    }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadVolumes() {
    const out = {};
    CHANNELS.forEach((ch) => {
      out[ch.id] = ch.defaultVol;
    });
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return out;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        CHANNELS.forEach((ch) => {
          const val = Number(parsed[ch.id]);
          if (Number.isFinite(val)) {
            out[ch.id] = Math.max(0, Math.min(100, Math.round(val)));
          }
        });
      }
    } catch (e) {
      // Ignore storage failures in restricted contexts
    }
    return out;
  }

  function saveVolumes(vols) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vols));
    } catch (e) {
      // Ignore storage failures in restricted contexts
    }
  }

  function volToGain(vol, maxGain) {
    const norm = Math.max(0, Math.min(1, Number(vol) / 100));
    return norm * norm * maxGain;
  }

  function injectStyles() {
    if (document.getElementById('uto-audio-styles')) return;
    const style = document.createElement('style');
    style.id = 'uto-audio-styles';
    style.textContent = `
      .uto-audio-btn {
        position: relative;
      }
      .uto-audio-btn.is-playing {
        border-color: var(--green);
        color: var(--green);
      }
      .uto-audio-dot {
        position: absolute;
        top: -2px;
        right: -2px;
        width: 9px;
        height: 9px;
        border-radius: 999px;
        background: var(--green);
        border: 2px solid var(--paper);
        opacity: 0;
        transform: scale(0.6);
        transition: opacity 0.18s ease, transform 0.18s ease;
        pointer-events: none;
      }
      .uto-audio-btn.is-playing .uto-audio-dot {
        opacity: 1;
        transform: scale(1);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--green) 24%, transparent);
        animation: utoAudioPulse 2.2s ease-in-out infinite;
      }
      @keyframes utoAudioPulse {
        0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--green) 36%, transparent); }
        50% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--green) 0%, transparent); }
      }
      .uto-audio-sr {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }

      .uto-audio-panel {
        position: fixed;
        top: 66px;
        right: 24px;
        z-index: 82;
        width: 328px;
        padding: 16px;
        border-radius: 10px;
        background: var(--surface);
        border: 1px solid var(--line-strong);
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.18);
        display: flex;
        flex-direction: column;
        gap: 12px;
        color: var(--ink);
        font-family: var(--sans);
      }
      .uto-audio-panel[hidden] {
        display: none;
      }

      .uto-audio-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--line);
      }
      .uto-audio-eyebrow {
        font-size: 0.62rem;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--gold);
        margin-bottom: 2px;
      }
      .uto-audio-title {
        font-family: var(--serif);
        font-size: 1.05rem;
        font-weight: 700;
        line-height: 1.2;
        color: var(--ink);
      }
      .uto-audio-head-right {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .uto-audio-status {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 999px;
        border: 1px solid var(--line);
        background: var(--paper-warm);
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .uto-audio-status::before {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: var(--muted);
      }
      .uto-audio-status.is-active {
        border-color: color-mix(in srgb, var(--green) 48%, var(--line));
        color: var(--green);
      }
      .uto-audio-status.is-active::before {
        background: var(--green);
      }
      .uto-audio-close {
        width: 26px;
        height: 26px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--muted);
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
        transition: color 0.14s, border-color 0.14s, background 0.14s;
      }
      .uto-audio-close:hover {
        color: var(--ink);
        background: var(--paper-warm);
        border-color: var(--line);
      }

      .uto-audio-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .uto-audio-channel {
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid var(--line);
        background: var(--paper);
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: border-color 0.16s, background 0.16s;
      }
      .uto-audio-channel.is-playing {
        border-color: color-mix(in srgb, var(--green) 55%, var(--line));
        background: var(--paper-warm);
      }
      .uto-audio-ch-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .uto-audio-ch-info {
        min-width: 0;
        flex: 1;
      }
      .uto-audio-ch-name {
        font-size: 0.84rem;
        font-weight: 700;
        color: var(--ink);
        line-height: 1.25;
      }
      .uto-audio-ch-sub {
        font-size: 0.7rem;
        color: var(--muted);
        line-height: 1.3;
        margin-top: 1px;
      }
      .uto-audio-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        border: 1px solid var(--line-strong);
        background: var(--surface);
        color: var(--ink);
        font-size: 0.72rem;
        font-weight: 700;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.15s, color 0.15s, border-color 0.15s;
      }
      .uto-audio-toggle:hover {
        background: var(--paper-warm);
      }
      .uto-audio-toggle.is-playing {
        background: var(--green);
        border-color: var(--green);
        color: #ffffff;
      }

      .uto-audio-ch-vol {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .uto-audio-slider {
        -webkit-appearance: none;
        appearance: none;
        flex: 1;
        height: 4px;
        border-radius: 999px;
        background: var(--line);
        outline: none;
        cursor: pointer;
      }
      .uto-audio-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 999px;
        background: var(--ink);
        border: 2px solid var(--surface);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
        cursor: pointer;
        transition: background 0.14s, transform 0.14s;
      }
      .uto-audio-channel.is-playing .uto-audio-slider::-webkit-slider-thumb {
        background: var(--green);
      }
      .uto-audio-slider::-webkit-slider-thumb:hover {
        transform: scale(1.1);
      }
      .uto-audio-slider::-moz-range-thumb {
        width: 14px;
        height: 14px;
        border-radius: 999px;
        background: var(--ink);
        border: 2px solid var(--surface);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
        cursor: pointer;
      }
      .uto-audio-channel.is-playing .uto-audio-slider::-moz-range-thumb {
        background: var(--green);
      }
      .uto-audio-val {
        min-width: 34px;
        text-align: right;
        font-size: 0.72rem;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--ink-soft);
      }

      .uto-audio-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--line);
      }
      .uto-audio-count {
        font-size: 0.72rem;
        color: var(--muted);
        font-variant-numeric: tabular-nums;
      }
      .uto-audio-stop-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 30px;
        padding: 0 12px;
        border-radius: 6px;
        border: 1px solid var(--red);
        background: transparent;
        color: var(--red);
        font-size: 0.74rem;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.15s, color 0.15s, opacity 0.15s;
      }
      .uto-audio-stop-btn:hover:not(:disabled) {
        background: var(--red);
        color: #ffffff;
      }
      .uto-audio-stop-btn:disabled {
        opacity: 0.42;
        cursor: not-allowed;
        border-color: var(--line);
        color: var(--muted);
      }

      @media (max-width: 560px) {
        .uto-audio-panel {
          right: 12px;
          left: 12px;
          width: auto;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function createAudioEngine() {
    let ctx = null;
    let masterGain = null;
    let pinkBuffer = null;

    const nodes = {
      rain: null,
      wind: null,
      drone: null
    };

    const stopTimers = {
      rain: null,
      wind: null,
      drone: null
    };

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 3;
        compressor.attack.value = 0.02;
        compressor.release.value = 0.25;

        masterGain = ctx.createGain();
        masterGain.gain.value = 0.92;
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function getPinkNoiseBuffer(audioCtx) {
      if (pinkBuffer && pinkBuffer.sampleRate === audioCtx.sampleRate) {
        return pinkBuffer;
      }
      const sr = audioCtx.sampleRate;
      const durationSec = 6;
      const length = Math.floor(sr * durationSec);
      const overlap = Math.min(Math.floor(sr * 0.25), Math.floor(length / 6));
      const total = length + overlap;
      const raw = new Float32Array(total);

      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;

      for (let i = 0; i < total; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.075;
        b6 = white * 0.115926;
      }

      const buffer = audioCtx.createBuffer(1, length, sr);
      const channelData = buffer.getChannelData(0);

      for (let i = 0; i < length; i++) {
        if (i < overlap) {
          const t = i / overlap;
          const fadeIn = Math.sin(t * Math.PI * 0.5);
          const fadeOut = Math.cos(t * Math.PI * 0.5);
          channelData[i] = raw[i] * fadeIn + raw[length + i] * fadeOut;
        } else {
          channelData[i] = raw[i];
        }
      }

      pinkBuffer = buffer;
      return buffer;
    }

    function teardownChannel(id) {
      const entry = nodes[id];
      if (!entry) return;
      nodes[id] = null;
      entry.sources.forEach((src) => {
        try {
          src.stop();
        } catch (e) {
          // Source may already be stopped
        }
        try {
          src.disconnect();
        } catch (e) {}
      });
      entry.disconnects.forEach((node) => {
        try {
          node.disconnect();
        } catch (e) {}
      });
    }

    function startRain(audioCtx, vol) {
      const src = audioCtx.createBufferSource();
      src.buffer = getPinkNoiseBuffer(audioCtx);
      src.loop = true;

      const highpass = audioCtx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 110;
      highpass.Q.value = 0.5;

      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 920;
      lowpass.Q.value = 0.65;

      const gain = audioCtx.createGain();
      const target = volToGain(vol, 0.72);
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.12);

      src.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(masterGain);
      src.start();

      return {
        gainNode: gain,
        maxGain: 0.72,
        sources: [src],
        disconnects: [highpass, lowpass, gain]
      };
    }

    function startWind(audioCtx, vol) {
      const src = audioCtx.createBufferSource();
      src.buffer = getPinkNoiseBuffer(audioCtx);
      src.loop = true;

      const bandpass = audioCtx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 340;
      bandpass.Q.value = 2.4;

      const gentleLp = audioCtx.createBiquadFilter();
      gentleLp.type = 'lowpass';
      gentleLp.frequency.value = 1350;
      gentleLp.Q.value = 0.7;

      const modGain = audioCtx.createGain();
      modGain.gain.value = 0.65;

      const freqLfo = audioCtx.createOscillator();
      freqLfo.type = 'sine';
      freqLfo.frequency.value = 0.075;
      const freqDepth = audioCtx.createGain();
      freqDepth.gain.value = 185;
      freqLfo.connect(freqDepth);
      freqDepth.connect(bandpass.frequency);

      const ampLfo = audioCtx.createOscillator();
      ampLfo.type = 'sine';
      ampLfo.frequency.value = 0.045;
      const ampDepth = audioCtx.createGain();
      ampDepth.gain.value = 0.22;
      ampLfo.connect(ampDepth);
      ampDepth.connect(modGain.gain);

      const gain = audioCtx.createGain();
      const target = volToGain(vol, 0.85);
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.16);

      src.connect(bandpass);
      bandpass.connect(gentleLp);
      gentleLp.connect(modGain);
      modGain.connect(gain);
      gain.connect(masterGain);

      src.start();
      freqLfo.start();
      ampLfo.start();

      return {
        gainNode: gain,
        maxGain: 0.85,
        sources: [src, freqLfo, ampLfo],
        disconnects: [bandpass, gentleLp, modGain, freqDepth, ampDepth, gain]
      };
    }

    function startDrone(audioCtx, vol) {
      const oscD3 = audioCtx.createOscillator();
      oscD3.type = 'triangle';
      oscD3.frequency.value = 146.83;

      const oscD3Warm = audioCtx.createOscillator();
      oscD3Warm.type = 'sine';
      oscD3Warm.frequency.value = 146.83;

      const oscA3 = audioCtx.createOscillator();
      oscA3.type = 'triangle';
      oscA3.frequency.value = 220.0;

      const oscD4 = audioCtx.createOscillator();
      oscD4.type = 'sine';
      oscD4.frequency.value = 293.66;

      const gD3 = audioCtx.createGain();
      gD3.gain.value = 0.32;
      const gD3W = audioCtx.createGain();
      gD3W.gain.value = 0.24;
      const gA3 = audioCtx.createGain();
      gA3.gain.value = 0.19;
      const gD4 = audioCtx.createGain();
      gD4.gain.value = 0.14;

      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 540;
      lowpass.Q.value = 0.85;

      const breathLfo = audioCtx.createOscillator();
      breathLfo.type = 'sine';
      breathLfo.frequency.value = 0.085;
      const breathDepth = audioCtx.createGain();
      breathDepth.gain.value = 115;
      breathLfo.connect(breathDepth);
      breathDepth.connect(lowpass.frequency);

      const gain = audioCtx.createGain();
      const target = volToGain(vol, 0.34);
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.18);

      oscD3.connect(gD3);
      oscD3Warm.connect(gD3W);
      oscA3.connect(gA3);
      oscD4.connect(gD4);

      gD3.connect(lowpass);
      gD3W.connect(lowpass);
      gA3.connect(lowpass);
      gD4.connect(lowpass);

      lowpass.connect(gain);
      gain.connect(masterGain);

      oscD3.start();
      oscD3Warm.start();
      oscA3.start();
      oscD4.start();
      breathLfo.start();

      return {
        gainNode: gain,
        maxGain: 0.34,
        sources: [oscD3, oscD3Warm, oscA3, oscD4, breathLfo],
        disconnects: [gD3, gD3W, gA3, gD4, lowpass, breathDepth, gain]
      };
    }

    function play(id, vol) {
      if (stopTimers[id]) {
        clearTimeout(stopTimers[id]);
        stopTimers[id] = null;
        teardownChannel(id);
      }
      if (nodes[id]) return true;
      const audioCtx = ensureContext();
      if (!audioCtx) return false;

      if (id === 'rain') nodes[id] = startRain(audioCtx, vol);
      else if (id === 'wind') nodes[id] = startWind(audioCtx, vol);
      else if (id === 'drone') nodes[id] = startDrone(audioCtx, vol);

      return Boolean(nodes[id]);
    }

    function stop(id) {
      const entry = nodes[id];
      if (!entry || !ctx) return;
      if (stopTimers[id]) {
        clearTimeout(stopTimers[id]);
        stopTimers[id] = null;
      }
      try {
        entry.gainNode.gain.cancelScheduledValues(ctx.currentTime);
        entry.gainNode.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      } catch (e) {}
      stopTimers[id] = setTimeout(() => {
        stopTimers[id] = null;
        teardownChannel(id);
      }, 220);
    }

    function setVolume(id, vol) {
      const entry = nodes[id];
      if (!entry || !ctx) return;
      const target = volToGain(vol, entry.maxGain);
      try {
        entry.gainNode.gain.setTargetAtTime(target, ctx.currentTime, 0.04);
      } catch (e) {}
    }

    function stopAll() {
      CHANNELS.forEach((ch) => stop(ch.id));
    }

    return { play, stop, setVolume, stopAll };
  }

  function svgWaveform() {
    return (
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3 12h2"/>' +
      '<path d="M7 8v8"/>' +
      '<path d="M11 5v14"/>' +
      '<path d="M15 9v6"/>' +
      '<path d="M19 7v10"/>' +
      '<path d="M22 12h-1"/>' +
      '</svg>'
    );
  }

  function svgPlay() {
    return (
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<polygon points="6,4 20,12 6,20"/>' +
      '</svg>'
    );
  }

  function svgPause() {
    return (
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<rect x="6" y="4" width="4" height="16" rx="1"/>' +
      '<rect x="14" y="4" width="4" height="16" rx="1"/>' +
      '</svg>'
    );
  }

  function svgStop() {
    return (
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<rect x="5" y="5" width="14" height="14" rx="2"/>' +
      '</svg>'
    );
  }

  function init(api) {
    const actions = document.querySelector('.header-actions');
    if (!actions || document.getElementById('uto-audio-btn')) return;

    injectStyles();

    const engine = createAudioEngine();
    const volumes = loadVolumes();
    const playing = { rain: false, wind: false, drone: false };

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'uto-audio-btn';
    btn.className = 'btn-hdr-icon uto-audio-btn';
    btn.title = 'Anadolu Ses Manzarası';
    btn.setAttribute('aria-label', 'Anadolu Ses Manzarası');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'uto-audio-panel');
    btn.innerHTML =
      svgWaveform() +
      '<span class="uto-audio-dot" aria-hidden="true"></span>' +
      '<span class="uto-audio-sr">Beklemede</span>';

    const randomBtn = document.getElementById('btn-random');
    if (randomBtn && randomBtn.parentNode === actions) {
      actions.insertBefore(btn, randomBtn);
    } else {
      actions.appendChild(btn);
    }

    const panel = document.createElement('aside');
    panel.id = 'uto-audio-panel';
    panel.className = 'uto-audio-panel';
    panel.setAttribute('aria-label', 'Anadolu Ses Manzarası Stüdyosu');
    panel.hidden = true;

    const channelsHtml = CHANNELS.map((ch) => {
      const vol = volumes[ch.id];
      return `
        <div class="uto-audio-channel" data-ch="${esc(ch.id)}">
          <div class="uto-audio-ch-top">
            <div class="uto-audio-ch-info">
              <div class="uto-audio-ch-name">${esc(ch.title)}</div>
              <div class="uto-audio-ch-sub">${esc(ch.subtitle)}</div>
            </div>
            <button type="button" class="uto-audio-toggle" data-action="toggle" data-ch="${esc(ch.id)}" aria-pressed="false">
              ${svgPlay()}
              <span>Çal</span>
            </button>
          </div>
          <div class="uto-audio-ch-vol">
            <input type="range" class="uto-audio-slider" data-action="volume" data-ch="${esc(ch.id)}"
              min="0" max="100" step="1" value="${esc(vol)}"
              aria-label="${esc(ch.title)} ses düzeyi">
            <span class="uto-audio-val" data-val-for="${esc(ch.id)}">%${esc(vol)}</span>
          </div>
        </div>
      `;
    }).join('');

    panel.innerHTML = `
      <div class="uto-audio-head">
        <div>
          <div class="uto-audio-eyebrow">İşitsel Arşiv Stüdyosu</div>
          <div class="uto-audio-title">Anadolu Ses Manzarası</div>
        </div>
        <div class="uto-audio-head-right">
          <span class="uto-audio-status" id="uto-audio-status">Beklemede</span>
          <button type="button" class="uto-audio-close" id="uto-audio-close" aria-label="Paneli Kapat">&times;</button>
        </div>
      </div>
      <div class="uto-audio-list">
        ${channelsHtml}
      </div>
      <div class="uto-audio-footer">
        <span class="uto-audio-count" id="uto-audio-count">0 / 3 Kanal Aktif</span>
        <button type="button" class="uto-audio-stop-btn" id="uto-audio-stop-all" disabled>
          ${svgStop()}
          <span>Tümünü Durdur</span>
        </button>
      </div>
    `;
    document.body.appendChild(panel);

    const statusEl = panel.querySelector('#uto-audio-status');
    const countEl = panel.querySelector('#uto-audio-count');
    const stopAllBtn = panel.querySelector('#uto-audio-stop-all');
    const closeBtn = panel.querySelector('#uto-audio-close');
    const srEl = btn.querySelector('.uto-audio-sr');

    function syncUI() {
      let activeCount = 0;
      CHANNELS.forEach((ch) => {
        const isPlay = Boolean(playing[ch.id]);
        if (isPlay) activeCount += 1;

        const row = panel.querySelector(`.uto-audio-channel[data-ch="${ch.id}"]`);
        const tgl = panel.querySelector(`.uto-audio-toggle[data-ch="${ch.id}"]`);
        if (row) row.classList.toggle('is-playing', isPlay);
        if (tgl) {
          tgl.classList.toggle('is-playing', isPlay);
          tgl.setAttribute('aria-pressed', String(isPlay));
          tgl.innerHTML = (isPlay ? svgPause() : svgPlay()) + `<span>${isPlay ? 'Duraklat' : 'Çal'}</span>`;
        }
      });

      const anyActive = activeCount > 0;
      btn.classList.toggle('is-playing', anyActive);
      btn.title = anyActive ? 'Anadolu Ses Manzarası — Aktif' : 'Anadolu Ses Manzarası';
      btn.setAttribute('aria-label', btn.title);
      if (srEl) srEl.textContent = anyActive ? 'Aktif' : 'Beklemede';

      if (statusEl) {
        statusEl.textContent = anyActive ? 'Aktif' : 'Beklemede';
        statusEl.classList.toggle('is-active', anyActive);
      }
      if (countEl) {
        countEl.textContent = `${activeCount} / ${CHANNELS.length} Kanal Aktif`;
      }
      if (stopAllBtn) {
        stopAllBtn.disabled = !anyActive;
      }
    }

    function setOpen(nextOpen) {
      panel.hidden = !nextOpen;
      btn.setAttribute('aria-expanded', String(nextOpen));
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(panel.hidden);
    });

    closeBtn.addEventListener('click', () => setOpen(false));

    panel.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('[data-action="toggle"]');
      if (!toggleBtn) return;
      const chId = toggleBtn.getAttribute('data-ch');
      if (!chId || !(chId in playing)) return;

      if (playing[chId]) {
        engine.stop(chId);
        playing[chId] = false;
      } else {
        const ok = engine.play(chId, volumes[chId]);
        playing[chId] = ok;
      }
      syncUI();
    });

    panel.addEventListener('input', (e) => {
      const slider = e.target.closest('[data-action="volume"]');
      if (!slider) return;
      const chId = slider.getAttribute('data-ch');
      if (!chId || !(chId in volumes)) return;

      const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
      volumes[chId] = val;
      const valEl = panel.querySelector(`[data-val-for="${chId}"]`);
      if (valEl) valEl.textContent = `%${val}`;
      if (playing[chId]) {
        engine.setVolume(chId, val);
      }
      saveVolumes(volumes);
    });

    stopAllBtn.addEventListener('click', () => {
      engine.stopAll();
      CHANNELS.forEach((ch) => {
        playing[ch.id] = false;
      });
      syncUI();
    });

    document.addEventListener('click', (e) => {
      if (panel.hidden) return;
      if (panel.contains(e.target) || btn.contains(e.target)) return;
      setOpen(false);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panel.hidden) {
        setOpen(false);
      }
    });

    // Optional reference check for api context
    if (api && api.state) {
      syncUI();
    } else {
      syncUI();
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaSoundscape = { init };
})();
