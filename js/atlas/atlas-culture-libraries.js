/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi
   Extension Module: Yöresel Mutfak Atlası & 81 İl Halk Kütüphanesi Ofisleri
   ========================================================================== */
(function () {
  'use strict';

  var REGIONS = [
    { code: 'all', label: 'Tüm Bölgeler (81)' },
    { code: '01_Marmara', label: 'Marmara' },
    { code: '02_Ege', label: 'Ege' },
    { code: '03_Akdeniz', label: 'Akdeniz' },
    { code: '04_IcAnadolu', label: 'İç Anadolu' },
    { code: '05_Karadeniz', label: 'Karadeniz' },
    { code: '06_DoguAnadolu', label: 'Doğu Anadolu' },
    { code: '07_GuneydoguAnadolu', label: 'Güneydoğu Anadolu' }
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
      .replace(/ı/g, 'i')
      .replace(/Ğ/g, 'g')
      .replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u')
      .replace(/ü/g, 'u')
      .replace(/Ş/g, 's')
      .replace(/ş/g, 's')
      .replace(/Ö/g, 'o')
      .replace(/ö/g, 'o')
      .replace(/Ç/g, 'c')
      .replace(/ç/g, 'c')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function formatPlate(plate) {
    var num = Number(plate);
    if (!Number.isFinite(num) || num <= 0) return '--';
    return num < 10 ? '0' + num : String(num);
  }

  function formatCoords(lat, lng) {
    var nLat = Number(lat);
    var nLng = Number(lng);
    if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return '—';
    return nLat.toFixed(4) + ', ' + nLng.toFixed(4);
  }

  function getProvinces(app) {
    if (app && app.state && Array.isArray(app.state.list) && app.state.list.length) {
      return app.state.list;
    }
    var raw = (window.TRAVEL_DATA && window.TRAVEL_DATA.provinces) || {};
    return Object.keys(raw)
      .map(function (key) {
        var copy = Object.assign({}, raw[key]);
        copy.key = key;
        return copy;
      })
      .sort(function (a, b) {
        return (a.plate || 0) - (b.plate || 0);
      });
  }

  function getLibraryName(p) {
    return p.custom_library || p.library || 'İl Halk Kütüphanesi';
  }

  function filterProvinces(list, localState) {
    var q = normTr(localState.query);
    return list.filter(function (p) {
      if (localState.region !== 'all' && p.region_code !== localState.region) {
        return false;
      }
      if (!q) return true;

      var parts = [
        p.name,
        formatPlate(p.plate),
        String(p.plate || ''),
        p.region
      ];

      if (localState.tab === 'cuisine') {
        parts.push((p.specialties || []).join(' '));
      } else {
        parts.push(getLibraryName(p));
        parts.push(formatCoords(p.lat, p.lng));
      }

      return normTr(parts.join(' ')).indexOf(q) !== -1;
    });
  }

  function renderCuisineCards(items) {
    if (!items.length) {
      return '<p class="ax-empty">Arama veya bölge filtresine uygun mutfak kaydı bulunamadı.</p>';
    }

    return (
      '<div class="ax-culture-grid">' +
      items
        .map(function (p) {
          var plate = formatPlate(p.plate);
          var specs = Array.isArray(p.specialties) ? p.specialties : [];
          var statusLabel = p.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor';
          var chipsHtml = specs.length
            ? specs
                .map(function (s) {
                  return '<span class="ax-chip chip">' + esc(s) + '</span>';
                })
                .join('')
            : '<span class="ax-chip chip">Yöresel mutfak kaydı bekleniyor</span>';

          return (
            '<article class="ax-culture-card" role="button" tabindex="0" data-culture-key="' +
            esc(p.key) +
            '" aria-label="' +
            esc(plate + ' ' + p.name + ' mutfak dosyası') +
            '">' +
              '<div class="ax-card-head">' +
                '<div class="ax-card-id">' +
                  '<span class="ax-plate">' + esc(plate) + '</span>' +
                  '<h3 class="ax-province-name">' + esc(p.name) + '</h3>' +
                '</div>' +
                '<div class="ax-card-meta">' +
                  '<span class="ax-region-badge">' + esc(p.region) + '</span>' +
                  '<span class="ax-status-dot' + (p.visited ? ' visited' : '') + '" title="' + esc(statusLabel) + '" aria-label="' + esc(statusLabel) + '"></span>' +
                '</div>' +
              '</div>' +
              '<div class="ax-chips chip-list">' + chipsHtml + '</div>' +
            '</article>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderLibraryTab(allItems, filteredItems) {
    var totalCount = allItems.length || 81;
    var visitedCount = allItems.filter(function (p) {
      return Boolean(p.visited);
    }).length;
    var totalHours = visitedCount * 20;

    var summaryHtml =
      '<div class="ax-summary-bar" aria-label="Kütüphane Çalışma Özeti">' +
        '<div class="ax-summary-stat">' +
          '<span class="ax-summary-eyebrow">5 Gün Kuralı Çalışma Ağı</span>' +
          '<strong>' + esc(totalHours.toLocaleString('tr-TR')) + ' saat / ' + esc(totalCount) + ' il</strong>' +
        '</div>' +
        '<div class="ax-summary-meta">' +
          '<span>Ziyaret Edilen Ofis: <strong>' + esc(visitedCount) + '</strong> (' + esc(visitedCount) + ' × 20 saat)</span>' +
          '<span>Listelenen: <strong>' + esc(filteredItems.length) + '</strong> il</span>' +
        '</div>' +
      '</div>';

    if (!filteredItems.length) {
      return summaryHtml + '<p class="ax-empty">Arama veya bölge filtresine uygun kütüphane ofisi bulunamadı.</p>';
    }

    var cardsHtml =
      '<div class="ax-culture-grid">' +
      filteredItems
        .map(function (p) {
          var plate = formatPlate(p.plate);
          var libName = getLibraryName(p);
          var coords = formatCoords(p.lat, p.lng);
          var statusLabel = p.visited ? 'Ziyaret Edildi' : 'Keşif Bekliyor';

          return (
            '<article class="ax-culture-card ax-library-card" role="button" tabindex="0" data-culture-key="' +
            esc(p.key) +
            '" aria-label="' +
            esc(plate + ' ' + p.name + ' kütüphane dosyası') +
            '">' +
              '<div class="ax-card-head">' +
                '<div class="ax-card-id">' +
                  '<span class="ax-plate">' + esc(plate) + '</span>' +
                  '<h3 class="ax-province-name">' + esc(p.name) + '</h3>' +
                '</div>' +
                '<div class="ax-card-meta">' +
                  '<span class="ax-region-badge">' + esc(p.region) + '</span>' +
                  '<span class="ax-status-dot' + (p.visited ? ' visited' : '') + '" title="' + esc(statusLabel) + '" aria-label="' + esc(statusLabel) + '"></span>' +
                '</div>' +
              '</div>' +
              '<p class="ax-lib-name">' + esc(libName) + '</p>' +
              '<div class="ax-card-foot">' +
                '<span class="ax-coords">' + esc(coords) + '</span>' +
                '<span class="ax-card-cta">İl Dosyası →</span>' +
              '</div>' +
            '</article>'
          );
        })
        .join('') +
      '</div>';

    return summaryHtml + cardsHtml;
  }

  function init(app) {
    var mount =
      document.querySelector('#culture #culture-mount') ||
      document.getElementById('culture-mount');
    if (!mount) return;

    var provinces = getProvinces(app);
    var localState = {
      tab: 'cuisine',
      query: '',
      region: 'all'
    };

    var regionOptionsHtml = REGIONS.map(function (r) {
      return '<option value="' + esc(r.code) + '">' + esc(r.label) + '</option>';
    }).join('');

    mount.innerHTML =
      '<div class="ax-culture-shell">' +
        '<div class="ax-culture-toolbar filter-bar">' +
          '<div class="ax-tabs" role="tablist" aria-label="Kültür ve Kütüphane Sekmeleri">' +
            '<button type="button" class="ax-tab btn active" role="tab" aria-selected="true" data-ax-tab="cuisine">' +
              '<span>Yöresel Mutfak Atlası</span>' +
              '<small>81 İl Mutfağı</small>' +
            '</button>' +
            '<button type="button" class="ax-tab btn" role="tab" aria-selected="false" data-ax-tab="libraries">' +
              '<span>81 İl Halk Kütüphanesi Ofisleri</span>' +
              '<small>5 Gün Kuralı Çalışma Ağı</small>' +
            '</button>' +
          '</div>' +
          '<div class="ax-culture-filters filter-left">' +
            '<input type="search" class="ax-search search-input" id="ax-culture-search" placeholder="İl, plaka, lezzet veya kütüphane ara…" aria-label="Mutfak ve kütüphane ara">' +
            '<select class="ax-select select-input" id="ax-culture-region" aria-label="Bölgeye göre süz">' +
              regionOptionsHtml +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="ax-culture-panel" id="ax-culture-panel" role="tabpanel"></div>' +
      '</div>';

    var panel = mount.querySelector('#ax-culture-panel');
    var searchInput = mount.querySelector('#ax-culture-search');
    var regionSelect = mount.querySelector('#ax-culture-region');
    var tabButtons = mount.querySelectorAll('[data-ax-tab]');

    function openCity(key) {
      if (!key) return;
      if (app && typeof app.openDossier === 'function') {
        app.openDossier(key);
      } else if (window.ANADOLU_ATLAS && typeof window.ANADOLU_ATLAS.openDossier === 'function') {
        window.ANADOLU_ATLAS.openDossier(key);
      }
    }

    function renderPanel() {
      var filtered = filterProvinces(provinces, localState);
      if (localState.tab === 'cuisine') {
        panel.innerHTML = renderCuisineCards(filtered);
      } else {
        panel.innerHTML = renderLibraryTab(provinces, filtered);
      }
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextTab = btn.getAttribute('data-ax-tab');
        if (!nextTab || nextTab === localState.tab) return;
        localState.tab = nextTab;
        tabButtons.forEach(function (b) {
          var isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        renderPanel();
      });
    });

    searchInput.addEventListener('input', function (e) {
      localState.query = e.target.value;
      renderPanel();
    });

    regionSelect.addEventListener('change', function (e) {
      localState.region = e.target.value;
      renderPanel();
    });

    panel.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('[data-culture-key]') : null;
      if (card) openCity(card.getAttribute('data-culture-key'));
    });

    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest ? e.target.closest('[data-culture-key]') : null;
      if (card) {
        e.preventDefault();
        openCity(card.getAttribute('data-culture-key'));
      }
    });

    renderPanel();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.cultureLibraries = { init: init };
})();
