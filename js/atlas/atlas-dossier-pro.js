/* ==========================================================================
   Dijital Seyyah — Dossier Pro Extension
   Deep-link #city/... sync, favorites, printable dossier, personal travel notes,
   and multi-photo lightbox navigation for #dossier-modal & #monuments-grid.
   ========================================================================== */
(function () {
  'use strict';

  var NOTES_KEY = 'dijital_seyyah_notes_v70';
  var FAVS_KEY = 'dijital_seyyah_favs_v70';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function readJson(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getFavs() {
    var list = readJson(FAVS_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function isFav(cityKey) {
    return getFavs().indexOf(cityKey) !== -1;
  }

  function toggleFav(cityKey) {
    var favs = getFavs();
    var idx = favs.indexOf(cityKey);
    if (idx === -1) {
      favs.push(cityKey);
    } else {
      favs.splice(idx, 1);
    }
    writeJson(FAVS_KEY, favs);
    return idx === -1;
  }

  function getNotesMap() {
    var map = readJson(NOTES_KEY, {});
    return map && !Array.isArray(map) ? map : {};
  }

  function getNote(cityKey) {
    var map = getNotesMap();
    return typeof map[cityKey] === 'string' ? map[cityKey] : '';
  }

  function saveNote(cityKey, text) {
    var map = getNotesMap();
    if (text && text.length > 0) {
      map[cityKey] = String(text);
    } else {
      delete map[cityKey];
    }
    return writeJson(NOTES_KEY, map);
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return fallbackCopy(text); }
      );
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function resolveCityKeyFromModal(modalEl, app) {
    if (!modalEl || !app || !app.state) return null;
    var nameEl = modalEl.querySelector('.dossier-hero-text h2');
    var metaEl = modalEl.querySelector('.dossier-hero-text span');
    if (!nameEl) return null;

    var name = nameEl.textContent.trim();
    var metaText = metaEl ? metaEl.textContent.trim() : '';
    var plateMatch = metaText.match(/^(\d+)/);
    var plate = plateMatch ? parseInt(plateMatch[1], 10) : NaN;

    var list = Array.isArray(app.state.list) ? app.state.list : null;
    if (list) {
      for (var i = 0; i < list.length; i += 1) {
        var item = list[i];
        if (!item) continue;
        if (!Number.isNaN(plate) && Number(item.plate) === plate && item.name === name) {
          return item.key;
        }
      }
      for (var j = 0; j < list.length; j += 1) {
        if (list[j] && list[j].name === name) return list[j].key;
      }
    }

    var provinces = app.state.provinces || {};
    var keys = Object.keys(provinces);
    for (var k = 0; k < keys.length; k += 1) {
      var p = provinces[keys[k]];
      if (p && !Number.isNaN(plate) && Number(p.plate) === plate && p.name === name) {
        return keys[k];
      }
    }
    for (var m = 0; m < keys.length; m += 1) {
      if (provinces[keys[m]] && provinces[keys[m]].name === name) return keys[m];
    }
    return null;
  }

  function getDownloadName(src) {
    if (!src) return 'anadolu-atlas.jpg';
    var clean = String(src).split('?')[0].split('#')[0];
    var parts = clean.split('/');
    var last = parts[parts.length - 1];
    return last || 'anadolu-atlas.jpg';
  }

  function init(app) {
    if (!app || app.__dossierProInitialized) return;
    app.__dossierProInitialized = true;

    var currentCityKey = null;
    var pendingOpenKey = null;

    var modalEl = document.getElementById('dossier-modal');
    var backdropEl = document.getElementById('dossier-backdrop');

    function updateHashForCity(key) {
      var nextHash = '#city/' + encodeURIComponent(key);
      if (window.location.hash === nextHash) return;
      try {
        window.history.replaceState(null, '', nextHash);
      } catch (_) {
        // Ignore in restricted history contexts
      }
    }

    function clearCityHash() {
      if (!window.location.hash || window.location.hash.indexOf('#city/') !== 0) return;
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (_) {
        window.location.hash = '';
      }
    }

    function injectToolbar(body, cityKey) {
      if (body.querySelector('.ax-dossier-tools')) return;

      var tools = document.createElement('div');
      tools.className = 'ax-dossier-tools';

      var favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'btn';

      function syncFavLabel(active) {
        favBtn.textContent = active ? '★ Favoride' : '⭐ Favori';
        favBtn.classList.toggle('active', active);
        favBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      syncFavLabel(isFav(cityKey));

      favBtn.addEventListener('click', function () {
        var nowFav = toggleFav(cityKey);
        syncFavLabel(nowFav);
      });

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn';
      var copyDefaultText = '🔗 Bağlantıyı Kopyala';
      copyBtn.textContent = copyDefaultText;
      var copyTimer = null;

      copyBtn.addEventListener('click', function () {
        var baseUrl = window.location.href.split('#')[0];
        var shareUrl = baseUrl + '#city/' + encodeURIComponent(cityKey);
        copyText(shareUrl).then(function (ok) {
          if (!ok) return;
          copyBtn.textContent = '✓ Kopyalandı';
          copyBtn.classList.add('active');
          if (copyTimer) window.clearTimeout(copyTimer);
          copyTimer = window.setTimeout(function () {
            copyBtn.textContent = copyDefaultText;
            copyBtn.classList.remove('active');
          }, 1800);
        });
      });

      var printBtn = document.createElement('button');
      printBtn.type = 'button';
      printBtn.className = 'btn';
      printBtn.textContent = '🖨️ Yazdır / PDF';
      printBtn.addEventListener('click', function () {
        window.print();
      });

      tools.appendChild(favBtn);
      tools.appendChild(copyBtn);
      tools.appendChild(printBtn);

      body.insertBefore(tools, body.firstChild);
    }

    function injectNoteBox(body, cityKey) {
      if (body.querySelector('.ax-note-box')) return;

      var box = document.createElement('div');
      box.className = 'dossier-sec ax-note-box';

      var title = document.createElement('h3');
      title.textContent = 'Kişisel Seyir Notum';

      var status = document.createElement('div');
      status.className = 'ax-note-status';
      status.setAttribute('aria-live', 'polite');

      var textarea = document.createElement('textarea');
      textarea.className = 'ax-note-input';
      textarea.rows = 4;
      textarea.placeholder = 'Bu şehir için kişisel seyir notunuzu yazın…';
      textarea.setAttribute('aria-label', 'Kişisel Seyir Notum');
      textarea.value = getNote(cityKey);

      var statusTimer = null;
      textarea.addEventListener('input', function () {
        saveNote(cityKey, textarea.value);
        status.textContent = 'Kaydedildi';
        if (statusTimer) window.clearTimeout(statusTimer);
        statusTimer = window.setTimeout(function () {
          status.textContent = '';
        }, 2200);
      });

      // Prevent global '/' search shortcut in anadolu-atlas.js from hijacking focus while typing
      textarea.addEventListener('keydown', function (e) {
        if (e.key === '/') e.stopPropagation();
      });

      box.appendChild(title);
      box.appendChild(textarea);
      box.appendChild(status);
      body.appendChild(box);
    }

    function syncDossier(cityKey) {
      pendingOpenKey = null;
      if (!cityKey) return;
      currentCityKey = cityKey;
      updateHashForCity(cityKey);

      if (!modalEl) return;
      var body = modalEl.querySelector('.dossier-body');
      if (!body) return;

      injectToolbar(body, cityKey);
      injectNoteBox(body, cityKey);
    }

    function handleDossierClosed() {
      currentCityKey = null;
      pendingOpenKey = null;
      clearCityHash();
    }

    if (typeof app.openDossier === 'function') {
      var origOpenDossier = app.openDossier.bind(app);
      app.openDossier = function (key) {
        var provinces = app.state && app.state.provinces;
        if (!provinces || !Object.prototype.hasOwnProperty.call(provinces, key)) {
          return origOpenDossier(key);
        }
        pendingOpenKey = key;
        origOpenDossier(key);
        syncDossier(key);
      };
    }

    if (typeof app.closeDossier === 'function') {
      var origCloseDossier = app.closeDossier.bind(app);
      app.closeDossier = function () {
        origCloseDossier();
        handleDossierClosed();
      };
    }

    if (modalEl && typeof MutationObserver === 'function') {
      var modalObserver = new MutationObserver(function () {
        if (!modalEl.querySelector('.dossier-body')) return;
        var resolvedKey = pendingOpenKey || resolveCityKeyFromModal(modalEl, app);
        if (resolvedKey) syncDossier(resolvedKey);
      });
      modalObserver.observe(modalEl, { childList: true });
    }

    if (backdropEl && typeof MutationObserver === 'function') {
      var backdropObserver = new MutationObserver(function () {
        if (!backdropEl.classList.contains('open') && currentCityKey !== null) {
          handleDossierClosed();
        }
      });
      backdropObserver.observe(backdropEl, { attributes: true, attributeFilter: ['class'] });
    }

    function openFromHash() {
      var hash = window.location.hash || '';
      if (hash.indexOf('#city/') !== 0) return;
      var encodedKey = hash.slice(6);
      if (!encodedKey) return;
      var decodedKey;
      try {
        decodedKey = decodeURIComponent(encodedKey);
      } catch (_) {
        return;
      }
      var provinces = app.state && app.state.provinces;
      if (!provinces || !Object.prototype.hasOwnProperty.call(provinces, decodedKey)) return;
      if (currentCityKey === decodedKey && backdropEl && backdropEl.classList.contains('open')) return;
      app.openDossier(decodedKey);
    }

    window.addEventListener('hashchange', openFromHash);
    openFromHash();

    // ── Multi-Photo Lightbox Navigation ───────────────────────────────────
    var lbBackdrop = document.getElementById('lb-backdrop');
    if (lbBackdrop) {
      if (!document.getElementById('ax-lb-prev')) {
        lbBackdrop.insertAdjacentHTML(
          'beforeend',
          '<button type="button" class="ax-lb-nav prev" id="ax-lb-prev" aria-label="' + esc('Önceki') + '">&#10094;</button>' +
          '<button type="button" class="ax-lb-nav next" id="ax-lb-next" aria-label="' + esc('Sonraki') + '">&#10095;</button>' +
          '<div class="ax-lb-bar" id="ax-lb-bar"><span id="ax-lb-count"></span><a id="ax-lb-dl" class="btn" download>&#11015; ' + esc('İndir') + '</a></div>'
        );
      }

      var lbItems = [];
      var lbIdx = 0;
      var fromGalleryClick = false;

      var prevBtn = document.getElementById('ax-lb-prev');
      var nextBtn = document.getElementById('ax-lb-next');
      var countEl = document.getElementById('ax-lb-count');
      var dlEl = document.getElementById('ax-lb-dl');

      function syncLightboxControls() {
        var lbImg = document.getElementById('lb-img');
        var current = lbItems[lbIdx] || {
          src: lbImg ? lbImg.getAttribute('src') || '' : '',
          cap: ''
        };
        var total = lbItems.length;
        var multi = total > 1;

        if (prevBtn) {
          prevBtn.hidden = !multi;
          prevBtn.style.display = multi ? '' : 'none';
        }
        if (nextBtn) {
          nextBtn.hidden = !multi;
          nextBtn.style.display = multi ? '' : 'none';
        }

        if (countEl) {
          countEl.textContent = total > 0 ? (lbIdx + 1) + ' / ' + total : '';
        }
        if (dlEl) {
          if (current.src) {
            dlEl.href = current.src;
            dlEl.setAttribute('download', getDownloadName(current.src));
            dlEl.hidden = false;
            dlEl.style.display = '';
          } else {
            dlEl.removeAttribute('href');
            dlEl.hidden = true;
            dlEl.style.display = 'none';
          }
        }
      }

      function stepLightbox(delta) {
        if (lbItems.length <= 1) return;
        lbIdx = (lbIdx + delta + lbItems.length) % lbItems.length;
        var item = lbItems[lbIdx];
        var lbImg = document.getElementById('lb-img');
        var lbCap = document.getElementById('lb-cap');
        if (lbImg) {
          delete lbImg.dataset.fb;
          lbImg.src = item.src;
          lbImg.alt = item.cap || 'Önizleme';
        }
        if (lbCap) {
          lbCap.textContent = item.cap || '';
        }
        syncLightboxControls();
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          stepLightbox(-1);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          stepLightbox(1);
        });
      }
      if (dlEl) {
        dlEl.addEventListener('click', function (e) {
          e.stopPropagation();
        });
      }

      document.addEventListener(
        'click',
        function (e) {
          var trigger = e.target && e.target.closest ? e.target.closest('[data-lb-src]') : null;
          if (!trigger) return;
          var container = trigger.closest('#dossier-modal, #monuments-grid');
          if (!container) return;

          var rawNodes = Array.prototype.slice.call(container.querySelectorAll('[data-lb-src]'));
          var nodes = rawNodes;
          var targetNode = trigger;

          if (container.id === 'dossier-modal') {
            var photoNodes = rawNodes.filter(function (n) { return !n.closest('.dossier-hero'); });
            var heroNodes = rawNodes.filter(function (n) { return Boolean(n.closest('.dossier-hero')); });
            var photoSrcSet = {};
            photoNodes.forEach(function (n) {
              var s = n.getAttribute('data-lb-src');
              if (s) photoSrcSet[s] = true;
            });
            var uniqueHeroes = heroNodes.filter(function (n) {
              var s = n.getAttribute('data-lb-src');
              return !photoSrcSet[s];
            });
            nodes = uniqueHeroes.concat(photoNodes);

            if (trigger.closest('.dossier-hero')) {
              var heroSrc = trigger.getAttribute('data-lb-src');
              if (heroSrc && photoSrcSet[heroSrc]) {
                for (var idx = 0; idx < photoNodes.length; idx += 1) {
                  if (photoNodes[idx].getAttribute('data-lb-src') === heroSrc) {
                    targetNode = photoNodes[idx];
                    break;
                  }
                }
              }
            }
          }

          lbItems = [];
          var targetIdx = -1;
          for (var i = 0; i < nodes.length; i += 1) {
            var n = nodes[i];
            var src = n.getAttribute('data-lb-src') || '';
            if (!src) continue;
            if (n === targetNode) targetIdx = lbItems.length;
            lbItems.push({
              src: src,
              cap: n.getAttribute('data-lb-cap') || ''
            });
          }

          lbIdx = targetIdx >= 0 ? targetIdx : 0;
          fromGalleryClick = true;

          window.setTimeout(function () {
            fromGalleryClick = false;
            syncLightboxControls();
          }, 0);
        },
        true
      );

      if (typeof app.openLightbox === 'function') {
        var origOpenLightbox = app.openLightbox.bind(app);
        app.openLightbox = function (src, cap) {
          if (!fromGalleryClick) {
            lbItems = src ? [{ src: String(src), cap: cap ? String(cap) : '' }] : [];
            lbIdx = 0;
          }
          origOpenLightbox(src, cap);
          syncLightboxControls();
        };
      }

      if (typeof MutationObserver === 'function') {
        var lbObserver = new MutationObserver(function () {
          if (lbBackdrop.classList.contains('open')) {
            if (!fromGalleryClick && lbItems.length === 0) {
              var lbImg = document.getElementById('lb-img');
              var lbCap = document.getElementById('lb-cap');
              var src = lbImg ? lbImg.getAttribute('src') || '' : '';
              var cap = lbCap ? lbCap.textContent || '' : '';
              if (src) {
                lbItems = [{ src: src, cap: cap }];
                lbIdx = 0;
              }
            }
            syncLightboxControls();
          } else {
            fromGalleryClick = false;
            lbItems = [];
            lbIdx = 0;
          }
        });
        lbObserver.observe(lbBackdrop, { attributes: true, attributeFilter: ['class'] });
      }

      window.addEventListener('keydown', function (e) {
        if (!lbBackdrop.classList.contains('open') || lbItems.length <= 1) return;
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepLightbox(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepLightbox(1);
        }
      });
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.dossierPro = { init: init };
})();
