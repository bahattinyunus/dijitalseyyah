/* ==========================================================================
   Dijital Seyyah — Archival Spotlight Search & Instant Distance Calculator
   Zero-dependency vanilla JS extension registered on window.ANADOLU_ATLAS_EXT.spotlight
   ========================================================================== */
(function () {
  'use strict';

  let atlasApp = null;
  let backdropEl = null;
  let inputEl = null;
  let listEl = null;
  let currentItems = [];
  let activeIndex = 0;
  let globalBound = false;

  const SHORTCUTS = [
    {
      id: 'atlas',
      label: 'Atlas',
      sub: '81 il haritası ve temel keşif göstergeleri',
      badge: 'Bölüm',
      keywords: 'atlas harita svg leaflet turkiye',
      selectors: ['#atlas'],
      navTerms: ['atlas']
    },
    {
      id: 'regions',
      label: '7 Bölge',
      sub: 'Marmara, Ege, Akdeniz, İç Anadolu, Karadeniz, Doğu ve Güneydoğu',
      badge: 'Bölüm',
      keywords: '7 bolge marmara ege akdeniz ic anadolu karadeniz dogu guneydogu',
      selectors: ['#regions'],
      navTerms: ['7 bolge', 'bolge']
    },
    {
      id: 'provinces',
      label: '81 İl',
      sub: 'İl kartları, kayıt defteri ve bölge süzgeci',
      badge: 'Bölüm',
      keywords: '81 il sehir menzil katalog kayit defteri',
      selectors: ['#provinces'],
      navTerms: ['81 il']
    },
    {
      id: 'chronology',
      label: 'Kronoloji',
      sub: 'Anadolu medeniyetleri ve sefer zaman çizelgesi',
      badge: 'Bölüm',
      keywords: 'kronoloji tarihce zaman cizelgesi medeniyet',
      selectors: ['#chronology', '#ax-chronology', '#kronoloji', '#timeline', '#ax-timeline'],
      navTerms: ['kronoloji']
    },
    {
      id: 'monuments',
      label: '86 Anıt',
      sub: 'UNESCO, mimari, kervansaray ve tabiat mirasları',
      badge: 'Bölüm',
      keywords: '86 anit miras unesco mimari kervansaray doga termal',
      selectors: ['#monuments'],
      navTerms: ['86 anit', 'anit']
    },
    {
      id: 'culture',
      label: 'Kültür & Kütüphane',
      sub: 'İl halk kütüphaneleri, irfan ve edebi alıntılar',
      badge: 'Bölüm',
      keywords: 'kultur kutuphane irfan edebiyat kitap',
      selectors: ['#culture', '#ax-culture', '#library', '#ax-library', '#kultur', '#kutuphane'],
      navTerms: ['kultur', 'kutuphane']
    },
    {
      id: 'compare',
      label: 'Karşılaştır',
      sub: 'İki ili mesafe, miras ve sefer verileriyle kıyasla',
      badge: 'Bölüm',
      keywords: 'karsilastir kiyasla iki il',
      selectors: ['#compare', '#ax-compare', '#karsilastir'],
      navTerms: ['karsilastir']
    },
    {
      id: 'stats',
      label: 'İstatistik',
      sub: 'Bölgesel tamamlanma oranları ve arşiv analizi',
      badge: 'Bölüm',
      keywords: 'istatistik analiz grafik oran',
      selectors: ['#stats', '#ax-stats', '#istatistik'],
      navTerms: ['istatistik']
    },
    {
      id: 'route',
      label: 'Rota & Veri',
      sub: '2-Opt rota planlayıcı, GPX 1.1 ve GeoJSON ihracı',
      badge: 'Bölüm',
      keywords: 'rota veri gpx geojson planlayici 2-opt',
      selectors: ['#route', '#ax-route', '#route-planner'],
      navTerms: ['rota']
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

  function normTr(str) {
    if (str == null) return '';
    return String(str)
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .toLowerCase()
      .replace(/\u0307/g, '')
      .replace(/[çc]/g, 'c')
      .replace(/[ğg]/g, 'g')
      .replace(/[ıiî]/g, 'i')
      .replace(/[öo]/g, 'o')
      .replace(/[şs]/g, 's')
      .replace(/[üuû]/g, 'u')
      .replace(/[âa]/g, 'a')
      .trim();
  }

  function padPlate(plate) {
    return String(plate == null ? '' : plate).padStart(2, '0');
  }

  function haversineAirKm(a, b) {
    const R = 6371.0;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const s =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
  }

  function getProvinces() {
    const st = atlasApp && atlasApp.state;
    if (!st) return [];
    if (Array.isArray(st.list) && st.list.length) return st.list;
    if (st.provinces && typeof st.provinces === 'object') {
      return Object.entries(st.provinces)
        .map(([key, p]) => Object.assign({ key }, p))
        .sort((a, b) => (a.plate || 0) - (b.plate || 0));
    }
    return [];
  }

  function getMonuments() {
    const st = atlasApp && atlasApp.state;
    return st && Array.isArray(st.monuments) ? st.monuments : [];
  }

  function resolveProvinceToken(token, provinces) {
    const nq = normTr(token);
    if (!nq) return null;

    if (/^\d{1,2}$/.test(nq)) {
      const num = Number(nq);
      const byPlate = provinces.find((p) => Number(p.plate) === num);
      if (byPlate) return byPlate;
    }

    const exact = provinces.find(
      (p) => normTr(p.name) === nq || normTr(p.slug) === nq
    );
    if (exact) return exact;

    if (nq.length >= 2) {
      const prefixMatches = provinces
        .filter((p) => normTr(p.name).startsWith(nq) || normTr(p.slug).startsWith(nq))
        .sort((a, b) => (a.name || '').length - (b.name || '').length);
      if (prefixMatches.length) return prefixMatches[0];
    }

    if (nq.length >= 3) {
      const subMatches = provinces
        .filter((p) => normTr(p.name).includes(nq))
        .sort((a, b) => (a.name || '').length - (b.name || '').length);
      if (subMatches.length) return subMatches[0];
    }

    return null;
  }

  function computeDistanceMatch(rawQuery, provinces) {
    if (!/[-–>]/.test(rawQuery)) return null;
    const parts = rawQuery
      .split(/[-–>]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length < 2) return null;

    const provA = resolveProvinceToken(parts[0], provinces);
    const provB = resolveProvinceToken(parts[1], provinces);
    if (!provA || !provB) return null;
    if (typeof provA.lat !== 'number' || typeof provA.lng !== 'number') return null;
    if (typeof provB.lat !== 'number' || typeof provB.lng !== 'number') return null;

    const air = haversineAirKm(provA, provB);
    const road = Math.round(air * 1.35);
    const hours = Math.round((road / 80) * 10) / 10;

    return { provA, provB, air, road, hours };
  }

  function navigateToShortcut(sc) {
    close();

    for (let i = 0; i < sc.selectors.length; i++) {
      const el = document.querySelector(sc.selectors[i]);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
    const matchedLink = navLinks.find((a) => {
      const txt = normTr(a.textContent);
      return sc.navTerms.some((term) => txt.includes(term));
    });

    if (matchedLink) {
      const href = matchedLink.getAttribute('href') || '';
      if (href.startsWith('#')) {
        const target = document.querySelector(href);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      matchedLink.click();
    }
  }

  function openProvince(prov) {
    close();
    if (atlasApp && typeof atlasApp.openDossier === 'function') {
      atlasApp.openDossier(prov.key);
    }
  }

  function openMonument(m) {
    close();
    if (atlasApp && typeof atlasApp.openLightbox === 'function') {
      const cap = (m.title || '') + (m.category ? ' — ' + m.category : '');
      atlasApp.openLightbox(m.src, cap);
    }
  }

  function matchProvince(p, nq) {
    const plateStr = String(p.plate || '');
    const platePad = padPlate(p.plate);
    const nameNorm = normTr(p.name);
    const regionNorm = normTr(p.region);
    const landmarks = Array.isArray(p.landmarks) ? p.landmarks : [];
    const specialties = Array.isArray(p.specialties) ? p.specialties : [];
    const library = p.library || '';

    let score = 0;
    let reason = (p.region || '') + ' · ' + (p.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor');

    if (platePad === nq || plateStr === nq) {
      score = 120;
    } else if (nameNorm === nq) {
      score = 110;
    } else if (nameNorm.startsWith(nq)) {
      score = 95;
    } else if (nameNorm.includes(nq)) {
      score = 80;
    } else if (regionNorm.includes(nq)) {
      score = 60;
      reason = 'Bölge: ' + (p.region || '');
    } else {
      const lm = landmarks.find((item) => normTr(item).includes(nq));
      if (lm) {
        score = 50;
        reason = 'Tarihî Eser: ' + lm;
      } else {
        const sp = specialties.find((item) => normTr(item).includes(nq));
        if (sp) {
          score = 45;
          reason = 'Yöresel Lezzet: ' + sp;
        } else if (normTr(library).includes(nq)) {
          score = 40;
          reason = 'Kütüphane: ' + library;
        }
      }
    }

    if (!score) return null;
    return { prov: p, score, reason };
  }

  function matchMonument(m, nq) {
    const titleNorm = normTr(m.title);
    const catNorm = normTr(m.category);

    let score = 0;
    if (titleNorm === nq) score = 105;
    else if (titleNorm.startsWith(nq)) score = 95;
    else if (titleNorm.includes(nq)) score = 85;
    else if (catNorm.includes(nq)) score = 60;

    if (!score) return null;
    return { monument: m, score };
  }

  function formatMonumentSub(m) {
    const provMap = (atlasApp && atlasApp.state && atlasApp.state.provinces) || {};
    const names = Array.isArray(m.provinces)
      ? m.provinces.map((pk) => (provMap[pk] && provMap[pk].name) || pk.split('/').pop())
      : [];
    const parts = [];
    if (m.category) parts.push(m.category);
    if (names.length) parts.push(names.join(', '));
    return parts.join(' · ');
  }

  function buildGroups(rawQuery) {
    const provinces = getProvinces();
    const monuments = getMonuments();
    const q = String(rawQuery || '').trim();
    const nq = normTr(q);
    const groups = [];

    if (!nq) {
      groups.push({
        heading: 'Hızlı Bölümler',
        items: SHORTCUTS.map((sc) => ({
          kind: 'shortcut',
          badge: sc.badge,
          title: sc.label,
          sub: sc.sub,
          meta: 'Bölüme Git',
          onSelect: () => navigateToShortcut(sc)
        }))
      });

      const featuredNames = ['İstanbul', 'Ankara', 'İzmir', 'Konya', 'Mardin', 'Trabzon'];
      const featured = featuredNames
        .map((name) => provinces.find((p) => p.name === name))
        .filter(Boolean);
      const sampleProvs = featured.length ? featured : provinces.slice(0, 6);

      if (sampleProvs.length) {
        groups.push({
          heading: '81 İl — Öne Çıkanlar',
          items: sampleProvs.map((p) => ({
            kind: 'province',
            badge: padPlate(p.plate),
            title: p.name,
            sub: (p.region || '') + ' · ' + (p.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor'),
            meta: 'İl Dosyası',
            onSelect: () => openProvince(p)
          }))
        });
      }

      if (monuments.length) {
        groups.push({
          heading: '86 Özgün Anıt — Seçki',
          items: monuments.slice(0, 4).map((m) => ({
            kind: 'monument',
            badge: 'Anıt',
            title: m.title,
            sub: formatMonumentSub(m),
            meta: m.category || 'Fotoğraf',
            onSelect: () => openMonument(m)
          }))
        });
      }

      return groups;
    }

    const dist = computeDistanceMatch(q, provinces);
    if (dist) {
      const { provA, provB, air, road, hours } = dist;
      groups.push({
        heading: 'Anlık Mesafe Hesaplayıcı',
        items: [
          {
            kind: 'distance',
            highlight: true,
            badge: 'Mesafe',
            title: `${provA.name} (${padPlate(provA.plate)}) → ${provB.name} (${padPlate(provB.plate)})`,
            sub: `Kuş uçuşu ${air} km · Karayolu ~${road} km · Tahmini sürüş ~${hours} saat`,
            meta: `${road} km · ~${hours} sa`,
            onSelect: () => openProvince(provB)
          },
          {
            kind: 'province',
            badge: padPlate(provA.plate),
            title: provA.name,
            sub: `Kalkış ili · ${provA.region || ''}`,
            meta: 'İl Dosyası',
            onSelect: () => openProvince(provA)
          },
          {
            kind: 'province',
            badge: padPlate(provB.plate),
            title: provB.name,
            sub: `Varış ili · ${provB.region || ''}`,
            meta: 'İl Dosyası',
            onSelect: () => openProvince(provB)
          }
        ]
      });
    }

    const provMatches = provinces
      .map((p) => matchProvince(p, nq))
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || (a.prov.plate || 0) - (b.prov.plate || 0))
      .slice(0, 12);

    if (provMatches.length) {
      groups.push({
        heading: `81 İl (${provMatches.length})`,
        items: provMatches.map(({ prov, reason }) => ({
          kind: 'province',
          badge: padPlate(prov.plate),
          title: prov.name,
          sub: reason,
          meta: prov.visited ? 'Gezildi' : 'Bekliyor',
          onSelect: () => openProvince(prov)
        }))
      });
    }

    const monMatches = monuments
      .map((m) => matchMonument(m, nq))
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    if (monMatches.length) {
      groups.push({
        heading: `86 Özgün Anıt (${monMatches.length})`,
        items: monMatches.map(({ monument }) => ({
          kind: 'monument',
          badge: 'Anıt',
          title: monument.title,
          sub: formatMonumentSub(monument),
          meta: monument.category || 'Anıt',
          onSelect: () => openMonument(monument)
        }))
      });
    }

    const scMatches = SHORTCUTS.filter(
      (sc) => normTr(sc.label).includes(nq) || normTr(sc.keywords).includes(nq)
    );

    if (scMatches.length) {
      groups.push({
        heading: 'Bölümler & Kısayollar',
        items: scMatches.map((sc) => ({
          kind: 'shortcut',
          badge: sc.badge,
          title: sc.label,
          sub: sc.sub,
          meta: 'Bölüme Git',
          onSelect: () => navigateToShortcut(sc)
        }))
      });
    }

    return groups;
  }

  function syncActiveItem(scrollIntoView) {
    if (!listEl) return;
    const buttons = listEl.querySelectorAll('.ax-spot-item');
    buttons.forEach((btn, idx) => {
      const isAct = idx === activeIndex;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      if (isAct && scrollIntoView) {
        btn.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function renderResults() {
    if (!listEl || !inputEl) return;
    const query = inputEl.value || '';
    const groups = buildGroups(query);

    currentItems = [];
    if (!groups.length) {
      activeIndex = 0;
      listEl.innerHTML =
        `<div class="ax-spot-empty">` +
        `<strong>Sonuç bulunamadı</strong>` +
        `<span>"${esc(query.trim())}" için eşleşen il, anıt veya bölüm yok. Örnek: <em>06 - 34</em>, <em>Mardin</em> veya <em>Kervansaray</em>.</span>` +
        `</div>`;
      return;
    }

    let html = '';
    groups.forEach((grp) => {
      html += `<div class="ax-spot-group eyebrow">${esc(grp.heading)}</div>`;
      grp.items.forEach((item) => {
        const idx = currentItems.length;
        currentItems.push(item);
        const cls = [
          'ax-spot-item',
          item.highlight ? 'ax-spot-calc' : '',
          idx === activeIndex ? 'active' : ''
        ]
          .filter(Boolean)
          .join(' ');

        html +=
          `<button type="button" class="${cls}" data-spot-idx="${idx}" role="option" aria-selected="${idx === activeIndex ? 'true' : 'false'}">` +
          `<div>` +
          `<strong>${esc(item.title)}</strong>` +
          `<small>${esc(item.sub)}</small>` +
          `</div>` +
          `<span class="ax-spot-badge">${esc(item.badge)}</span>` +
          `</button>`;
      });
    });

    if (activeIndex >= currentItems.length) activeIndex = 0;
    listEl.innerHTML = html;
    syncActiveItem(false);
  }

  function isOpen() {
    return Boolean(backdropEl && backdropEl.classList.contains('open'));
  }

  function open() {
    if (!backdropEl) return;
    backdropEl.classList.add('open');
    backdropEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    activeIndex = 0;
    renderResults();
    setTimeout(() => {
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      }
    }, 10);
  }

  function close() {
    if (!backdropEl) return;
    backdropEl.classList.remove('open');
    backdropEl.setAttribute('aria-hidden', 'true');
    const dossier = document.getElementById('dossier-backdrop');
    if (!dossier || !dossier.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  function handleModalKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }

    if (!currentItems.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % currentItems.length;
      syncActiveItem(true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + currentItems.length) % currentItems.length;
      syncActiveItem(true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = currentItems[activeIndex];
      if (item && typeof item.onSelect === 'function') {
        item.onSelect();
      }
    }
  }

  function injectHeaderButton() {
    const actions = document.querySelector('.header-actions');
    if (!actions) return;

    let btn = document.getElementById('ax-btn-spotlight');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-hdr-search';
      btn.id = 'ax-btn-spotlight';
      btn.title = 'Hızlı Arama (Ctrl+K)';
      btn.setAttribute('aria-label', 'Hızlı Arama (Ctrl+K)');
      btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><span>Ara</span><kbd>⌘K</kbd>';

      actions.insertBefore(btn, actions.firstChild);
      btn.addEventListener('click', open);
    }
  }

  function buildModal() {
    if (document.getElementById('ax-spot-backdrop')) {
      backdropEl = document.getElementById('ax-spot-backdrop');
      inputEl = document.getElementById('ax-spot-input');
      listEl = document.getElementById('ax-spot-list');
      return;
    }

    backdropEl = document.createElement('div');
    backdropEl.id = 'ax-spot-backdrop';
    backdropEl.className = 'ax-spot-backdrop';
    backdropEl.setAttribute('role', 'dialog');
    backdropEl.setAttribute('aria-modal', 'true');
    backdropEl.setAttribute('aria-hidden', 'true');
    backdropEl.setAttribute('aria-label', 'Hızlı Arama ve Mesafe Hesaplayıcı');

    const modal = document.createElement('div');
    modal.className = 'ax-spot-modal';

    inputEl = document.createElement('input');
    inputEl.type = 'search';
    inputEl.id = 'ax-spot-input';
    inputEl.className = 'ax-spot-input';
    inputEl.placeholder = "81 il, 86 anıt, plaka veya 'Ankara - Mardin' mesafe hesapla…";
    inputEl.autocomplete = 'off';
    inputEl.spellcheck = false;
    inputEl.setAttribute('aria-label', 'Hızlı Arama');

    listEl = document.createElement('div');
    listEl.id = 'ax-spot-list';
    listEl.className = 'ax-spot-list';
    listEl.setAttribute('role', 'listbox');

    const footer = document.createElement('div');
    footer.className = 'ax-spot-hint';
    footer.innerHTML =
      '<span><kbd>↑</kbd><kbd>↓</kbd> Seç · <kbd>Enter</kbd> Aç · <kbd>Esc</kbd> Kapat</span>' +
      '<span>81 İl · 86 Anıt · Mesafe</span>';

    modal.appendChild(inputEl);
    modal.appendChild(listEl);
    modal.appendChild(footer);
    backdropEl.appendChild(modal);
    document.body.appendChild(backdropEl);

    inputEl.addEventListener('input', () => {
      activeIndex = 0;
      renderResults();
    });

    modal.addEventListener('keydown', handleModalKeydown);

    backdropEl.addEventListener('click', (e) => {
      if (e.target === backdropEl) close();
    });

    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.ax-spot-item');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-spot-idx'));
      const item = currentItems[idx];
      if (item && typeof item.onSelect === 'function') {
        item.onSelect();
      }
    });

    listEl.addEventListener('mousemove', (e) => {
      const btn = e.target.closest('.ax-spot-item');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-spot-idx'));
      if (!Number.isNaN(idx) && idx !== activeIndex) {
        activeIndex = idx;
        syncActiveItem(false);
      }
    });
  }

  function bindGlobalKeys() {
    if (globalBound) return;
    globalBound = true;

    window.addEventListener(
      'keydown',
      (e) => {
        if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
          e.preventDefault();
          if (isOpen()) close();
          else open();
          return;
        }
        if (e.key === 'Escape' && isOpen()) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      },
      true
    );
  }

  function init(app) {
    atlasApp = app || window.ANADOLU_ATLAS || null;
    injectHeaderButton();
    buildModal();
    bindGlobalKeys();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.spotlight = { init, open, close };
})();
