/**
 * Anadolu Seyahatnamesi - Single Page Application Engine
 * Web Audio API Sufi Soundscapes, 2-Opt Route Optimizer + SVG Map,
 * Achievements & Rank System, Turkish-Aware Search & Mobile Drawer
 */

(function () {
  'use strict';

  // Turkish Normalization Helper
  function normalizeTurkish(str) {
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
      .trim();
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineMarkdown(str) {
    return escapeHtml(str)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
  }

  // Soundscape Presets (Real Sufi Ney Recording + Warm Acoustic Nature Synthesis)
  const SOUNDSCAPES = [
    { id: 'ney', label: 'Tasavvufi Ney Taksimi' },
    { id: 'rain', label: 'Kütüphane Yağmuru' },
    { id: 'wind', label: 'Anadolu Bozkır Esintisi' },
    { id: 'waves', label: 'Ege & Karadeniz Dalgaları' }
  ];

  // LocalStorage Helpers
  const STORAGE_KEYS = {
    theme: 'dijital_seyyah_theme',
    favorites: 'dijital_seyyah_favorites'
  };

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.favorites);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch (e) {
      return new Set();
    }
  }

  function saveFavorites(favSet) {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify([...favSet]));
    } catch (e) {}
  }

  // Global State
  const state = {
    data: typeof TRAVEL_DATA !== 'undefined' ? TRAVEL_DATA : null,
    filter: 'all', // 'all', 'visited', 'unvisited', 'favorites'
    selectedRegion: 'all',
    sortBy: 'name', // 'name', 'plate', 'visited'
    searchQuery: '',
    selectedCityKey: null,
    currentView: 'dashboard', // 'dashboard', 'city', 'route', 'gallery'
    galleryRegion: 'all',
    galleryStatus: 'all', // 'all', 'visited', 'unvisited', 'favorites'
    galleryQuery: '',
    routeMode: 'custom', // 'custom' (Aktif Sefer Rotam) | 'auto' (Otomatik 2-Opt)
    customRouteCities: (typeof TRAVEL_DATA !== 'undefined' && Array.isArray(TRAVEL_DATA.custom_route))
      ? [...TRAVEL_DATA.custom_route]
      : ['Ankara', 'Çankırı', 'Kastamonu', 'Karabük', 'Bartın', 'Zonguldak', 'Düzce', 'Sakarya', 'İstanbul', 'Edirne'],
    routeStartCity: 'Ankara',
    routeRegion: 'all',
    routeStops: 7,
    routeOptimize: true,
    soundIndex: -1, // -1 = off, 0..3 = preset
    soundVolume: 0.55,
    audioCtx: null,
    audioMasterGain: null,
    audioElement: null,
    audioNodes: [],
    audioTimers: [],
    currentQuote: null,
    lightboxImages: [],
    lightboxIndex: 0,
    lightboxSlideshowTimer: null,
    favorites: loadFavorites(),
    theme: (function () {
      try { return localStorage.getItem(STORAGE_KEYS.theme) || 'dark'; } catch (e) { return 'dark'; }
    })()
  };

  // DOM Elements
  const els = {
    statsPct: document.getElementById('stats-pct'),
    statsCount: document.getElementById('stats-count'),
    statsBar: document.getElementById('stats-progress-bar'),
    citiesList: document.getElementById('cities-list'),
    searchInput: document.getElementById('search-input'),
    regionSelect: document.getElementById('region-select'),
    sortSelect: document.getElementById('sort-select'),
    filterPills: document.querySelectorAll('.filter-pill'),
    pillAll: document.getElementById('pill-all'),
    pillVisited: document.getElementById('pill-visited'),
    pillUnvisited: document.getElementById('pill-unvisited'),
    pillFavorites: document.getElementById('pill-favorites'),
    viewportContent: document.getElementById('viewport-content'),
    logoSection: document.getElementById('logo-section'),
    btnDashboard: document.getElementById('btn-dashboard'),
    btnMap: document.getElementById('btn-map'),
    btnRoute: document.getElementById('btn-route'),
    btnGallery: document.getElementById('btn-gallery'),
    btnRandom: document.getElementById('btn-random'),
    btnAmbient: document.getElementById('btn-ambient'),
    btnQuote: document.getElementById('btn-quote'),
    btnTheme: document.getElementById('btn-theme'),
    btnExport: document.getElementById('btn-export'),
    btnMobileSidebar: document.getElementById('btn-mobile-sidebar'),
    btnCloseSidebar: document.getElementById('btn-close-sidebar'),
    sidebar: document.getElementById('city-sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    mapModal: document.getElementById('map-modal'),
    quoteModal: document.getElementById('quote-modal'),
    quoteModalText: document.getElementById('quote-modal-text'),
    quoteModalAuthor: document.getElementById('quote-modal-author'),
    btnNextQuote: document.getElementById('btn-next-quote'),
    btnCopyQuote: document.getElementById('btn-copy-quote'),
    lightboxModal: document.getElementById('lightbox-modal'),
    lightboxImg: document.getElementById('lightbox-img'),
    lightboxCaption: document.getElementById('lightbox-caption'),
    lightboxCloseBtn: document.getElementById('lightbox-close-btn'),
    lightboxPrevBtn: document.getElementById('lightbox-prev-btn'),
    lightboxNextBtn: document.getElementById('lightbox-next-btn'),
    toastContainer: document.getElementById('toast-container'),
    modalCloseBtns: document.querySelectorAll('.modal-close-btn')
  };

  // Toast Notification
  function showToast(message) {
    if (!els.toastContainer) return;
    const item = document.createElement('div');
    item.className = 'toast-item';
    item.textContent = message;
    els.toastContainer.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transition = 'opacity 0.25s ease';
      setTimeout(() => item.remove(), 260);
    }, 2400);
  }

  // Theme Toggle
  function applyTheme(theme) {
    state.theme = theme;
    document.body.classList.toggle('light-theme', theme === 'light');
    if (els.btnTheme) {
      els.btnTheme.textContent = theme === 'light' ? '🌙' : '☀️';
      els.btnTheme.title = theme === 'light' ? 'Gece Temasına Geç' : 'Gündüz Temasına Geç';
    }
    try { localStorage.setItem(STORAGE_KEYS.theme, theme); } catch (e) {}
  }

  function toggleTheme() {
    const next = state.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    showToast(next === 'light' ? '☀️ Gündüz temasına geçildi' : '🌙 Gece temasına geçildi');
  }

  // Favorites Toggle
  function toggleFavorite(key) {
    if (!state.data || !state.data.provinces[key]) return;
    const cityName = state.data.provinces[key].name;
    if (state.favorites.has(key)) {
      state.favorites.delete(key);
      showToast(`☆ ${cityName} favorilerden çıkarıldı`);
    } else {
      state.favorites.add(key);
      showToast(`⭐ ${cityName} favorilere eklendi`);
    }
    saveFavorites(state.favorites);
    renderHeaderStats();
    renderCitiesList();
    if (state.currentView === 'city' && state.selectedCityKey === key) {
      renderCityDetail(key);
    }
  }

  // URL Hash Router
  function setHash(hash) {
    if (window.location.hash !== hash) {
      try {
        history.replaceState(null, '', hash);
      } catch (e) {
        window.location.hash = hash;
      }
    }
  }

  // Module Context Builder
  function getModuleCtx() {
    return {
      data: state.data,
      state,
      escapeHtml,
      normalizeTurkish,
      selectCity,
      openView,
      openLightbox,
      openMapModal,
      openQuoteModal,
      toggleTheme,
      cycleAmbientSound,
      selectRandomCity,
      exportMarkdownBook,
      showToast,
      calcDistKm
    };
  }

  // Unified View Switcher (Core + 22 Modular Studio Views)
  function openView(viewName, updateHash = true) {
    closeMobileSidebar();
    const mods = window.SEYYAH_MODULES || {};
    if (state.currentView === 'cinematicTour' && viewName !== 'cinematicTour' && mods.cinematicTour && typeof mods.cinematicTour.stop === 'function') {
      mods.cinematicTour.stop();
    }
    if (state.currentView === 'halvet' && viewName !== 'halvet' && mods.halvet && typeof mods.halvet.stop === 'function') {
      mods.halvet.stop();
    }
    if (state.currentView === 'makamAtlas' && viewName !== 'makamAtlas' && mods.makamAtlas && typeof mods.makamAtlas.stop === 'function') {
      mods.makamAtlas.stop();
    }
    if (state.currentView === 'fogReplay' && viewName !== 'fogReplay' && mods.fogReplay && typeof mods.fogReplay.stop === 'function') {
      mods.fogReplay.stop();
    }
    if (state.currentView === 'holoGlobe' && viewName !== 'holoGlobe' && mods.holoGlobe && typeof mods.holoGlobe.stop === 'function') {
      mods.holoGlobe.stop();
    }

    const normalized = viewName === 'library' ? 'libraries' : viewName;
    if (normalized === 'dashboard') {
      renderDashboard(updateHash);
      return;
    }
    if (normalized === 'gallery') {
      renderGalleryView(updateHash);
      return;
    }
    if (normalized === 'route') {
      renderRoutePlanner(null, updateHash);
      return;
    }

    const modMap = {
      compare: mods.cityCompare,
      gastronomy: mods.gastronomy,
      libraries: mods.libraries,
      quiz: mods.quiz,
      analytics: mods.analytics,
      journal: mods.journal,
      atlas: mods.atlas,
      packing: mods.packing,
      postcard: mods.postcard,
      timeline: mods.timeline,
      sound: mods.soundMixer,
      seasons: mods.seasons,
      landmarks: mods.landmarks,
      reader: mods.reader,
      budget: mods.budget,
      cinematicTour: mods.cinematicTour,
      passport: mods.passport,
      radar: mods.radar,
      advisor: mods.advisor,
      unesco: mods.unesco,
      distanceGame: mods.distanceGame,
      regions: mods.regions,
      aiPlanner: mods.aiPlanner,
      aiMood: mods.aiMood,
      aiWriter: mods.aiWriter,
      aiBattle: mods.aiBattle,
      aiQuiz: mods.aiQuiz,
      aiSearch: mods.aiSearch,
      aiChef: mods.aiChef,
      irfanAtlas: mods.irfanAtlas,
      sevenValleys: mods.sevenValleys,
      halvet: mods.halvet,
      hikmetMeclisi: mods.hikmetMeclisi,
      ethos: mods.ethos,
      civLayers: mods.civLayers,
      skyMap: mods.skyMap,
      caravanserai: mods.caravanserai,
      divan: mods.divan,
      workLog: mods.workLog,
      certificate: mods.certificate,
      proverbs: mods.proverbs,
      natureWonders: mods.natureWonders,
      bazaar: mods.bazaar,
      expeditionLog: mods.expeditionLog,
      mesopotamia: mods.mesopotamia,
      makamAtlas: mods.makamAtlas,
      architecture: mods.architecture,
      quoteVault: mods.quoteVault,
      pomodoro: mods.pomodoro,
      achievements: mods.achievements,
      photoWall: mods.photoWall,
      bucketList: mods.bucketList,
      deepStats: mods.deepStats,
      fogReplay: mods.fogReplay,
      holoGlobe: mods.holoGlobe,
      missionControl: mods.missionControl,
      storyMap: mods.storyMap,
      admin: mods.admin
    };

    const targetMod = modMap[normalized];
    if (targetMod && typeof targetMod.render === 'function' && els.viewportContent) {
      state.currentView = normalized;
      state.selectedCityKey = null;
      if (updateHash) setHash(`#${normalized}`);
      updateNavHighlight();
      renderCitiesList();
      els.viewportContent.scrollTop = 0;
      targetMod.render(els.viewportContent, getModuleCtx());
      injectStudioVisualBanner(els.viewportContent, normalized);
      return;
    }
    renderDashboard(updateHash);
  }

  // Bespoke 16:9 Editorial Visual Hero Banners for Flagship Studios
  const STUDIO_VISUAL_BANNERS = {
    gastronomy: {
      img: 'assets/visuals/gastronomy-hero.jpg',
      eyebrow: '🍽️ Anadolu Mutfak & Sofra Mirası',
      title: '81 İlin Yöresel Lezzet Atlası',
      sub: 'Bakır tepsilerden taş fırınlara, 300+ otantik Anadolu lezzeti ve coğrafi tat rehberi.'
    },
    aiChef: {
      img: 'assets/visuals/gastronomy-hero.jpg',
      eyebrow: '👨‍🍳 AI Anadolu Gurme Şefi',
      title: 'Bölge ve Öğüne Özel Sofra Rotası',
      sub: 'Geleneksel mutfak kültürümüzü yapay zekâ ve 81 il bilgi grafiğiyle keşfedin.'
    },
    libraries: {
      img: 'assets/visuals/library-nomad-hero.jpg',
      eyebrow: '📚 81 İl Halk Kütüphanesi Ofisleri',
      title: 'Yolda İlim, Kod ve Tefekkür Mesaisi',
      sub: 'Her menzilde 4 saat derin çalışma disiplini için seçilmiş kütüphane sığınakları.'
    },
    pomodoro: {
      img: 'assets/visuals/library-nomad-hero.jpg',
      eyebrow: '🍅 Kütüphane Odak Stüdyosu',
      title: 'Derin Çalışma & Okuma Seansı',
      sub: 'Anadolu kütüphanelerinin sükûnetinde 25/50 dakikalık verimli üretim döngüleri.'
    },
    irfanAtlas: {
      img: 'assets/visuals/irfan-hero.jpg',
      eyebrow: '🕌 Anadolu İrfan & Gönül Coğrafyası',
      title: 'Selçuklu Hendesesi ve 24 Gönül Sultanı',
      sub: 'Mevlânâ, Yunus Emre, Hacı Bayram-ı Velî ve Anadolu\'nun manevi mimarları.'
    },
    sevenValleys: {
      img: 'assets/visuals/irfan-hero.jpg',
      eyebrow: '🕊️ Ferîdüddin Attâr • Mantıku\'t-Tayr',
      title: 'Yedi Vadi ve İçsel Sefer Merhaleleri',
      sub: 'Talep\'ten Fakr u Fenâ\'ya uzanan manevi yolculuğun 81 il haritası.'
    },
    halvet: {
      img: 'assets/visuals/irfan-hero.jpg',
      eyebrow: '🕯️ Halvet der Encümen',
      title: 'Sükûnet, Nefes ve Ney Tefekkür Odası',
      sub: 'Kalabalıklar içinde içsel dinginliği koruyan kadim tefekkür durağı.'
    },
    mesopotamia: {
      img: 'assets/regions/07_GuneydoguAnadolu.jpg',
      eyebrow: '🏜️ Mezopotamya Özel Seferi (0/9)',
      title: 'Güneydoğu Anadolu 9 İl Büyük Koridoru',
      sub: 'Gaziantep\'ten Mardin\'e, Göbeklitepe\'den Hasankeyf\'e 45 günlük kadim medeniyet hattı.'
    },
    regions: {
      img: 'assets/og-cover.jpg',
      eyebrow: '🌍 Türkiye\'nin 7 Coğrafi Bölgesi',
      title: 'Yedi İklim, 81 İl Derin Keşif Dosyaları',
      sub: 'Marmara\'dan Mezopotamya\'ya her bölgenin panoramik vitrini ve keşif karnesi.'
    }
  };

  function injectStudioVisualBanner(viewport, viewKey) {
    const meta = STUDIO_VISUAL_BANNERS[viewKey];
    if (!meta || !viewport) return;
    if (viewport.querySelector('.seyyah-studio-visual-banner')) return;
    const banner = document.createElement('div');
    banner.className = 'seyyah-studio-visual-banner';
    banner.innerHTML = `
      <img src="${escapeHtml(meta.img)}" alt="${escapeHtml(meta.title)}" loading="eager" />
      <div class="seyyah-studio-visual-overlay">
        <span class="seyyah-studio-visual-eyebrow">${escapeHtml(meta.eyebrow)}</span>
        <div class="seyyah-studio-visual-title">${escapeHtml(meta.title)}</div>
        <div class="seyyah-studio-visual-sub">${escapeHtml(meta.sub)}</div>
      </div>
    `;
    viewport.insertBefore(banner, viewport.firstChild);
  }

  function routeFromHash() {
    const h = window.location.hash || '';
    const p = (window.location.pathname || '').replace(/\/+$/, '');
    if (p.endsWith('/admin')) {
      openView('admin', true);
      return true;
    }
    if (h.startsWith('#city/')) {
      const key = decodeURIComponent(h.slice('#city/'.length));
      if (state.data && state.data.provinces[key]) {
        selectCity(key, false);
        return true;
      }
    } else if (h === '#route') {
      renderRoutePlanner(null, false);
      return true;
    } else if (h === '#gallery') {
      renderGalleryView(false);
      return true;
    } else if ([
      '#compare', '#gastronomy', '#libraries', '#library', '#quiz', '#analytics', '#journal',
      '#atlas', '#packing', '#postcard', '#timeline', '#sound', '#seasons', '#landmarks', '#reader', '#budget',
      '#cinematicTour', '#passport', '#radar', '#advisor', '#unesco', '#distanceGame', '#regions', '#aiPlanner',
      '#aiMood', '#aiWriter', '#aiBattle', '#aiQuiz', '#aiSearch', '#aiChef',
      '#irfanAtlas', '#sevenValleys', '#halvet', '#hikmetMeclisi', '#ethos', '#civLayers',
      '#skyMap', '#caravanserai', '#divan', '#workLog', '#certificate', '#proverbs',
      '#natureWonders', '#bazaar', '#expeditionLog', '#mesopotamia', '#makamAtlas', '#architecture', '#quoteVault',
      '#pomodoro', '#achievements', '#photoWall', '#bucketList', '#deepStats', '#fogReplay', '#holoGlobe', '#missionControl', '#storyMap', '#admin'
    ].includes(h)) {
      openView(h.slice(1), false);
      return true;
    }
    return false;
  }

  // Initialize App
  function init() {
    applyTheme(state.theme);
    if (!state.data) {
      if (els.viewportContent) {
        els.viewportContent.innerHTML = `
          <div class="glass-card detail-card" style="max-width: 600px; margin: 40px auto; text-align: center;">
            <h2 style="color: var(--accent-gold);">Veri Modülü Yüklenemedi</h2>
            <p style="color: var(--text-secondary);">Lütfen <code>python dijital_seyyah.py build</code> komutunu çalıştırarak <code>web_data.js</code> dosyasını oluşturun.</p>
          </div>
        `;
      }
      return;
    }

    if (window.SEYYAH_MODULES && window.SEYYAH_MODULES.admin && typeof window.SEYYAH_MODULES.admin.applyOverrides === 'function') {
      window.SEYYAH_MODULES.admin.applyOverrides(state.data, state);
    }

    renderHeaderStats();
    populateRegionSelect();
    renderCitiesList();
    if (!routeFromHash()) {
      renderDashboard(false);
    }
    setupEventListeners();

    // Initialize Global Enhancer Modules (Command Palette, PWA/UX & Ambient Motion)
    const mods = window.SEYYAH_MODULES || {};
    const ctx = getModuleCtx();
    if (mods.commandPalette && typeof mods.commandPalette.init === 'function') {
      mods.commandPalette.init(ctx);
    }
    if (mods.pwaUx && typeof mods.pwaUx.init === 'function') {
      mods.pwaUx.init(ctx);
    }
    if (mods.ambientMotion && typeof mods.ambientMotion.init === 'function') {
      mods.ambientMotion.init(ctx);
    }
    // Wave 4-9 Next-Gen AI, Modern Mega-Nav, Philosophy, Quick-Peek, Orchestrator & Luxury UX Enhancer Modules
    [
      'modernNav', 'aiHud',
      'floatingCopilot', 'aiCityConcierge', 'liveWeather', 'interactive3d',
      'voiceNarrator', 'storyReels', 'quickDock', 'shareCard',
      'mobileUx', 'pomodoro', 'achievements', 'dailySpotlight', 'proTools',
      'citySoul', 'philosophyRibbon', 'cityNavBar', 'quickPeek', 'dashboardOrchestrator'
    ].forEach(modKey => {
      if (mods[modKey] && typeof mods[modKey].init === 'function') {
        try { mods[modKey].init(ctx); } catch (e) { console.warn('[Seyyah] Module init error:', modKey, e); }
      }
    });
  }

  // Update active nav highlight
  function updateNavHighlight() {
    if (els.btnDashboard) els.btnDashboard.classList.toggle('nav-active', state.currentView === 'dashboard');
    if (els.btnRoute) els.btnRoute.classList.toggle('nav-active', state.currentView === 'route');
    if (els.btnGallery) els.btnGallery.classList.toggle('nav-active', state.currentView === 'gallery');
    document.querySelectorAll('.module-nav-btn[data-view]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === state.currentView);
    });
  }

  // Header Statistics & Filter Counts
  function renderHeaderStats() {
    const s = state.data.stats;
    if (els.statsPct) els.statsPct.textContent = `%${s.progress_pct}`;
    if (els.statsCount) els.statsCount.textContent = `(${s.visited_cities}/${s.total_cities})`;
    if (els.statsBar) els.statsBar.style.width = `${s.progress_pct}%`;

    if (els.pillAll) els.pillAll.textContent = `Tümü (${s.total_cities})`;
    if (els.pillVisited) els.pillVisited.textContent = `✅ Gezildi (${s.visited_cities})`;
    if (els.pillUnvisited) els.pillUnvisited.textContent = `⏳ Bekliyor (${s.unvisited_cities})`;
    if (els.pillFavorites) els.pillFavorites.textContent = `⭐ Favori (${state.favorites.size})`;
  }

  // Populate Regions Dropdown & Sort Options
  function populateRegionSelect() {
    if (els.sortSelect) {
      const extraSorts = [
        { value: 'landmarks', text: '🏛️ Miras Zenginliği' },
        { value: 'region', text: '🌍 Bölgeye Göre' },
        { value: 'photos', text: '📸 Fotoğraf & Zenginlik' }
      ];
      extraSorts.forEach(item => {
        if (!els.sortSelect.querySelector(`option[value="${item.value}"]`)) {
          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent = item.text;
          els.sortSelect.appendChild(opt);
        }
      });
    }
    if (!els.regionSelect) return;
    els.regionSelect.innerHTML = '<option value="all">Tüm Bölgeler (7 Bölge)</option>';
    for (const [code, info] of Object.entries(state.data.regions)) {
      const regStat = state.data.stats.regional_breakdown[code];
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = `${info.icon} ${info.name} (%${regStat ? regStat.percentage : 0})`;
      els.regionSelect.appendChild(opt);
    }
  }

  // Filter & Sort Cities (Turkish locale)
  function getFilteredCities() {
    const entries = Object.entries(state.data.provinces);
    const q = normalizeTurkish(state.searchQuery);

    return entries
      .filter(([key, p]) => {
        if (state.filter === 'visited' && !p.visited) return false;
        if (state.filter === 'unvisited' && p.visited) return false;
        if (state.filter === 'favorites' && !state.favorites.has(key)) return false;
        if (state.selectedRegion !== 'all' && p.region_code !== state.selectedRegion) return false;

        if (q) {
          const haystack = normalizeTurkish([
            p.name,
            p.slug,
            String(p.plate),
            p.region,
            ...(p.landmarks || []),
            ...(p.specialties || []),
            p.custom_library || p.library || ''
          ].join(' '));
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (state.sortBy === 'plate') return a[1].plate - b[1].plate;
        if (state.sortBy === 'visited') {
          if (a[1].visited !== b[1].visited) return a[1].visited ? -1 : 1;
        }
        if (state.sortBy === 'landmarks') {
          const diff = (b[1].landmarks ? b[1].landmarks.length : 0) - (a[1].landmarks ? a[1].landmarks.length : 0);
          if (diff !== 0) return diff;
        }
        if (state.sortBy === 'photos') {
          const score = p => (Array.isArray(p.images) ? p.images.length : ((p.has_banner ? 1 : 0) + (p.has_gallery ? 1 : 0))) * 10
            + (p.landmarks ? p.landmarks.length : 0) + (p.specialties ? p.specialties.length : 0)
            + (p.history ? p.history.length / 200 : 0);
          const diff = score(b[1]) - score(a[1]);
          if (diff !== 0) return diff;
        }
        if (state.sortBy === 'region') {
          const rDiff = (a[1].region_code || '').localeCompare(b[1].region_code || '', 'tr');
          if (rDiff !== 0) return rDiff;
        }
        return a[1].name.localeCompare(b[1].name, 'tr');
      });
  }

  // Toggle City in Custom Route
  function toggleCityInCustomRoute(cityName) {
    if (!cityName) return;
    const normTarget = normalizeTurkish(cityName);
    const idx = state.customRouteCities.findIndex(c => normalizeTurkish(c) === normTarget);
    if (idx >= 0) {
      state.customRouteCities.splice(idx, 1);
      showToast(`✕ ${cityName} aktif sefer rotasından çıkarıldı`);
    } else {
      state.customRouteCities.push(cityName);
      showToast(`➕ ${cityName} aktif sefer rotasına eklendi`);
    }
    renderCitiesList();
    if (state.currentView === 'city' && state.selectedCityKey) {
      renderCityDetail(state.selectedCityKey);
    } else if (state.currentView === 'route') {
      calculateAndRenderRoute();
    }
  }

  // Render Cities List in Sidebar
  function renderCitiesList() {
    if (!els.citiesList) return;
    const cities = getFilteredCities();
    const isFilterActive = state.filter !== 'all' || state.selectedRegion !== 'all' || (state.searchQuery && state.searchQuery.trim() !== '');

    const summaryBarHtml = isFilterActive ? `
      <div class="sidebar-filter-summary" style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; margin-bottom: 6px; background: rgba(0, 242, 254, 0.08); border: 1px solid rgba(0, 242, 254, 0.22); border-radius: 8px; font-size: 0.76rem; color: var(--text-secondary);">
        <span>🔍 <strong>${cities.length}</strong> menzil listeleniyor</span>
        <button type="button" id="btn-clear-sidebar-filters" style="background: transparent; border: none; color: var(--accent-cyan); font-weight: 700; font-size: 0.74rem; cursor: pointer; padding: 2px 6px;">Filtreyi Temizle ✕</button>
      </div>
    ` : '';

    if (cities.length === 0) {
      els.citiesList.innerHTML = `
        ${summaryBarHtml}
        <div style="padding: 24px; text-align: center; color: var(--text-muted); font-size: 0.85rem;">
          ${state.filter === 'favorites' ? 'Henüz favori şehir eklemediniz. Bir il sayfasından ⭐ butonuna tıklayabilirsiniz.' : 'Aradığınız kriterlere uygun şehir bulunamadı.'}
        </div>
      `;
      const clearBtn = document.getElementById('btn-clear-sidebar-filters');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          state.filter = 'all';
          state.selectedRegion = 'all';
          state.searchQuery = '';
          if (els.searchInput) els.searchInput.value = '';
          if (els.regionSelect) els.regionSelect.value = 'all';
          els.filterPills.forEach(p => p.classList.toggle('active', p.getAttribute('data-filter') === 'all'));
          renderCitiesList();
        });
      }
      return;
    }

    const customRouteSet = new Set(state.customRouteCities.map(c => normalizeTurkish(c)));

    els.citiesList.innerHTML = summaryBarHtml + cities.map(([key, p]) => {
      const isSelected = state.selectedCityKey === key;
      const isFav = state.favorites.has(key);
      const inRoute = customRouteSet.has(normalizeTurkish(p.name));
      const statusClass = p.visited ? 'visited' : 'unvisited';
      const statusText = p.visited ? '✓ Gezildi' : '⏳';
      const thumb = p.has_banner ? p.banner_rel : 'assets/banner.jpg';
      const lmCount = Array.isArray(p.landmarks) ? p.landmarks.length : 0;
      const spCount = Array.isArray(p.specialties) ? p.specialties.length : 0;

      return `
        <div class="city-item ${isSelected ? 'active' : ''}" data-city-key="${escapeHtml(key)}">
          <div class="city-info-group">
            <img class="city-thumb" src="${escapeHtml(thumb)}" alt="${escapeHtml(p.name)}" loading="lazy" />
            <div>
              <div class="city-name-text">${String(p.plate).padStart(2, '0')} • ${escapeHtml(p.name)}</div>
              <div class="city-region-sub">${escapeHtml(p.region)} • <span style="opacity: 0.85;">🏛️ ${lmCount} • 🍽️ ${spCount}</span></div>
            </div>
          </div>
          <div class="city-right-meta" style="display: flex; align-items: center; gap: 6px;">
            <button type="button" class="city-quick-route-btn" data-quick-route="${escapeHtml(p.name)}" title="${inRoute ? 'Aktif Sefer Rotasında (Çıkarmak için tıkla)' : 'Aktif Sefer Rotasına Ekle'}" style="background: ${inRoute ? 'rgba(16,185,129,0.18)' : 'rgba(148,163,184,0.12)'}; color: ${inRoute ? '#6ee7b7' : 'var(--text-muted)'}; border: 1px solid ${inRoute ? 'rgba(16,185,129,0.4)' : 'var(--border-glass)'}; border-radius: 6px; font-size: 0.68rem; padding: 2px 6px; cursor: pointer; font-weight: 600;">
              ${inRoute ? '🧭 Rotada' : '+ Rota'}
            </button>
            ${isFav ? '<span class="fav-dot" title="Favori">★</span>' : ''}
            <span class="city-status-badge ${statusClass}">${statusText}</span>
          </div>
        </div>
      `;
    }).join('');

    const clearBtn = document.getElementById('btn-clear-sidebar-filters');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.filter = 'all';
        state.selectedRegion = 'all';
        state.searchQuery = '';
        if (els.searchInput) els.searchInput.value = '';
        if (els.regionSelect) els.regionSelect.value = 'all';
        els.filterPills.forEach(p => p.classList.toggle('active', p.getAttribute('data-filter') === 'all'));
        renderCitiesList();
      });
    }

    els.citiesList.querySelectorAll('.city-quick-route-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cName = btn.getAttribute('data-quick-route');
        toggleCityInCustomRoute(cName);
      });
    });

    els.citiesList.querySelectorAll('.city-item').forEach(el => {
      el.addEventListener('click', () => {
        const key = el.getAttribute('data-city-key');
        selectCity(key);
        closeMobileSidebar();
      });
    });
  }

  // Mobile Sidebar Helpers
  function openMobileSidebar() {
    if (els.sidebar) els.sidebar.classList.add('mobile-open');
    if (els.sidebarBackdrop) els.sidebarBackdrop.classList.add('active');
  }

  function closeMobileSidebar() {
    if (els.sidebar) els.sidebar.classList.remove('mobile-open');
    if (els.sidebarBackdrop) els.sidebarBackdrop.classList.remove('active');
  }

  // Select City & Render Detail
  function selectCity(key, updateHash = true) {
    closeMobileSidebar();
    state.selectedCityKey = key;
    state.currentView = 'city';
    if (updateHash) setHash(`#city/${encodeURIComponent(key)}`);
    updateNavHighlight();
    renderCitiesList();
    renderCityDetail(key);
    if (els.viewportContent) els.viewportContent.scrollTop = 0;
  }

  // Select Random City
  function selectRandomCity() {
    const keys = Object.keys(state.data.provinces);
    if (!keys.length) return;
    let pick = keys[Math.floor(Math.random() * keys.length)];
    if (keys.length > 1 && pick === state.selectedCityKey) {
      pick = keys[(keys.indexOf(pick) + 1) % keys.length];
    }
    selectCity(pick);
  }

  // Haversine Distance (km)
  function calcDistKm(lat1, lon1, lat2, lon2) {
    const R = 6371.0;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Get Nearest Neighbor Cities
  function getNearestCities(originKey, count = 4) {
    const origin = state.data.provinces[originKey];
    if (!origin) return [];
    return Object.entries(state.data.provinces)
      .filter(([k]) => k !== originKey)
      .map(([k, p]) => ({
        key: k,
        province: p,
        distKm: Math.round(calcDistKm(origin.lat, origin.lng, p.lat, p.lng) * 1.35)
      }))
      .sort((a, b) => a.distKm - b.distKm)
      .slice(0, count);
  }

  // Render Dashboard View
  function renderDashboard(updateHash = true) {
    state.currentView = 'dashboard';
    state.selectedCityKey = null;
    if (updateHash) setHash('#dashboard');
    updateNavHighlight();
    renderCitiesList();

    const s = state.data.stats;
    const ach = state.data.achievements || null;
    const quote = state.data.quotes[Math.floor(Math.random() * state.data.quotes.length)];
    const visitedRegions = s.visited_regions != null
      ? s.visited_regions
      : Object.values(s.regional_breakdown || {}).filter(r => r.visited > 0).length;
    const totalRegions = s.total_regions || 7;
    const daysOnRoad = s.days_on_road || (s.visited_cities * 5);
    const libraryHours = s.library_hours || (daysOnRoad * 4);

    const regionsHtml = Object.entries(state.data.regions).map(([code, rInfo]) => {
      const rStat = s.regional_breakdown[code] || { visited: 0, total: 0, percentage: 0 };
      const regImg = `assets/regions/${code}.jpg`;
      return `
        <div class="glass-card region-card region-card-has-visual" data-region-code="${escapeHtml(code)}" style="cursor: pointer;">
          <div class="region-card-visual-wrap">
            <img class="region-card-visual-img" src="${escapeHtml(regImg)}" alt="${escapeHtml(rInfo.name)}" loading="lazy" onerror="this.parentElement.style.display='none'" />
            <div class="region-card-visual-scrim"></div>
            <span class="region-card-visual-pct" style="border-color: ${rInfo.color}; color: #fff;">%${rStat.percentage}</span>
          </div>
          <div class="region-card-content">
            <div class="region-card-top">
              <div class="region-card-title">${rInfo.icon} ${escapeHtml(rInfo.name)}</div>
              <div class="region-card-pct">%${rStat.percentage}</div>
            </div>
            <div class="mini-progress-bar" style="width: 100%; height: 6px;">
              <div class="mini-progress-fill" style="width: ${rStat.percentage}%; background: ${rInfo.color};"></div>
            </div>
            <div style="font-size: 0.75rem; color: var(--text-muted); display: flex; justify-content: space-between;">
              <span>${rStat.visited} / ${rStat.total} İl Ziyaret Edildi</span>
              <span style="color: ${rInfo.color};">İlleri Filtrele ➔</span>
            </div>
            <div class="region-card-desc">${escapeHtml(rInfo.desc)}</div>
          </div>
        </div>
      `;
    }).join('');

    let achievementsHtml = '';
    if (ach && ach.rank) {
      const nextText = ach.next_rank
        ? `Sonraki Rütbe: ${ach.next_rank.icon} ${escapeHtml(ach.next_rank.title)} (+${ach.cities_to_next_rank} il)`
        : '👑 Zirve Mertebe Tamamlandı!';

      const badgesCards = (ach.badges || []).map(b => {
        const pct = b.target ? Math.min(100, Math.round((b.current / b.target) * 100)) : 0;
        return `
          <div class="glass-card badge-card ${b.unlocked ? 'unlocked' : 'locked'}">
            <div class="badge-top">
              <div class="badge-title-row">
                <span>${b.icon}</span>
                <span>${escapeHtml(b.title)}</span>
              </div>
              <span class="badge-status-pill ${b.unlocked ? 'open' : 'closed'}">${b.unlocked ? '✓ Açık' : '🔒'}</span>
            </div>
            <div class="badge-desc">${escapeHtml(b.desc)}</div>
            <div class="mini-progress-bar" style="width: 100%; height: 5px;">
              <div class="mini-progress-fill" style="width: ${pct}%; background: ${b.unlocked ? 'var(--accent-emerald)' : 'var(--accent-gold)'};"></div>
            </div>
            <div class="badge-progress-meta">
              <span>${b.current.toLocaleString('tr-TR')} / ${b.target.toLocaleString('tr-TR')}</span>
              <span>%${pct}</span>
            </div>
          </div>
        `;
      }).join('');

      achievementsHtml = `
        <div class="glass-card rank-banner">
          <div class="rank-info">
            <div class="rank-icon-circle">${ach.rank.icon}</div>
            <div>
              <div style="font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.6px;">Seyyah Rütbesi</div>
              <div class="rank-title">${escapeHtml(ach.rank.title)}</div>
              <div class="rank-desc">${escapeHtml(ach.rank.desc)}</div>
            </div>
          </div>
          <div class="rank-next">${nextText}</div>
        </div>

        <div>
          <div class="section-title">
            <span>🏆 Seyyah Başarım Rozetleri (${ach.unlocked_count}/${ach.total_badges})</span>
          </div>
          <div class="badges-grid">
            ${badgesCards}
          </div>
        </div>
      `;
    }

    els.viewportContent.innerHTML = `
      <div class="dashboard-view">
        <!-- Hero Section -->
        <div class="hero-banner hero-banner-visual">
          <div class="hero-tag">🕌 Sefer Der Vatan • ${s.total_photos || 162} Fotoğraf Arşivi</div>
          <h2>DİJİTAL SEYYAH: ANADOLU SEYAHATNAMESİ</h2>
          <p class="hero-quote">"${escapeHtml(quote.quote)}" — <strong>${escapeHtml(quote.author)}</strong></p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button class="btn btn-primary" id="dash-btn-map">🗺️ İnteraktif Harita</button>
            <button class="btn btn-outline" id="dash-btn-route">🧭 2-Opt Rota Planla</button>
            <button class="btn btn-outline" id="dash-btn-gallery">📸 162 Fotoğraf Galerisi</button>
            <button class="btn btn-outline" id="dash-btn-random">🎲 Rastgele Menzil</button>
            <button class="btn btn-outline" id="dash-btn-export">📚 E-Kitap İndir</button>
          </div>
        </div>

        <!-- 4 Stat Cards -->
        <div class="stats-grid">
          <div class="glass-card stat-card">
            <div class="stat-card-header">
              <span>Keşif Oranı</span>
              <span>🎯</span>
            </div>
            <div class="stat-card-value" style="color: var(--accent-emerald);">%${s.progress_pct}</div>
            <div class="stat-card-desc">81 İlin ${s.visited_cities} tanesi adımlandı</div>
          </div>

          <div class="glass-card stat-card">
            <div class="stat-card-header">
              <span>Menzil İzi</span>
              <span>🛣️</span>
            </div>
            <div class="stat-card-value" style="color: var(--accent-cyan);">${s.estimated_km.toLocaleString('tr-TR')} km</div>
            <div class="stat-card-desc">Tahmini kat edilen karayolu hattı</div>
          </div>

          <div class="glass-card stat-card">
            <div class="stat-card-header">
              <span>Kütüphane Ofisleri</span>
              <span>📖</span>
            </div>
            <div class="stat-card-value" style="color: var(--accent-gold);">${s.visited_cities}</div>
            <div class="stat-card-desc">${daysOnRoad} gün sefer • ${libraryHours} saat ilim mesaisi</div>
          </div>

          <div class="glass-card stat-card">
            <div class="stat-card-header">
              <span>Kapsanan Bölge</span>
              <span>🌍</span>
            </div>
            <div class="stat-card-value" style="color: var(--accent-purple);">${visitedRegions} / ${totalRegions}</div>
            <div class="stat-card-desc">${visitedRegions === totalRegions ? 'Tüm coğrafi bölgelere ayak basıldı' : 'Güneydoğu Anadolu sıradaki sefer!'}</div>
          </div>
        </div>

        <!-- Quick Studio Feature Hub -->
        <div>
          <div class="section-title">
            <span>⚡ İnteraktif Keşif Stüdyoları</span>
          </div>
          <div class="feature-hub-grid">
            <div class="glass-card feature-hub-card" data-launch-view="atlas">
              <div class="feature-hub-card-top"><span class="feature-hub-icon">🗺️</span><span class="cmd-pill">81 İl SVG</span></div>
              <div class="feature-hub-title">Vektör Keşif Atlası</div>
              <div class="feature-hub-desc">Zoom/pan destekli Anadolu haritası, 7 bölge ve aktif Ankara ➔ Edirne sefer hattı.</div>
            </div>
            <div class="glass-card feature-hub-card" data-launch-view="route">
              <div class="feature-hub-card-top"><span class="feature-hub-icon">🧭</span><span class="cmd-pill">GPX + Maps</span></div>
              <div class="feature-hub-title">Rota Planlayıcı & Bütçe</div>
              <div class="feature-hub-desc">10 duraklı Ankara ➔ Sakarya ➔ İstanbul ➔ Edirne rotası, Google Maps ve GPX indirme.</div>
            </div>
            <div class="glass-card feature-hub-card" data-launch-view="quiz">
              <div class="feature-hub-card-top"><span class="feature-hub-icon">🎯</span><span class="cmd-pill">4 Mod</span></div>
              <div class="feature-hub-title">Anadolu Bilgi Yarışması</div>
              <div class="feature-hub-desc">Fotoğraftan şehir tanı, plaka, lezzet ve miras sorularıyla seri rekoru kır.</div>
            </div>
            <div class="glass-card feature-hub-card" data-launch-view="postcard">
              <div class="feature-hub-card-top"><span class="feature-hub-icon">📮</span><span class="cmd-pill">HD PNG</span></div>
              <div class="feature-hub-title">Dijital Kartpostal Stüdyosu</div>
              <div class="feature-hub-desc">81 il × 3 tema ile 1200×675 HD kartpostal tasarla ve tek tıkla indir.</div>
            </div>
            <div class="glass-card feature-hub-card" data-launch-view="sound">
              <div class="feature-hub-card-top"><span class="feature-hub-icon">🎧</span><span class="cmd-pill">5 Kanal</span></div>
              <div class="feature-hub-title">Sufi & Doğa Ses Mikseri</div>
              <div class="feature-hub-desc">Ney, yağmur, rüzgar, dalga ve ocak seslerini karıştır; canlı dalgayı izle.</div>
            </div>
            <div class="glass-card feature-hub-card" data-launch-view="analytics">
              <div class="feature-hub-card-top"><span class="feature-hub-icon">📊</span><span class="cmd-pill">9×9 Matris</span></div>
              <div class="feature-hub-title">81 Plaka Analitik Panosu</div>
              <div class="feature-hub-desc">Tıklanabilir 01–81 plaka ısı haritası, SVG grafikler ve coğrafi uç noktalar.</div>
            </div>
          </div>
        </div>

        <!-- Rank & Achievements -->
        ${achievementsHtml}

        <!-- Regional Progress -->
        <div>
          <div class="section-title">
            <span>🗺️ Bölgesel Keşif Dağılımı</span>
          </div>
          <div class="regions-grid">
            ${regionsHtml}
          </div>
        </div>

        <!-- Nomad & Library Guide -->
        <div class="glass-card detail-card nomad-discipline-card">
          <div class="nomad-discipline-grid">
            <div class="nomad-discipline-media">
              <img src="assets/visuals/library-nomad-hero.jpg" alt="Dijital Seyyah Kütüphane Çalışma Ortamı" loading="lazy" />
            </div>
            <div class="nomad-discipline-text">
              <h3 style="font-family: var(--font-heading); font-size: 1.1rem; color: var(--accent-cyan); display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                💻 Dijital Seyyahın Çalışma Disiplini
              </h3>
              <p style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.65;">
                Gündüzün ilk 4 saati şehrin İl Halk Kütüphanesinde yazılım geliştirme, okuma ve araştırma mesaisi yapılır.
                Öğleden sonra ise şehrin kadim sokakları, camileri ve tabiatı tefekkürle adımlanır. Her menzilde 5 gün kalarak GSB Seyahatsever kervansaraylarında sürdürülebilir keşif sürdürülür.
              </p>
              <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px;">
                <button class="btn btn-outline" data-launch-view="libraries" style="font-size: 0.78rem; padding: 6px 12px;">📚 81 Kütüphane Rehberi</button>
                <button class="btn btn-outline" data-launch-view="irfanAtlas" style="font-size: 0.78rem; padding: 6px 12px;">🕌 İrfan Atlası</button>
                <button class="btn btn-outline" data-launch-view="gastronomy" style="font-size: 0.78rem; padding: 6px 12px;">🍽️ Lezzet Atlası</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const dMap = document.getElementById('dash-btn-map');
    const dRoute = document.getElementById('dash-btn-route');
    const dGallery = document.getElementById('dash-btn-gallery');
    const dRandom = document.getElementById('dash-btn-random');
    const dExport = document.getElementById('dash-btn-export');
    if (dMap) dMap.addEventListener('click', openMapModal);
    if (dRoute) dRoute.addEventListener('click', () => renderRoutePlanner());
    if (dGallery) dGallery.addEventListener('click', () => renderGalleryView());
    if (dRandom) dRandom.addEventListener('click', selectRandomCity);
    if (dExport) dExport.addEventListener('click', exportMarkdownBook);

    els.viewportContent.querySelectorAll('[data-launch-view]').forEach(card => {
      card.addEventListener('click', () => {
        const v = card.getAttribute('data-launch-view');
        if (v) openView(v);
      });
    });

    // Enhance Dashboard with Wave-3 Marquee, Live Expedition Trail & 24-Module Hub
    if (window.SEYYAH_MODULES && window.SEYYAH_MODULES.dashboardV3 && typeof window.SEYYAH_MODULES.dashboardV3.enhance === 'function') {
      window.SEYYAH_MODULES.dashboardV3.enhance(els.viewportContent, getModuleCtx());
    }

    document.querySelectorAll('.region-card').forEach(card => {
      card.addEventListener('click', () => {
        const code = card.getAttribute('data-region-code');
        state.selectedRegion = code;
        if (els.regionSelect) els.regionSelect.value = code;
        renderCitiesList();
        if (window.innerWidth <= 960) openMobileSidebar();
      });
    });
  }

  // Render City Detail View
  function renderCityDetail(key) {
    const p = state.data.provinces[key];
    if (!p) return;

    const bannerImg = p.has_banner ? p.banner_rel : 'assets/banner.jpg';
    const quoteText = p.custom_quote || p.quote;
    const libraryText = p.custom_library || p.library;
    const statusBadge = p.visited
      ? '<span class="tag-badge" style="background: rgba(16,185,129,0.2); color: #6ee7b7; border-color: #10b981;">✓ Ziyaret Edildi & Tefekkür Edildi</span>'
      : '<span class="tag-badge" style="background: rgba(245,158,11,0.2); color: #fcd34d; border-color: #f59e0b;">⏳ Gelecek Rotalarda Bekleniyor</span>';

    const landmarksHtml = (p.landmarks || []).map(lm => `
      <div class="landmark-item">
        <span style="color: ${p.visited ? '#10b981' : '#64748b'};">${p.visited ? '✓' : '○'}</span>
        <span>${escapeHtml(lm)}</span>
      </div>
    `).join('');

    const specialtiesHtml = (p.specialties || []).map(sp => `
      <span class="tag-badge" style="background: rgba(245, 158, 11, 0.15); color: #fbbf24; border-color: rgba(245, 158, 11, 0.3);">
        🍽️ ${escapeHtml(sp)}
      </span>
    `).join('');

    // Photo Gallery (banner.jpg + gallery.jpg)
    const rawImages = (Array.isArray(p.images) && p.images.length > 0)
      ? p.images
      : [bannerImg, ...(p.has_gallery && p.gallery_rel ? [p.gallery_rel] : [])];

    const galleryItems = rawImages.map((src, idx) => ({
      src,
      caption: idx === 0
        ? `${p.name} — Panoramik Kapak`
        : `${p.name} — Menzil & Kültür Karesi`
    }));

    const galleryCard = galleryItems.length > 0 ? `
      <div class="glass-card detail-card">
        <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-cyan); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
          <span>📸 Menzil Fotoğraf Galerisi (${galleryItems.length} Görsel)</span>
          <span style="font-size: 0.74rem; font-weight: 500; color: var(--text-muted);">Büyütmek için fotoğrafa tıklayın</span>
        </h3>
        <div class="city-gallery-grid ${galleryItems.length === 1 ? 'single-photo' : ''}">
          ${galleryItems.map((img, idx) => `
            <div class="gallery-thumb-card" data-gallery-index="${idx}" role="button" tabindex="0" aria-label="${escapeHtml(img.caption)}">
              <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.caption)}" loading="lazy" />
              <div class="gallery-thumb-overlay">
                <span class="gallery-thumb-label">${escapeHtml(img.caption)}</span>
                <span class="gallery-zoom-pill">🔍 Büyüt</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    // Rich extracted markdown sections (history, spiritual figures, 5-day plan, reflection, literary quotes)
    const historyCard = p.history ? `
      <div class="glass-card detail-card">
        <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-blue);">
          🌍 Şehrin Dokusu ve Tarihsel Arka Planı
        </h3>
        <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.65;">
          ${formatInlineMarkdown(p.history)}
        </p>
      </div>
    ` : '';

    const spiritualList = Array.isArray(p.spiritual_figures)
      ? p.spiritual_figures
      : (p.spiritual_figures ? [p.spiritual_figures] : []);

    const spiritualCard = spiritualList.length > 0 ? `
      <div class="glass-card detail-card">
        <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-emerald);">
          🕌 Manevi Mimarlar & İrfan İzleri
        </h3>
        <div class="spiritual-figures-list">
          ${spiritualList.map(item => `<div class="spiritual-figure-item">${formatInlineMarkdown(item)}</div>`).join('')}
        </div>
      </div>
    ` : '';

    const planList = Array.isArray(p.five_day_plan)
      ? p.five_day_plan
      : (p.five_day_plan ? [p.five_day_plan] : []);

    const fiveDayPlanCard = planList.length > 0 ? `
      <div class="glass-card detail-card">
        <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-gold);">
          🧭 5 Günlük Seyahatsever Keşif Planı
        </h3>
        <div class="five-day-plan-list">
          ${planList.map((item, idx) => `
            <div class="five-day-plan-item">
              <span class="plan-step-badge">${idx + 1}</span>
              <div>${formatInlineMarkdown(item)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const reflectionCard = p.reflection ? `
      <div class="glass-card detail-card">
        <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-purple);">
          🕊️ Gezginin Not Defterinden (Manevi Boyut ve Tefekkür)
        </h3>
        <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.65;">
          ${formatInlineMarkdown(p.reflection)}
        </p>
      </div>
    ` : '';

    const literaryCard = (p.literary_quotes && p.literary_quotes.length > 0) ? `
      <div class="glass-card detail-card">
        <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-gold);">
          💬 Şehir Hakkında Edebi ve Tarihi Alıntılar
        </h3>
        <div class="literary-quotes-list">
          ${p.literary_quotes.map(lq => `<div class="literary-quote-item">${formatInlineMarkdown(lq)}</div>`).join('')}
        </div>
      </div>
    ` : '';

    // Nearest Neighbors
    const neighbors = getNearestCities(key, 4);
    const neighborsHtml = neighbors.map(n => `
      <div class="neighbor-card" data-neighbor-key="${escapeHtml(n.key)}">
        <div class="neighbor-card-top">
          <span>${escapeHtml(n.province.name)}</span>
          <span style="font-size: 0.78rem; color: var(--accent-cyan);">~${n.distKm} km</span>
        </div>
        <div class="neighbor-card-meta">
          <span>${escapeHtml(n.province.region)}</span>
          <span>${n.province.visited ? '✅ Gezildi' : '⏳ Bekliyor'}</span>
        </div>
      </div>
    `).join('');

    // Prev / Next in filtered list
    const filtered = getFilteredCities();
    const curIdx = filtered.findIndex(([k]) => k === key);
    const prevEntry = curIdx > 0 ? filtered[curIdx - 1] : null;
    const nextEntry = curIdx >= 0 && curIdx < filtered.length - 1 ? filtered[curIdx + 1] : null;

    // Reading Time & Discovery Summary Metrics
    const combinedText = [
      quoteText || '',
      p.history || '',
      p.reflection || '',
      libraryText || '',
      ...(spiritualList || []),
      ...(planList || []),
      ...(p.literary_quotes || []),
      ...(p.landmarks || []),
      ...(p.specialties || [])
    ].join(' ');
    const wordCount = combinedText.trim().split(/\s+/).filter(Boolean).length;
    const readingMins = Math.max(2, Math.ceil(wordCount / 160));

    const ankaraProv = state.data.provinces['04_IcAnadolu/Ankara'];
    const istanbulProv = state.data.provinces['01_Marmara/Istanbul'];
    const distAnkara = ankaraProv ? Math.round(calcDistKm(p.lat, p.lng, ankaraProv.lat, ankaraProv.lng) * 1.35) : 0;
    const distIstanbul = istanbulProv ? Math.round(calcDistKm(p.lat, p.lng, istanbulProv.lat, istanbulProv.lng) * 1.35) : 0;
    const isInCustomRoute = state.customRouteCities.some(c => normalizeTurkish(c) === normalizeTurkish(p.name));
    const lmTotal = Array.isArray(p.landmarks) ? p.landmarks.length : 0;
    const spTotal = Array.isArray(p.specialties) ? p.specialties.length : 0;

    els.viewportContent.innerHTML = `
      <div class="city-detail-view">
        <!-- Hero Header -->
        <div class="city-hero" style="background-image: url('${escapeHtml(bannerImg)}');">
          <div class="city-hero-overlay"></div>
          <div class="city-hero-content">
            <div class="city-hero-badges" style="flex-wrap: wrap;">
              <span class="tag-badge">${escapeHtml(p.region)} Bölgesi</span>
              <span class="tag-badge">Plaka: ${String(p.plate).padStart(2, '0')}</span>
              ${statusBadge}
            </div>
            <h1 class="city-hero-title">📍 ${escapeHtml(p.name)}</h1>
          </div>
        </div>

        <!-- Tahmini Okuma & Keşif Özeti Bar -->
        <div class="glass-card detail-card" style="padding: 14px 18px;">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
            <div style="font-size: 0.78rem; font-weight: 700; color: var(--accent-cyan); text-transform: uppercase; letter-spacing: 0.5px;">
              ⏱️ Tahmini Okuma & Keşif Özeti
            </div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span class="tag-badge" style="font-size: 0.75rem;">📖 ~${readingMins} dk okuma (${wordCount} kelime)</span>
              <span class="tag-badge" style="font-size: 0.75rem;">🏛️ ${lmTotal} Miras Durağı</span>
              <span class="tag-badge" style="font-size: 0.75rem;">🍽️ ${spTotal} Yöresel Lezzet</span>
              <span class="tag-badge" style="font-size: 0.75rem;">📍 Ankara'ya ${distAnkara === 0 ? 'Merkez' : `~${distAnkara.toLocaleString('tr-TR')} km`}</span>
              <span class="tag-badge" style="font-size: 0.75rem;">🌉 İstanbul'a ${distIstanbul === 0 ? 'Merkez' : `~${distIstanbul.toLocaleString('tr-TR')} km`}</span>
              <span class="tag-badge" style="font-size: 0.75rem; background: ${isInCustomRoute ? 'rgba(16,185,129,0.18)' : 'rgba(148,163,184,0.12)'}; color: ${isInCustomRoute ? '#6ee7b7' : 'var(--text-secondary)'}; border-color: ${isInCustomRoute ? 'rgba(16,185,129,0.4)' : 'var(--border-glass)'};">
                ${isInCustomRoute ? '✓ Aktif Sefer Rotasında' : '○ Özel Rotada Değil'}
              </span>
            </div>
          </div>
        </div>

        <!-- Quote Card -->
        <div class="glass-card detail-card">
          <div style="font-size: 0.8rem; font-weight: 700; color: var(--accent-gold); text-transform: uppercase; letter-spacing: 0.5px;">
            📜 Şehrin Ruhu & Tefekkür Notu
          </div>
          <p style="font-size: 1.05rem; font-style: italic; color: var(--text-primary); border-left: 3px solid var(--accent-cyan); padding-left: 14px; line-height: 1.6;">
            "${escapeHtml(quoteText)}"
          </p>
        </div>

        ${galleryCard}
        ${historyCard}
        ${spiritualCard}

        <!-- Landmarks & Specialties Grid -->
        <div class="two-col-grid">
          <div class="glass-card detail-card">
            <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-cyan);">
              🏛️ Öne Çıkan Miras & Duraklar
            </h3>
            <div class="landmarks-list" style="grid-template-columns: 1fr;">
              ${landmarksHtml}
            </div>
          </div>

          <div class="glass-card detail-card">
            <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-gold);">
              🍽️ Yöresel Tatlar & Kültür
            </h3>
            <div class="tags-cloud">
              ${specialtiesHtml}
            </div>

            <div style="margin-top: 16px; border-top: 1px solid var(--border-glass); padding-top: 14px;">
              <h4 style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 6px;">
                🗺️ Koordinat Bilgisi <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal;">(Kopyalamak için tıklayın)</span>
              </h4>
              <p id="city-coord-copy-badge" role="button" tabindex="0" title="Koordinatı panoya kopyala" style="font-family: monospace; font-size: 0.85rem; color: var(--accent-cyan); cursor: pointer; display: inline-flex; align-items: center; gap: 8px; padding: 4px 10px; border-radius: 6px; background: rgba(0, 242, 254, 0.08); border: 1px solid rgba(0, 242, 254, 0.25);">
                <span>${p.lat.toFixed(4)}° K, ${p.lng.toFixed(4)}° D</span>
                <span style="font-size: 0.75rem;">📋</span>
              </p>
            </div>
          </div>
        </div>

        ${fiveDayPlanCard}
        ${reflectionCard}
        ${literaryCard}

        <!-- Library Nomad Card -->
        <div class="glass-card detail-card">
          <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-emerald); display: flex; align-items: center; gap: 8px;">
            📖 Seyyahın Kütüphane Ofisi (Çalışma Ortamı)
          </h3>
          <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.6;">
            ${escapeHtml(libraryText)}
          </p>
        </div>

        <!-- Nearest Neighbor Cities -->
        <div class="glass-card detail-card">
          <h3 style="font-family: var(--font-heading); font-size: 1rem; color: var(--accent-cyan);">
            🧭 En Yakın Komşu Menziller
          </h3>
          <div class="neighbor-cards-grid">
            ${neighborsHtml}
          </div>
        </div>

        <!-- Actions & Navigation -->
        <div class="city-actions-bar">
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            ${prevEntry ? `<button class="btn btn-outline" id="city-prev-btn">⬅️ ${escapeHtml(prevEntry[1].name)}</button>` : ''}
            ${nextEntry ? `<button class="btn btn-outline" id="city-next-btn">${escapeHtml(nextEntry[1].name)} ➡️</button>` : ''}
          </div>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button class="btn btn-outline ${state.favorites.has(key) ? 'btn-fav-active' : ''}" id="city-fav-btn">
              ${state.favorites.has(key) ? '★ Favoride' : '☆ Favorile'}
            </button>
            <button class="btn btn-outline" id="city-toggle-custom-route-btn" style="${isInCustomRoute ? 'border-color: var(--accent-emerald); color: #6ee7b7;' : ''}">
              ${isInCustomRoute ? '✓ Rotada' : '➕ Aktif Sefer Rotasına Ekle'}
            </button>
            <button class="btn btn-outline" id="city-compare-btn">⚖️ Bu Şehri Karşılaştır</button>
            <button class="btn btn-outline" id="city-share-btn">🔗 Paylaş</button>
            <button class="btn btn-outline" id="city-route-btn">🧭 Buradan Rota Planla</button>
            <a href="${escapeHtml(p.readme_rel)}" target="_blank" class="btn btn-primary">
              📄 Markdown Günlüğü ➔
            </a>
            <button class="btn btn-outline" id="city-back-btn">🏠 Genel Bakış</button>
          </div>
        </div>
      </div>
    `;

    const backBtn = document.getElementById('city-back-btn');
    if (backBtn) backBtn.addEventListener('click', () => renderDashboard());

    const favBtn = document.getElementById('city-fav-btn');
    if (favBtn) favBtn.addEventListener('click', () => toggleFavorite(key));

    const toggleCustomRouteBtn = document.getElementById('city-toggle-custom-route-btn');
    if (toggleCustomRouteBtn) {
      toggleCustomRouteBtn.addEventListener('click', () => toggleCityInCustomRoute(p.name));
    }

    const compareBtn = document.getElementById('city-compare-btn');
    if (compareBtn) {
      compareBtn.addEventListener('click', () => {
        state.compareCityA = key;
        openView('compare');
      });
    }

    const coordBadge = document.getElementById('city-coord-copy-badge');
    if (coordBadge) {
      const copyCoords = () => {
        const coordText = `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(coordText).then(() => {
            showToast(`📍 Koordinat kopyalandı: ${coordText}`);
          }).catch(() => showToast('Koordinat kopyalanamadı'));
        } else {
          showToast(`📍 Koordinat: ${coordText}`);
        }
      };
      coordBadge.addEventListener('click', copyCoords);
      coordBadge.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          copyCoords();
        }
      });
    }

    const shareBtn = document.getElementById('city-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const shareUrl = `${window.location.origin}${window.location.pathname}#city/${encodeURIComponent(key)}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(() => {
            showToast(`🔗 ${p.name} bağlantısı kopyalandı!`);
          }).catch(() => showToast('Bağlantı kopyalanamadı'));
        }
      });
    }

    const routeBtn = document.getElementById('city-route-btn');
    if (routeBtn) routeBtn.addEventListener('click', () => renderRoutePlanner(p.name));

    const prevBtn = document.getElementById('city-prev-btn');
    if (prevBtn && prevEntry) prevBtn.addEventListener('click', () => selectCity(prevEntry[0]));

    const nextBtn = document.getElementById('city-next-btn');
    if (nextBtn && nextEntry) nextBtn.addEventListener('click', () => selectCity(nextEntry[0]));

    els.viewportContent.querySelectorAll('.neighbor-card').forEach(card => {
      card.addEventListener('click', () => {
        const nk = card.getAttribute('data-neighbor-key');
        if (nk) selectCity(nk);
      });
    });

    els.viewportContent.querySelectorAll('.gallery-thumb-card').forEach(card => {
      const openIdx = () => {
        const idx = parseInt(card.getAttribute('data-gallery-index'), 10) || 0;
        openLightbox(galleryItems, idx);
      };
      card.addEventListener('click', openIdx);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openIdx();
        }
      });
    });
  }

  // 2-Opt TSP Optimizer (keeps start city fixed)
  function twoOptOptimize(stops) {
    if (stops.length <= 3) return stops;

    function pathDist(seq) {
      let sum = 0;
      for (let i = 0; i < seq.length - 1; i++) {
        sum += calcDistKm(seq[i].lat, seq[i].lng, seq[i + 1].lat, seq[i + 1].lng);
      }
      return sum;
    }

    let best = [...stops];
    let bestDist = pathDist(best);
    let improved = true;

    while (improved) {
      improved = false;
      for (let i = 1; i < best.length - 1; i++) {
        for (let j = i + 1; j < best.length; j++) {
          const candidate = [
            ...best.slice(0, i),
            ...best.slice(i, j + 1).reverse(),
            ...best.slice(j + 1)
          ];
          const candDist = pathDist(candidate);
          if (candDist + 0.1 < bestDist) {
            best = candidate;
            bestDist = candDist;
            improved = true;
          }
        }
      }
    }
    return best;
  }

  // Render SVG Preview Map of Turkey + Planned Route
  function buildRouteSvg(route) {
    const W = 820;
    const H = 310;
    const minLng = 25.5, maxLng = 45.0;
    const minLat = 35.7, maxLat = 42.3;

    const projX = lng => 28 + ((lng - minLng) / (maxLng - minLng)) * (W - 56);
    const projY = lat => (H - 26) - ((lat - minLat) / (maxLat - minLat)) * (H - 52);

    const routeNames = new Set(route.map(r => r.name));

    // Background dots for all 81 provinces
    const bgDots = Object.values(state.data.provinces).map(p => {
      if (routeNames.has(p.name)) return '';
      const x = projX(p.lng).toFixed(1);
      const y = projY(p.lat).toFixed(1);
      const fill = p.visited ? 'rgba(16, 185, 129, 0.55)' : 'rgba(148, 163, 184, 0.35)';
      return `<circle cx="${x}" cy="${y}" r="3.2" fill="${fill}"><title>${escapeHtml(p.name)}</title></circle>`;
    }).join('');

    // Polyline for route
    const pointsAttr = route.map(s => `${projX(s.lng).toFixed(1)},${projY(s.lat).toFixed(1)}`).join(' ');

    // Segment distance midpoint labels
    const segmentLabels = route.slice(1).map((stop, idx) => {
      const prev = route[idx];
      const mx = (projX(prev.lng) + projX(stop.lng)) / 2;
      const my = (projY(prev.lat) + projY(stop.lat)) / 2;
      if (!stop.distFromPrev) return '';
      return `
        <g pointer-events="none">
          <rect x="${(mx - 24).toFixed(1)}" y="${(my - 8).toFixed(1)}" width="48" height="14" rx="4" fill="rgba(4, 18, 29, 0.85)" stroke="rgba(0, 242, 254, 0.35)" stroke-width="0.8" />
          <text x="${mx.toFixed(1)}" y="${(my + 2).toFixed(1)}" text-anchor="middle" font-size="8" font-weight="700" fill="#67e8f9" font-family="Plus Jakarta Sans, sans-serif">+${stop.distFromPrev} km</text>
        </g>
      `;
    }).join('');

    // Numbered clickable route stops
    const routeNodes = route.map((s, idx) => {
      const x = projX(s.lng);
      const y = projY(s.lat);
      const isStart = idx === 0;
      const fill = isStart ? '#f59e0b' : '#00f2fe';
      const labelY = y - 12;
      return `
        <g class="route-svg-stop-node" data-svg-stop-key="${escapeHtml(s._key || '')}" style="cursor: pointer;" role="button" tabindex="0">
          <title>${escapeHtml(s.name)} (${idx === 0 ? 'Başlangıç' : `+${s.distFromPrev} km`}) — Şehri İncele</title>
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isStart ? 9.5 : 8}" fill="${fill}" stroke="#04121d" stroke-width="2" />
          <text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#04121d" font-family="Outfit, sans-serif">${idx + 1}</text>
          <text x="${x.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" fill="#f8fafc" font-family="Plus Jakarta Sans, sans-serif">${escapeHtml(s.name)}</text>
        </g>
      `;
    }).join('');

    return `
      <svg class="route-svg-map" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Anadolu Rota Haritası Önizlemesi">
        ${bgDots}
        <polyline points="${pointsAttr}" fill="none" stroke="rgba(0, 242, 254, 0.25)" stroke-width="4" />
        <polyline points="${pointsAttr}" fill="none" stroke="#00f2fe" stroke-width="2.5" stroke-dasharray="7,5" stroke-opacity="0.92">
          <animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.4s" repeatCount="indefinite" />
        </polyline>
        ${segmentLabels}
        ${routeNodes}
      </svg>
    `;
  }

  // Render Full 162-Photo Anatolia Gallery View
  function renderGalleryView(updateHash = true) {
    state.currentView = 'gallery';
    state.selectedCityKey = null;
    if (updateHash) setHash('#gallery');
    updateNavHighlight();
    renderCitiesList();
    if (els.viewportContent) els.viewportContent.scrollTop = 0;

    const qNorm = normalizeTurkish(state.galleryQuery || '');
    const allEntries = Object.entries(state.data.provinces)
      .filter(([key, p]) => {
        if (state.galleryRegion !== 'all' && p.region_code !== state.galleryRegion) return false;
        if (state.galleryStatus === 'visited' && !p.visited) return false;
        if (state.galleryStatus === 'unvisited' && p.visited) return false;
        if (state.galleryStatus === 'favorites' && !state.favorites.has(key)) return false;
        if (qNorm) {
          const hay = normalizeTurkish([
            p.name,
            p.region,
            String(p.plate),
            ...(p.landmarks || []),
            ...(p.specialties || [])
          ].join(' '));
          if (!hay.includes(qNorm)) return false;
        }
        return true;
      })
      .sort((a, b) => a[1].name.localeCompare(b[1].name, 'tr'));

    const galleryPhotos = [];
    allEntries.forEach(([key, p]) => {
      if (p.has_banner) {
        galleryPhotos.push({
          key,
          city: p.name,
          region: p.region,
          visited: p.visited,
          src: p.banner_rel,
          caption: `${p.name} (${p.region}) — Menzil Kapak`
        });
      }
      if (p.has_gallery) {
        galleryPhotos.push({
          key,
          city: p.name,
          region: p.region,
          visited: p.visited,
          src: p.gallery_rel,
          caption: `${p.name} (${p.region}) — Şehir Vitrini`
        });
      }
    });

    const regionButtonsHtml = `
      <button class="filter-pill ${state.galleryRegion === 'all' ? 'active' : ''}" data-g-region="all">🇹🇷 Tümü (${state.data.stats.total_photos || 162})</button>
      ${Object.entries(state.data.regions).map(([code, info]) => `
        <button class="filter-pill ${state.galleryRegion === code ? 'active' : ''}" data-g-region="${escapeHtml(code)}">${info.icon} ${escapeHtml(info.name.replace(' Bölgesi', ''))}</button>
      `).join('')}
    `;

    const statusButtonsHtml = `
      <button class="filter-pill ${state.galleryStatus === 'all' ? 'active' : ''}" data-g-status="all">Tümü</button>
      <button class="filter-pill ${state.galleryStatus === 'visited' ? 'active' : ''}" data-g-status="visited">✅ Gezilen İller</button>
      <button class="filter-pill ${state.galleryStatus === 'unvisited' ? 'active' : ''}" data-g-status="unvisited">⏳ Bekleyen İller</button>
      <button class="filter-pill ${state.galleryStatus === 'favorites' ? 'active' : ''}" data-g-status="favorites">⭐ Favoriler</button>
    `;

    const cardsHtml = galleryPhotos.length > 0 ? galleryPhotos.map((item, idx) => `
      <div class="glass-card mega-gallery-card">
        <div class="mega-gallery-img-wrap" data-mega-idx="${idx}">
          <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="lazy" />
          <span class="mega-gallery-badge ${item.visited ? 'visited' : 'unvisited'}">${item.visited ? '✓ Gezildi' : '⏳ Bekliyor'}</span>
        </div>
        <div class="mega-gallery-card-meta">
          <div>
            <div style="font-family: var(--font-heading); font-weight: 700; font-size: 0.9rem;">${escapeHtml(item.city)}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted);">${escapeHtml(item.region)}</div>
          </div>
          <button class="mega-gallery-city-btn" data-open-city="${escapeHtml(item.key)}">İncele ➔</button>
        </div>
      </div>
    `).join('') : `
      <div class="glass-card detail-card" style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 32px;">
        Aradığınız filtre veya arama sorgusuna uygun fotoğraf bulunamadı.
      </div>
    `;

    els.viewportContent.innerHTML = `
      <div class="dashboard-view">
        <div class="glass-card detail-card">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <h2 style="font-family: var(--font-heading); font-size: 1.45rem; color: var(--accent-cyan);">
                📸 Anadolu Menzil Fotoğraf Galerisi (${galleryPhotos.length} Görsel)
              </h2>
              <p style="font-size: 0.85rem; color: var(--text-secondary);">
                81 ilin tamamına ait yüksek çözünürlüklü kapak ve şehir vitrini fotoğrafları. Tam ekran Lightbox için herhangi bir fotoğrafa tıklayın.
              </p>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button class="btn btn-primary" id="gallery-slideshow-btn" ${galleryPhotos.length === 0 ? 'disabled' : ''}>🎬 Slayt Gösterisi Başlat</button>
              <button class="btn btn-outline" id="gallery-back-btn">🏠 Genel Bakış</button>
            </div>
          </div>
          <div class="gallery-filter-bar" style="display: flex; flex-direction: column; gap: 10px; margin-top: 12px;">
            <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center; justify-content: space-between;">
              <div style="flex: 1; min-width: 220px; max-width: 360px;">
                <input type="search" id="gallery-search-input" class="search-input" placeholder="🔍 Şehir, miras veya bölge ara..." value="${escapeHtml(state.galleryQuery)}" style="width: 100%; padding: 8px 12px; border-radius: 8px; border: 1px solid var(--border-glass); background: rgba(15, 23, 42, 0.55); color: var(--text-primary); font-size: 0.84rem;" />
              </div>
              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                ${statusButtonsHtml}
              </div>
            </div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              ${regionButtonsHtml}
            </div>
          </div>
        </div>

        <div class="mega-gallery-grid">
          ${cardsHtml}
        </div>
      </div>
    `;

    const backBtn = document.getElementById('gallery-back-btn');
    if (backBtn) backBtn.addEventListener('click', () => renderDashboard());

    const slideshowBtn = document.getElementById('gallery-slideshow-btn');
    if (slideshowBtn) {
      slideshowBtn.addEventListener('click', () => {
        if (galleryPhotos.length > 0) {
          openLightbox(galleryPhotos, 0);
          toggleLightboxSlideshow(true);
        }
      });
    }

    const searchEl = document.getElementById('gallery-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        state.galleryQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderGalleryView(false);
        const nextInput = document.getElementById('gallery-search-input');
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch (err) {}
        }
      });
    }

    els.viewportContent.querySelectorAll('[data-g-region]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.galleryRegion = btn.getAttribute('data-g-region');
        renderGalleryView(false);
      });
    });

    els.viewportContent.querySelectorAll('[data-g-status]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.galleryStatus = btn.getAttribute('data-g-status');
        renderGalleryView(false);
      });
    });

    els.viewportContent.querySelectorAll('[data-mega-idx]').forEach(wrap => {
      wrap.addEventListener('click', () => {
        const idx = parseInt(wrap.getAttribute('data-mega-idx'), 10) || 0;
        openLightbox(galleryPhotos, idx);
      });
    });

    els.viewportContent.querySelectorAll('[data-open-city]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ck = btn.getAttribute('data-open-city');
        if (ck) selectCity(ck);
      });
    });
  }

  // Render Route Planner View
  function renderRoutePlanner(presetStartCity, updateHash = true) {
    state.currentView = 'route';
    state.selectedCityKey = null;
    if (presetStartCity) {
      state.routeStartCity = presetStartCity;
      state.routeMode = 'auto';
    }
    if (updateHash) setHash('#route');
    updateNavHighlight();
    renderCitiesList();

    const sortedProvinces = Object.entries(state.data.provinces)
      .sort((a, b) => a[1].name.localeCompare(b[1].name, 'tr'));

    const optionsHtml = sortedProvinces.map(([, p]) => `
      <option value="${escapeHtml(p.name)}" ${p.name === state.routeStartCity ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.region)})</option>
    `).join('');

    const addStopOptionsHtml = sortedProvinces.map(([, p]) => `
      <option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.region)})</option>
    `).join('');

    const regionOptionsHtml = `
      <option value="all" ${state.routeRegion === 'all' ? 'selected' : ''}>Tüm Türkiye (7 Bölge)</option>
      ${Object.entries(state.data.regions).map(([code, r]) => `
        <option value="${escapeHtml(code)}" ${state.routeRegion === code ? 'selected' : ''}>${r.icon} Sadece ${escapeHtml(r.name)}</option>
      `).join('')}
    `;

    const isCustom = state.routeMode === 'custom';

    els.viewportContent.innerHTML = `
      <div class="dashboard-view">
        <div class="glass-card detail-card">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <h2 style="font-family: var(--font-heading); font-size: 1.4rem; color: var(--accent-cyan); display: flex; align-items: center; gap: 10px;">
              🧭 Akıllı Rota Planlayıcı
            </h2>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button class="filter-pill ${isCustom ? 'active' : ''}" id="btn-mode-custom">🎯 Özel Sefer Rotam (Ankara ➔ Edirne)</button>
              <button class="filter-pill ${!isCustom ? 'active' : ''}" id="btn-mode-auto">⚡ Otomatik 2-Opt Planlayıcı</button>
            </div>
          </div>

          <p style="font-size: 0.85rem; color: var(--text-secondary);">
            ${isCustom
              ? 'Aktif Batı Karadeniz & Trakya sefer rotanız (Bolu hariç; Düzce sonrası Sakarya, İstanbul ve Edirne). Dilediğiniz durağı ekleyip çıkarabilirsiniz.'
              : 'Seçtiğiniz başlangıç noktasından itibaren henüz ziyaret edilmemiş iller arasından en kısa karayolu mesafesini hesaplar ve 2-Opt algoritmasıyla optimize eder.'}
          </p>

          ${isCustom ? `
            <div style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; align-items: flex-end;">
              <div style="flex: 1; min-width: 220px;">
                <label style="font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Rotaya Durak Ekle</label>
                <select id="custom-add-select" class="region-select" style="margin-top: 4px;">
                  ${addStopOptionsHtml}
                </select>
              </div>
              <button class="btn btn-primary" id="btn-custom-add">➕ Durak Ekle</button>
              <button class="btn btn-outline" id="btn-custom-two-opt">⚡ Özel Rotayı 2-Opt ile Sırala</button>
              <button class="btn btn-outline" id="btn-custom-reverse">🔄 Rotayı Ters Çevir</button>
              <button class="btn btn-outline" id="btn-custom-reset">↺ Varsayılan Rotaya Dön</button>
            </div>
          ` : `
            <div style="display: flex; gap: 14px; margin-top: 12px; flex-wrap: wrap; align-items: flex-end;">
              <div style="flex: 1; min-width: 190px;">
                <label style="font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Başlangıç Şehri</label>
                <select id="route-start-select" class="region-select" style="margin-top: 4px;">
                  ${optionsHtml}
                </select>
              </div>

              <div style="flex: 1; min-width: 190px;">
                <label style="font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Hedef Bölge</label>
                <select id="route-region-select" class="region-select" style="margin-top: 4px;">
                  ${regionOptionsHtml}
                </select>
              </div>

              <div style="width: 130px;">
                <label style="font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Durak Sayısı</label>
                <select id="route-stops-select" class="region-select" style="margin-top: 4px;">
                  <option value="5" ${state.routeStops === 5 ? 'selected' : ''}>5 Durak</option>
                  <option value="7" ${state.routeStops === 7 ? 'selected' : ''}>7 Durak</option>
                  <option value="9" ${state.routeStops === 9 ? 'selected' : ''}>9 Durak</option>
                  <option value="12" ${state.routeStops === 12 ? 'selected' : ''}>12 Durak</option>
                  <option value="15" ${state.routeStops === 15 ? 'selected' : ''}>15 Durak</option>
                </select>
              </div>

              <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); padding: 9px 12px; background: rgba(30,41,59,0.6); border: 1px solid var(--border-glass); border-radius: var(--radius-md); cursor: pointer;">
                <input type="checkbox" id="route-opt-check" ${state.routeOptimize ? 'checked' : ''} />
                2-Opt Optimizasyon
              </label>

              <button class="btn btn-primary" id="btn-calc-route">⚡ Rotayı Hesapla</button>
            </div>
          `}
        </div>

        <div id="route-results-container"></div>
      </div>
    `;

    document.getElementById('btn-mode-custom').addEventListener('click', () => {
      state.routeMode = 'custom';
      renderRoutePlanner(null, false);
    });
    document.getElementById('btn-mode-auto').addEventListener('click', () => {
      state.routeMode = 'auto';
      renderRoutePlanner(null, false);
    });

    if (isCustom) {
      document.getElementById('btn-custom-add').addEventListener('click', () => {
        const city = document.getElementById('custom-add-select').value;
        if (city && !state.customRouteCities.includes(city)) {
          state.customRouteCities.push(city);
          showToast(`➕ ${city} rotaya eklendi`);
          renderCitiesList();
          calculateAndRenderRoute();
        } else if (city) {
          showToast(`ℹ️ ${city} zaten rotada yer alıyor`);
        }
      });
      const btnCustomTwoOpt = document.getElementById('btn-custom-two-opt');
      if (btnCustomTwoOpt) {
        btnCustomTwoOpt.addEventListener('click', () => {
          const allEntries = Object.entries(state.data.provinces).map(([key, p]) => ({ ...p, _key: key }));
          const currentStops = state.customRouteCities
            .map(name => allEntries.find(p => normalizeTurkish(p.name) === normalizeTurkish(name)))
            .filter(Boolean);
          if (currentStops.length <= 3) {
            showToast('ℹ️ 2-Opt sıralaması için en az 4 durak gereklidir');
            return;
          }
          const optimized = twoOptOptimize(currentStops);
          state.customRouteCities = optimized.map(s => s.name);
          showToast('⚡ Özel sefer rotası 2-Opt algoritması ile en kısa mesafeye göre sıralandı');
          calculateAndRenderRoute();
        });
      }
      const btnCustomReverse = document.getElementById('btn-custom-reverse');
      if (btnCustomReverse) {
        btnCustomReverse.addEventListener('click', () => {
          if (state.customRouteCities.length < 2) return;
          state.customRouteCities.reverse();
          showToast(`🔄 Rota ters çevrildi (${state.customRouteCities[0]} ➔ ${state.customRouteCities[state.customRouteCities.length - 1]})`);
          calculateAndRenderRoute();
        });
      }
      document.getElementById('btn-custom-reset').addEventListener('click', () => {
        state.customRouteCities = Array.isArray(state.data.custom_route)
          ? [...state.data.custom_route]
          : ['Ankara', 'Çankırı', 'Kastamonu', 'Karabük', 'Bartın', 'Zonguldak', 'Düzce', 'Sakarya', 'İstanbul', 'Edirne'];
        showToast('↺ Varsayılan Ankara ➔ Edirne rotasına dönüldü');
        renderCitiesList();
        calculateAndRenderRoute();
      });
    } else {
      document.getElementById('btn-calc-route').addEventListener('click', calculateAndRenderRoute);
      document.getElementById('route-start-select').addEventListener('change', calculateAndRenderRoute);
      document.getElementById('route-region-select').addEventListener('change', calculateAndRenderRoute);
      document.getElementById('route-stops-select').addEventListener('change', calculateAndRenderRoute);
      document.getElementById('route-opt-check').addEventListener('change', calculateAndRenderRoute);
    }

    calculateAndRenderRoute();
  }

  function calculateAndRenderRoute() {
    const allEntries = Object.entries(state.data.provinces).map(([key, p]) => ({ ...p, _key: key }));
    const container = document.getElementById('route-results-container');

    let finalSeq = [];
    let savedKm = 0;

    if (state.routeMode === 'custom') {
      finalSeq = state.customRouteCities
        .map(name => allEntries.find(p => normalizeTurkish(p.name) === normalizeTurkish(name)))
        .filter(Boolean);

      if (finalSeq.length === 0) {
        container.innerHTML = `
          <div class="glass-card detail-card" style="text-align: center; color: var(--text-muted);">
            Rotada hiç durak kalmadı. Yukarıdan yeni durak ekleyebilir veya varsayılan rotaya dönebilirsiniz.
          </div>
        `;
        return;
      }
    } else {
      const startName = document.getElementById('route-start-select').value;
      const regionCode = document.getElementById('route-region-select').value;
      const stopsCount = parseInt(document.getElementById('route-stops-select').value, 10);
      const useTwoOpt = document.getElementById('route-opt-check').checked;

      state.routeStartCity = startName;
      state.routeRegion = regionCode;
      state.routeStops = stopsCount;
      state.routeOptimize = useTwoOpt;

      const startCity = allEntries.find(p => p.name.toLowerCase() === startName.toLowerCase()) || allEntries[0];
      const unvisited = allEntries.filter(p =>
        !p.visited &&
        p.name !== startCity.name &&
        (regionCode === 'all' || p.region_code === regionCode)
      );

      if (unvisited.length === 0) {
        container.innerHTML = `
          <div class="glass-card detail-card" style="text-align: center; color: var(--accent-emerald);">
            🎉 Tebrikler! Seçilen bölgede ziyaret edilmemiş il kalmadı!
          </div>
        `;
        return;
      }

      // Greedy Nearest Neighbor
      let current = startCity;
      let remaining = [...unvisited];
      let greedyRoute = [current];

      while (remaining.length > 0 && greedyRoute.length <= stopsCount) {
        let nearest = remaining[0];
        let minDist = Infinity;
        for (const candidate of remaining) {
          const d = calcDistKm(current.lat, current.lng, candidate.lat, candidate.lng);
          if (d < minDist) {
            minDist = d;
            nearest = candidate;
          }
        }
        greedyRoute.push(nearest);
        remaining = remaining.filter(c => c.name !== nearest.name);
        current = nearest;
      }

      const computeRoadKm = seq => {
        let total = 0;
        for (let i = 1; i < seq.length; i++) {
          total += Math.round(calcDistKm(seq[i - 1].lat, seq[i - 1].lng, seq[i].lat, seq[i].lng) * 1.35);
        }
        return total;
      };

      const greedyKm = computeRoadKm(greedyRoute);
      finalSeq = useTwoOpt ? twoOptOptimize(greedyRoute) : greedyRoute;
      savedKm = Math.max(0, greedyKm - computeRoadKm(finalSeq));
    }

    let cumulative = 0;
    const route = finalSeq.map((stop, idx) => {
      const dist = idx === 0
        ? 0
        : Math.round(calcDistKm(finalSeq[idx - 1].lat, finalSeq[idx - 1].lng, stop.lat, stop.lng) * 1.35);
      cumulative += dist;
      return { ...stop, distFromPrev: dist, cumulativeKm: cumulative };
    });

    const totalKm = route[route.length - 1].cumulativeKm;
    const estHours = (totalKm / 80).toFixed(1);
    const seferDays = Math.max(0, route.length - 1) * 5;
    const isCustom = state.routeMode === 'custom';

    const svgMapHtml = buildRouteSvg(route);

    const stopsHtml = route.map((stop, idx) => `
      <div class="glass-card route-stop-card" data-stop-key="${escapeHtml(stop._key)}">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 34px; height: 34px; flex-shrink: 0; border-radius: 50%; background: ${idx === 0 ? 'var(--accent-gold)' : 'rgba(30,41,59,0.9)'}; color: ${idx === 0 ? '#04121d' : 'var(--accent-cyan)'}; border: 1px solid ${idx === 0 ? 'var(--accent-gold)' : 'var(--accent-cyan)'}; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.85rem;">
            ${idx + 1}
          </div>
          <div>
            <div style="font-family: var(--font-heading); font-weight: 700; font-size: 1rem; color: var(--text-primary);">
              ${escapeHtml(stop.name)} <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: normal;">(${escapeHtml(stop.region)})</span>
            </div>
            <div style="font-size: 0.76rem; color: var(--text-secondary);">
              📍 ${escapeHtml(stop.landmarks ? stop.landmarks[0] : 'Tarihi Merkez')} • 🍽️ ${escapeHtml(stop.specialties ? stop.specialties[0] : 'Lezzet')}
            </div>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-shrink: 0;">
          <div style="text-align: right;">
            <div style="font-family: var(--font-heading); font-weight: 700; color: var(--accent-gold); font-size: 0.9rem;">
              ${idx === 0 ? 'BAŞLANGIÇ' : `+${stop.distFromPrev.toLocaleString('tr-TR')} km`}
            </div>
            ${idx > 0 ? `<div style="font-size: 0.72rem; color: var(--text-muted);">Toplam ${stop.cumulativeKm.toLocaleString('tr-TR')} km</div>` : ''}
          </div>
          ${isCustom ? `
            <div style="display: flex; align-items: center; gap: 4px;">
              <button class="btn btn-outline" style="padding: 4px 7px; font-size: 0.75rem;" data-move-stop-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Yukarı Taşı">↑</button>
              <button class="btn btn-outline" style="padding: 4px 7px; font-size: 0.75rem;" data-move-stop-down="${idx}" ${idx === route.length - 1 ? 'disabled' : ''} title="Aşağı Taşı">↓</button>
              <button class="btn btn-outline" style="padding: 4px 8px; font-size: 0.75rem;" data-remove-stop="${escapeHtml(stop.name)}" title="Durağı Rotadan Çıkar">✕</button>
            </div>
          ` : ''}
        </div>
      </div>
    `).join('');

    const routeToolsMod = (window.SEYYAH_MODULES && window.SEYYAH_MODULES.routeTools) || null;
    const routeToolsHtml = (routeToolsMod && typeof routeToolsMod.renderToolbar === 'function')
      ? routeToolsMod.renderToolbar(route, getModuleCtx())
      : '';

    container.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div class="glass-card route-svg-card">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px;">
            <h3 style="font-family: var(--font-heading); font-size: 1.05rem; color: var(--text-primary);">
              🗺️ ${isCustom ? 'Özel Sefer Rotası' : 'Anadolu Rota Önizlemesi'} (${route.length} Durak)
            </h3>
            <div class="route-summary-pills">
              <span class="route-summary-pill" style="color: var(--accent-emerald);">🛣️ ${totalKm.toLocaleString('tr-TR')} km</span>
              <span class="route-summary-pill" style="color: var(--accent-cyan);">⏱️ ~${estHours} saat sürüş</span>
              <span class="route-summary-pill" style="color: var(--accent-gold);">⛺ ${seferDays} gün (5 Gün Kuralı)</span>
              ${savedKm > 0 ? `<span class="route-summary-pill" style="color: #a7f3d0; border-color: rgba(16,185,129,0.4);">⚡ 2-Opt Tasarruf: -${savedKm} km</span>` : ''}
            </div>
          </div>
          ${svgMapHtml}
        </div>
        ${routeToolsHtml}
        ${stopsHtml}
      </div>
    `;

    if (routeToolsMod && typeof routeToolsMod.bindToolbarEvents === 'function') {
      routeToolsMod.bindToolbarEvents(container, route, getModuleCtx());
    }

    container.querySelectorAll('[data-move-stop-up]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.getAttribute('data-move-stop-up'), 10);
        if (idx > 0 && idx < state.customRouteCities.length) {
          const temp = state.customRouteCities[idx - 1];
          state.customRouteCities[idx - 1] = state.customRouteCities[idx];
          state.customRouteCities[idx] = temp;
          calculateAndRenderRoute();
        }
      });
    });

    container.querySelectorAll('[data-move-stop-down]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.getAttribute('data-move-stop-down'), 10);
        if (idx >= 0 && idx < state.customRouteCities.length - 1) {
          const temp = state.customRouteCities[idx + 1];
          state.customRouteCities[idx + 1] = state.customRouteCities[idx];
          state.customRouteCities[idx] = temp;
          calculateAndRenderRoute();
        }
      });
    });

    container.querySelectorAll('[data-remove-stop]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const name = btn.getAttribute('data-remove-stop');
        state.customRouteCities = state.customRouteCities.filter(c => c !== name);
        showToast(`✕ ${name} rotadan çıkarıldı`);
        renderCitiesList();
        calculateAndRenderRoute();
      });
    });

    container.querySelectorAll('[data-svg-stop-key]').forEach(node => {
      const openNodeCity = () => {
        const sk = node.getAttribute('data-svg-stop-key');
        if (sk) selectCity(sk);
      };
      node.addEventListener('click', openNodeCity);
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openNodeCity();
        }
      });
    });

    container.querySelectorAll('.route-stop-card').forEach(card => {
      card.addEventListener('click', () => {
        const sk = card.getAttribute('data-stop-key');
        if (sk) selectCity(sk);
      });
    });
  }

  // Web Audio API Warm Organic Sufi & Nature Soundscapes + Header Popover
  function createLoopingPinkNoise(ctx, seconds = 4) {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }
    // Crossfade loop seam to eliminate clicks
    const fadeLen = Math.min(2048, Math.floor(bufferSize * 0.05));
    for (let i = 0; i < fadeLen; i++) {
      const t = i / fadeLen;
      output[bufferSize - fadeLen + i] = output[bufferSize - fadeLen + i] * (1 - t) + output[i] * t;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  function toggleAmbientPopover(forceOpen) {
    const pop = document.getElementById('ambient-popover');
    if (!pop) return;
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !pop.classList.contains('open');
    pop.classList.toggle('open', willOpen);
    if (els.btnAmbient) els.btnAmbient.setAttribute('aria-expanded', String(willOpen));
  }

  function cycleAmbientSound() {
    toggleAmbientPopover();
  }

  function selectAmbientById(id) {
    const idx = SOUNDSCAPES.findIndex(s => s.id === id);
    if (idx < 0) return;
    if (state.soundIndex === idx) {
      stopAmbientSound(true);
      showToast('🔇 Tefekkür sesi kapatıldı');
      return;
    }
    stopAmbientSound(false);
    state.soundIndex = idx;
    startAmbientPreset(SOUNDSCAPES[idx]);
    showToast(`🎧 ${SOUNDSCAPES[idx].label} açıldı`);
  }

  function setAmbientVolume(val01) {
    state.soundVolume = Math.max(0, Math.min(1, val01));
    if (state.audioElement) {
      state.audioElement.volume = state.soundVolume;
    }
    if (state.audioMasterGain && state.audioCtx) {
      state.audioMasterGain.gain.setTargetAtTime(state.soundVolume * 0.22, state.audioCtx.currentTime, 0.08);
    }
    const lbl = document.getElementById('ambient-volume-val');
    if (lbl) lbl.textContent = `%${Math.round(state.soundVolume * 100)}`;
  }

  function startAmbientPreset(preset) {
    try {
      // Real recorded Turkish Sufi Ney Taksimi (assets/ney_tasavvuf.mp3)
      if (preset.id === 'ney') {
        const audio = new Audio('assets/ney_tasavvuf.mp3');
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = 0.01;
        state.audioElement = audio;

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(() => {
            // Smooth fade-in to target volume
            const targetVol = state.soundVolume;
            const steps = 16;
            let step = 0;
            const fadeId = setInterval(() => {
              if (!state.audioElement || state.audioElement !== audio) {
                clearInterval(fadeId);
                return;
              }
              step += 1;
              audio.volume = Math.min(targetVol, (step / steps) * targetVol);
              if (step >= steps) clearInterval(fadeId);
            }, 35);
            state.audioTimers.push(fadeId);
          }).catch((err) => {
            console.warn('Ney MP3 oynatılamadı:', err);
          });
        }
        updateAmbientButton();
        return;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      if (state.audioCtx.state === 'suspended') state.audioCtx.resume();

      const ctx = state.audioCtx;
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(Math.max(0.001, state.soundVolume * 0.22), now + 0.65);
      masterGain.connect(ctx.destination);
      state.audioMasterGain = masterGain;

      const nodes = [masterGain];

      if (preset.id === 'ney') {
        // Tasavvufi Hicaz Makamı Ney Taksimi + Dergâh Kubbe Akustiği (Convolution Reverb) + Kadife Dem
        const createDomeReverb = (audioCtx, durationSec = 3.8, decay = 2.6) => {
          const len = Math.floor(audioCtx.sampleRate * durationSec);
          const ir = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
          for (let ch = 0; ch < 2; ch++) {
            const data = ir.getChannelData(ch);
            let lp = 0;
            for (let i = 0; i < len; i++) {
              const t = i / len;
              const env = Math.pow(1 - t, decay);
              const n = (Math.random() * 2 - 1) * env;
              lp = lp * 0.72 + n * 0.28; // warm stone dome damping
              data[i] = lp * 0.65;
            }
          }
          const conv = audioCtx.createConvolver();
          conv.buffer = ir;
          return conv;
        };

        const reverb = createDomeReverb(ctx, 3.8, 2.5);
        const wetGain = ctx.createGain();
        wetGain.gain.setValueAtTime(0.68, now);
        const dryGain = ctx.createGain();
        dryGain.gain.setValueAtTime(0.55, now);

        reverb.connect(wetGain);
        wetGain.connect(masterGain);
        dryGain.connect(masterGain);

        // 1. Kadife Derin Dem (Tanbur / Ney Dem — D2 & A2)
        const demFilter = ctx.createBiquadFilter();
        demFilter.type = 'lowpass';
        demFilter.frequency.setValueAtTime(240, now);

        const dem1 = ctx.createOscillator();
        dem1.type = 'sine';
        dem1.frequency.setValueAtTime(73.42, now); // D2
        const dem1Gain = ctx.createGain();
        dem1Gain.gain.setValueAtTime(0.22, now);

        const dem2 = ctx.createOscillator();
        dem2.type = 'sine';
        dem2.frequency.setValueAtTime(146.83, now); // D3
        const dem2Gain = ctx.createGain();
        dem2Gain.gain.setValueAtTime(0.11, now);

        const demBreathLfo = ctx.createOscillator();
        demBreathLfo.type = 'sine';
        demBreathLfo.frequency.setValueAtTime(0.09, now);
        const demBreathDepth = ctx.createGain();
        demBreathDepth.gain.setValueAtTime(0.04, now);
        demBreathLfo.connect(demBreathDepth);
        demBreathDepth.connect(dem2Gain.gain);

        dem1.connect(dem1Gain); dem1Gain.connect(demFilter);
        dem2.connect(dem2Gain); dem2Gain.connect(demFilter);
        demFilter.connect(dryGain);
        demFilter.connect(reverb);

        dem1.start(); dem2.start(); demBreathLfo.start();
        nodes.push(reverb, wetGain, dryGain, demFilter, dem1, dem1Gain, dem2, dem2Gain, demBreathLfo, demBreathDepth);

        // 2. Sürekli Nefesli Ney Sesi (Hicaz Makamı — D4 karar: D4, Eb4, F#4, G4, A4, Bb4, C5, D5)
        const HICAZ_PHRASES = [
          // Huzurlu açılış (D4 -> F#4 -> G4 -> A4 -> G4 -> F#4 -> Eb4 -> D4)
          [
            { f: 293.66, d: 3.4 }, { f: 369.99, d: 2.6 }, { f: 392.00, d: 3.2 },
            { f: 440.00, d: 4.2 }, { f: 392.00, d: 2.4 }, { f: 369.99, d: 2.8 },
            { f: 311.13, d: 2.5 }, { f: 293.66, d: 4.6 }
          ],
          // Yükseliş ve tefekkür (A4 -> Bb4 -> C5 -> D5 -> C5 -> Bb4 -> A4)
          [
            { f: 440.00, d: 3.0 }, { f: 466.16, d: 2.4 }, { f: 523.25, d: 2.8 },
            { f: 587.33, d: 4.4 }, { f: 523.25, d: 2.6 }, { f: 466.16, d: 2.8 },
            { f: 440.00, d: 4.2 }
          ],
          // Karara iniş (G4 -> F#4 -> Eb4 -> D4 -> C4 -> D4)
          [
            { f: 392.00, d: 3.2 }, { f: 369.99, d: 2.6 }, { f: 311.13, d: 3.0 },
            { f: 293.66, d: 3.6 }, { f: 261.63, d: 2.2 }, { f: 293.66, d: 5.0 }
          ]
        ];

        const neyBus = ctx.createGain();
        neyBus.gain.setValueAtTime(0.0001, now);

        const neyFilter = ctx.createBiquadFilter();
        neyFilter.type = 'lowpass';
        neyFilter.frequency.setValueAtTime(1100, now);
        neyFilter.Q.setValueAtTime(1.5, now);

        // Ana ney sinüs + 2. harmonik + kamış nefesi
        const neyMain = ctx.createOscillator();
        neyMain.type = 'sine';
        neyMain.frequency.setValueAtTime(293.66, now);

        const neyHarm = ctx.createOscillator();
        neyHarm.type = 'sine';
        neyHarm.frequency.setValueAtTime(587.33, now);
        const neyHarmGain = ctx.createGain();
        neyHarmGain.gain.setValueAtTime(0.14, now);

        // Doğal Neyzen vibratosu (4.6 Hz hafif salınım)
        const vibLfo = ctx.createOscillator();
        vibLfo.type = 'sine';
        vibLfo.frequency.setValueAtTime(4.6, now);
        const vibGain = ctx.createGain();
        vibGain.gain.setValueAtTime(2.4, now);
        vibLfo.connect(vibGain);
        vibGain.connect(neyMain.frequency);

        // Kamış hava hışırtısı (melodiyi takip eden bandpass pembe gürültü)
        const reedAir = createLoopingPinkNoise(ctx, 4);
        const reedBand = ctx.createBiquadFilter();
        reedBand.type = 'bandpass';
        reedBand.frequency.setValueAtTime(587.33, now);
        reedBand.Q.setValueAtTime(5.5, now);
        const reedGain = ctx.createGain();
        reedGain.gain.setValueAtTime(0.32, now);

        neyMain.connect(neyFilter);
        neyHarm.connect(neyHarmGain); neyHarmGain.connect(neyFilter);
        reedAir.connect(reedBand); reedBand.connect(reedGain); reedGain.connect(neyFilter);
        neyFilter.connect(neyBus);
        neyBus.connect(dryGain);
        neyBus.connect(reverb);

        neyMain.start(); neyHarm.start(); vibLfo.start(); reedAir.start();
        nodes.push(neyBus, neyFilter, neyMain, neyHarm, neyHarmGain, vibLfo, vibGain, reedAir, reedBand, reedGain);

        // Taksim cümlelerini yavaşça ve nefesli şekilde çalan zamanlayıcı
        let phraseIdx = 0;
        const playNextPhrase = () => {
          if (state.soundIndex < 0 || SOUNDSCAPES[state.soundIndex].id !== 'ney' || !state.audioCtx) return;
          const phrase = HICAZ_PHRASES[phraseIdx % HICAZ_PHRASES.length];
          phraseIdx += 1;

          let cursor = ctx.currentTime + 0.15;
          phrase.forEach((note, nIdx) => {
            const dur = note.d;
            const glide = nIdx === 0 ? 0.05 : 0.32;
            neyMain.frequency.setTargetAtTime(note.f, cursor, glide * 0.45);
            neyHarm.frequency.setTargetAtTime(note.f * 2, cursor, glide * 0.45);
            reedBand.frequency.setTargetAtTime(note.f * 2.0, cursor, glide * 0.5);

            // Nefesli yükseliş ve yumuşak sönüş zarfı
            if (nIdx === 0) {
              neyBus.gain.setValueAtTime(0.0001, cursor);
              neyBus.gain.linearRampToValueAtTime(0.42, cursor + Math.min(1.2, dur * 0.42));
            } else {
              neyBus.gain.linearRampToValueAtTime(0.38 + (nIdx % 2) * 0.06, cursor + dur * 0.35);
            }
            if (nIdx === phrase.length - 1) {
              neyBus.gain.linearRampToValueAtTime(0.0001, cursor + dur);
            }
            cursor += dur;
          });

          const totalMs = Math.round((cursor - ctx.currentTime + 2.4) * 1000);
          const tid = setTimeout(playNextPhrase, totalMs);
          state.audioTimers.push(tid);
        };

        playNextPhrase();
      } else if (preset.id === 'rain') {
        // Warm cozy library rainfall (dual filtered pink noise, zero harsh tone)
        const rainSoft = createLoopingPinkNoise(ctx, 4);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1150, now);

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(180, now);

        const rainGain = ctx.createGain();
        rainGain.gain.setValueAtTime(1.4, now);

        rainSoft.connect(lp); lp.connect(hp); hp.connect(rainGain); rainGain.connect(masterGain);
        rainSoft.start();
        nodes.push(rainSoft, lp, hp, rainGain);
      } else if (preset.id === 'wind') {
        // Sweeping Anatolian steppe breeze
        const windSrc = createLoopingPinkNoise(ctx, 4);
        const windFilter = ctx.createBiquadFilter();
        windFilter.type = 'lowpass';
        windFilter.frequency.setValueAtTime(340, now);
        windFilter.Q.setValueAtTime(2.5, now);

        const sweepLfo = ctx.createOscillator();
        sweepLfo.type = 'sine';
        sweepLfo.frequency.setValueAtTime(0.08, now);
        const sweepGain = ctx.createGain();
        sweepGain.gain.setValueAtTime(160, now);
        sweepLfo.connect(sweepGain);
        sweepGain.connect(windFilter.frequency);

        const windGain = ctx.createGain();
        windGain.gain.setValueAtTime(1.3, now);

        windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(masterGain);
        windSrc.start(); sweepLfo.start();
        nodes.push(windSrc, sweepLfo, sweepGain, windFilter, windGain);
      } else if (preset.id === 'waves') {
        // Slow rhythmic Aegean & Black Sea waves
        const surfSrc = createLoopingPinkNoise(ctx, 4);
        const surfFilter = ctx.createBiquadFilter();
        surfFilter.type = 'lowpass';
        surfFilter.frequency.setValueAtTime(480, now);

        const surfGain = ctx.createGain();
        surfGain.gain.setValueAtTime(0.9, now);

        const waveLfo = ctx.createOscillator();
        waveLfo.type = 'sine';
        waveLfo.frequency.setValueAtTime(0.11, now);
        const waveDepth = ctx.createGain();
        waveDepth.gain.setValueAtTime(0.55, now);
        waveLfo.connect(waveDepth);
        waveDepth.connect(surfGain.gain);

        surfSrc.connect(surfFilter); surfFilter.connect(surfGain); surfGain.connect(masterGain);
        surfSrc.start(); waveLfo.start();
        nodes.push(surfSrc, waveLfo, waveDepth, surfFilter, surfGain);
      }

      state.audioNodes = nodes;
      updateAmbientButton();
    } catch (err) {
      console.warn('Audio Context başlatılamadı:', err);
      state.soundIndex = -1;
      updateAmbientButton();
    }
  }

  function stopAmbientSound(resetIndex = true) {
    if (state.audioTimers && state.audioTimers.length) {
      state.audioTimers.forEach(t => { clearTimeout(t); clearInterval(t); });
      state.audioTimers = [];
    }
    if (state.audioElement) {
      const el = state.audioElement;
      state.audioElement = null;
      try {
        el.pause();
        el.currentTime = 0;
        el.src = '';
      } catch (e) {}
    }
    const oldNodes = state.audioNodes || [];
    const oldGain = state.audioMasterGain;
    state.audioNodes = [];
    state.audioMasterGain = null;

    if (oldGain && state.audioCtx) {
      try {
        const now = state.audioCtx.currentTime;
        oldGain.gain.cancelScheduledValues(now);
        oldGain.gain.setValueAtTime(oldGain.gain.value, now);
        oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.22);
      } catch (e) {}
      setTimeout(() => {
        oldNodes.forEach(n => {
          try { if (n.stop) n.stop(); if (n.disconnect) n.disconnect(); } catch (e) {}
        });
      }, 240);
    } else {
      oldNodes.forEach(n => {
        try { if (n.stop) n.stop(); if (n.disconnect) n.disconnect(); } catch (e) {}
      });
    }

    if (resetIndex) state.soundIndex = -1;
    updateAmbientButton();
  }

  function updateAmbientButton() {
    if (els.btnAmbient) {
      if (state.soundIndex >= 0) {
        const preset = SOUNDSCAPES[state.soundIndex];
        els.btnAmbient.classList.add('active');
        els.btnAmbient.title = `Çalıyor: ${preset.label} (Tıkla: Ses Kontrolü)`;
        els.btnAmbient.innerHTML = '🔊 <span class="ambient-eq-bars"><span></span><span></span><span></span></span>';
      } else {
        els.btnAmbient.classList.remove('active');
        els.btnAmbient.title = 'Tefekkür & Kütüphane Sesleri';
        els.btnAmbient.innerHTML = '🎧';
      }
    }
    const activeId = state.soundIndex >= 0 ? SOUNDSCAPES[state.soundIndex].id : null;
    document.querySelectorAll('.ambient-preset-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-sound-id') === activeId);
    });
  }

  // Export Markdown Book
  function exportMarkdownBook() {
    const visited = Object.values(state.data.provinces)
      .filter(p => p.visited)
      .sort((a, b) => a.region_code.localeCompare(b.region_code) || a.name.localeCompare(b.name, 'tr'));

    const s = state.data.stats;
    let md = `# 🕌 ANADOLU SEYAHATNAMESİ: DİJİTAL SEYYAH KÜLLİYATI\n\n`;
    md += `> *"Biz yolların bitmediği, keşfin son bulmadığı bir alemde Hakikati ve Güzelliği arayan yolcularız."*\n\n---\n\n`;
    md += `## 📊 Seyahatname Özeti\n`;
    md += `* **Toplam Ziyaret Edilen İl:** ${s.visited_cities} / ${s.total_cities}\n`;
    md += `* **Keşif Oranı:** %${s.progress_pct}\n`;
    md += `* **Kat Edilen Tahmini Mesafe:** ${s.estimated_km.toLocaleString('tr-TR')} km\n`;
    md += `* **Kapsanan Bölgeler:** ${s.visited_regions || 6} / ${s.total_regions || 7}\n\n---\n\n`;

    visited.forEach((p, idx) => {
      md += `## ${idx + 1}. 📍 ${p.name} (${String(p.plate).padStart(2, '0')}) - ${p.region}\n\n`;
      md += `> *"${p.custom_quote || p.quote}"*\n\n`;
      if (p.history) md += `### 🌍 Tarihsel Arka Plan\n${p.history}\n\n`;
      if (p.reflection) md += `### 🕊️ Tefekkür Notu\n${p.reflection}\n\n`;
      md += `### 🏛️ Öne Çıkan Miras\n`;
      (p.landmarks || []).forEach(lm => { md += `- [x] ${lm}\n`; });
      md += `\n### 🍽️ Yöresel Tatlar\n${(p.specialties || []).join(', ')}\n\n`;
      md += `### 📖 Kütüphane Ofisi\n${p.custom_library || p.library}\n\n---\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ANADOLU_SEYAHATNAMESI.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  // Modal Helpers
  function openMapModal() {
    if (els.mapModal) {
      els.mapModal.classList.add('active');
      const mapIframe = document.getElementById('map-iframe') || els.mapModal.querySelector('iframe');
      if (mapIframe && mapIframe.contentWindow) {
        setTimeout(() => {
          try { mapIframe.contentWindow.dispatchEvent(new Event('resize')); } catch (e) {}
        }, 120);
      }
    }
  }

  function openQuoteModal() {
    renderRandomQuoteInModal();
    if (els.quoteModal) els.quoteModal.classList.add('active');
  }

  function renderRandomQuoteInModal() {
    const quotes = state.data.quotes || [];
    if (!quotes.length) return;
    let pick = quotes[Math.floor(Math.random() * quotes.length)];
    if (quotes.length > 1 && state.currentQuote && pick.quote === state.currentQuote.quote) {
      pick = quotes[(quotes.indexOf(pick) + 1) % quotes.length];
    }
    state.currentQuote = pick;
    if (els.quoteModalText) els.quoteModalText.textContent = `"${pick.quote}"`;
    if (els.quoteModalAuthor) els.quoteModalAuthor.textContent = `— ${pick.author}`;
    if (els.btnCopyQuote) els.btnCopyQuote.textContent = '📋 Kopyala';
  }

  function copyCurrentQuote() {
    if (!state.currentQuote) return;
    const text = `"${state.currentQuote.quote}" — ${state.currentQuote.author}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (els.btnCopyQuote) els.btnCopyQuote.textContent = '✓ Kopyalandı';
      }).catch(() => {});
    }
  }

  function stopLightboxSlideshow() {
    if (state.lightboxSlideshowTimer) {
      clearInterval(state.lightboxSlideshowTimer);
      state.lightboxSlideshowTimer = null;
    }
    const btn = document.getElementById('lightbox-slideshow-toggle-btn');
    if (btn) {
      btn.textContent = '▶️ Otomatik Geçiş';
      btn.classList.remove('active');
    }
  }

  function toggleLightboxSlideshow(forceState) {
    if (state.lightboxImages.length <= 1) return;
    const willPlay = typeof forceState === 'boolean' ? forceState : !state.lightboxSlideshowTimer;
    stopLightboxSlideshow();
    if (willPlay) {
      state.lightboxSlideshowTimer = setInterval(() => {
        if (!els.lightboxModal || !els.lightboxModal.classList.contains('active')) {
          stopLightboxSlideshow();
          return;
        }
        navigateLightbox(1);
      }, 3500);
      const btn = document.getElementById('lightbox-slideshow-toggle-btn');
      if (btn) {
        btn.textContent = '⏸️ Durdur';
        btn.classList.add('active');
      }
      showToast('▶️ Otomatik slayt geçişi başlatıldı (3.5 sn)');
    }
  }

  function ensureLightboxSlideshowButton() {
    if (!els.lightboxModal) return;
    const contentEl = els.lightboxModal.querySelector('.lightbox-content') || els.lightboxModal;
    let btn = document.getElementById('lightbox-slideshow-toggle-btn');
    if (!btn && contentEl) {
      btn = document.createElement('button');
      btn.id = 'lightbox-slideshow-toggle-btn';
      btn.type = 'button';
      btn.className = 'btn btn-outline';
      btn.style.cssText = 'margin-top: 8px; padding: 6px 14px; font-size: 0.78rem; align-self: center;';
      btn.textContent = '▶️ Otomatik Geçiş';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleLightboxSlideshow();
      });
      contentEl.appendChild(btn);
    }
  }

  function openLightbox(items, index = 0) {
    if (!items || !items.length || !els.lightboxModal) return;
    stopLightboxSlideshow();
    state.lightboxImages = items;
    state.lightboxIndex = Math.max(0, Math.min(index, items.length - 1));
    ensureLightboxSlideshowButton();
    renderLightboxImage();
    els.lightboxModal.classList.add('active');
  }

  function renderLightboxImage() {
    const items = state.lightboxImages;
    if (!items.length) return;
    const current = items[state.lightboxIndex];
    if (els.lightboxImg) {
      els.lightboxImg.src = current.src;
      els.lightboxImg.alt = current.caption || 'Menzil Fotoğrafı';
    }
    if (els.lightboxCaption) {
      const counter = items.length > 1 ? ` (${state.lightboxIndex + 1}/${items.length})` : '';
      els.lightboxCaption.textContent = `${current.caption || ''}${counter}`;
    }
    const hideNav = items.length <= 1;
    if (els.lightboxPrevBtn) els.lightboxPrevBtn.classList.toggle('hidden', hideNav);
    if (els.lightboxNextBtn) els.lightboxNextBtn.classList.toggle('hidden', hideNav);
    const slideBtn = document.getElementById('lightbox-slideshow-toggle-btn');
    if (slideBtn) {
      slideBtn.style.display = hideNav ? 'none' : 'inline-flex';
      slideBtn.textContent = state.lightboxSlideshowTimer ? '⏸️ Durdur' : '▶️ Otomatik Geçiş';
    }
  }

  function navigateLightbox(delta) {
    const len = state.lightboxImages.length;
    if (len <= 1) return;
    state.lightboxIndex = (state.lightboxIndex + delta + len) % len;
    renderLightboxImage();
  }

  function closeModals() {
    stopLightboxSlideshow();
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
    toggleAmbientPopover(false);
  }

  // Event Listeners
  function setupEventListeners() {
    if (els.logoSection) els.logoSection.addEventListener('click', () => renderDashboard());
    if (els.btnDashboard) els.btnDashboard.addEventListener('click', () => renderDashboard());
    if (els.btnMap) els.btnMap.addEventListener('click', openMapModal);
    if (els.btnRoute) els.btnRoute.addEventListener('click', () => renderRoutePlanner());
    if (els.btnGallery) els.btnGallery.addEventListener('click', () => renderGalleryView());
    if (els.btnRandom) els.btnRandom.addEventListener('click', selectRandomCity);
    if (els.btnAmbient) els.btnAmbient.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleAmbientPopover();
    });

    // Ambient Sound Popover Controls
    document.querySelectorAll('.ambient-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.getAttribute('data-sound-id');
        if (sid) selectAmbientById(sid);
      });
    });

    const btnAmbientStop = document.getElementById('btn-ambient-stop');
    if (btnAmbientStop) {
      btnAmbientStop.addEventListener('click', () => {
        stopAmbientSound(true);
        showToast('🔇 Tefekkür sesi kapatıldı');
      });
    }

    const ambientVolSlider = document.getElementById('ambient-volume-slider');
    if (ambientVolSlider) {
      ambientVolSlider.addEventListener('input', (e) => {
        setAmbientVolume(parseInt(e.target.value, 10) / 100);
      });
    }

    const btnOpenSoundStudio = document.getElementById('btn-open-sound-studio');
    if (btnOpenSoundStudio) {
      btnOpenSoundStudio.addEventListener('click', () => {
        toggleAmbientPopover(false);
        stopAmbientSound(true);
        openView('sound');
      });
    }

    document.addEventListener('click', (e) => {
      const wrap = document.getElementById('ambient-menu-wrap');
      if (wrap && !wrap.contains(e.target)) {
        toggleAmbientPopover(false);
      }
    });
    if (els.btnQuote) els.btnQuote.addEventListener('click', openQuoteModal);
    if (els.btnTheme) els.btnTheme.addEventListener('click', toggleTheme);
    if (els.btnExport) els.btnExport.addEventListener('click', () => {
      exportMarkdownBook();
      showToast('📚 ANADOLU_SEYAHATNAMESI.md indirildi!');
    });

    // Module Navigation Strip
    document.querySelectorAll('.module-nav-btn[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        if (view) openView(view);
      });
    });

    const btnCmdPalette = document.getElementById('btn-cmd-palette');
    if (btnCmdPalette) {
      btnCmdPalette.addEventListener('click', () => {
        if (window.SEYYAH_MODULES && window.SEYYAH_MODULES.commandPalette) {
          window.SEYYAH_MODULES.commandPalette.open();
        }
      });
    }

    if (els.sortSelect) {
      els.sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderCitiesList();
      });
    }

    window.addEventListener('hashchange', () => {
      if (!routeFromHash()) {
        renderDashboard(false);
      }
    });

    if (els.btnNextQuote) els.btnNextQuote.addEventListener('click', renderRandomQuoteInModal);
    if (els.btnCopyQuote) els.btnCopyQuote.addEventListener('click', copyCurrentQuote);
    if (els.lightboxPrevBtn) els.lightboxPrevBtn.addEventListener('click', () => navigateLightbox(-1));
    if (els.lightboxNextBtn) els.lightboxNextBtn.addEventListener('click', () => navigateLightbox(1));

    if (els.btnMobileSidebar) els.btnMobileSidebar.addEventListener('click', openMobileSidebar);
    if (els.btnCloseSidebar) els.btnCloseSidebar.addEventListener('click', closeMobileSidebar);
    if (els.sidebarBackdrop) els.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    els.modalCloseBtns.forEach(btn => {
      if (btn.id !== 'btn-close-sidebar') {
        btn.addEventListener('click', closeModals);
      }
    });

    // Click outside modal content closes modal
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModals();
      });
    });

    // Search
    if (els.searchInput) {
      els.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderCitiesList();
      });
    }

    // Region Selector
    if (els.regionSelect) {
      els.regionSelect.addEventListener('change', (e) => {
        state.selectedRegion = e.target.value;
        renderCitiesList();
      });
    }

    // Filter Pills
    els.filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        els.filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.filter = pill.getAttribute('data-filter');
        renderCitiesList();
      });
    });

    // Secret Triple-Click on Logo opens Admin Panel (works on mobile & desktop, invisible to visitors)
    if (els.logoSection) {
      let logoClicks = 0;
      let logoClickTimer = null;
      els.logoSection.addEventListener('click', () => {
        logoClicks += 1;
        clearTimeout(logoClickTimer);
        if (logoClicks >= 3) {
          logoClicks = 0;
          openView('admin');
          return;
        }
        logoClickTimer = setTimeout(() => { logoClicks = 0; }, 650);
      });
    }

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        openView('admin');
        return;
      }
      if (e.key === 'Escape') {
        closeModals();
        closeMobileSidebar();
      } else if (els.lightboxModal && els.lightboxModal.classList.contains('active')) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          navigateLightbox(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          navigateLightbox(1);
        }
      } else if (e.key === '/' && document.activeElement !== els.searchInput && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        if (window.innerWidth <= 960) openMobileSidebar();
        if (els.searchInput) els.searchInput.focus();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
