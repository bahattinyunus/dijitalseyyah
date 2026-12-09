/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi
   Archival Data Studio Extension (CSV, Markdown E-Book, JSON Backup/Restore)
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEYS = Object.freeze({
    notes: 'dijital_seyyah_notes_v70',
    favs: 'dijital_seyyah_favs_v70'
  });

  const ALLOWED_BACKUP_KEYS = Object.freeze([
    STORAGE_KEYS.notes,
    STORAGE_KEYS.favs
  ]);

  /**
   * Escape HTML special characters for XSS-safe template interpolation.
   */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Trigger a browser file download from an in-memory string payload.
   */
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (link.parentNode) link.parentNode.removeChild(link);
      URL.revokeObjectURL(url);
    }, 250);
  }

  /**
   * Format a plate code as a 2-digit zero-padded string (e.g. "06").
   */
  function formatPlate(plate) {
    const n = Number(plate);
    if (!Number.isFinite(n) || n <= 0) return '';
    return String(Math.trunc(n)).padStart(2, '0');
  }

  /**
   * Escape a single RFC 4180 CSV cell value.
   */
  function csvCell(value) {
    const text = String(value == null ? '' : value).replace(/\r?\n/g, ' ');
    return `"${text.replace(/"/g, '""')}"`;
  }

  /**
   * Resolve sorted 81-province list and summary stats from app state or TRAVEL_DATA fallback.
   */
  function getAtlasSnapshot(app) {
    const state = (app && app.state) || {};
    const rawFallback = window.TRAVEL_DATA || {};
    const provincesMap =
      state.provinces && Object.keys(state.provinces).length
        ? state.provinces
        : rawFallback.provinces || {};

    let list = Array.isArray(state.list) && state.list.length
      ? state.list.slice()
      : Object.entries(provincesMap).map(([key, p]) => ({ key, ...p }));

    list.sort((a, b) => (Number(a.plate) || 0) - (Number(b.plate) || 0));

    const stats =
      state.stats && Object.keys(state.stats).length
        ? state.stats
        : rawFallback.stats || {};

    return { list, stats };
  }

  /**
   * Build UTF-8 BOM CSV for all 81 provinces and download as anadolu-81-il.csv.
   */
  function exportProvincesCsv(app) {
    const { list } = getAtlasSnapshot(app);
    const header = [
      'Plaka',
      'Il',
      'Bolge',
      'Durum',
      'Enlem',
      'Boylam',
      'Kutuphane',
      'Duraklar',
      'Lezzetler'
    ].join(',');

    const rows = list.map((p) => {
      const library = p.custom_library || p.library || 'İl Halk Kütüphanesi';
      const landmarks = Array.isArray(p.landmarks) ? p.landmarks.join(', ') : '';
      const specialties = Array.isArray(p.specialties) ? p.specialties.join(', ') : '';

      return [
        csvCell(formatPlate(p.plate)),
        csvCell(p.name || ''),
        csvCell(p.region || ''),
        csvCell(p.visited ? 'Ziyaret Edildi' : 'Bekliyor'),
        csvCell(p.lat != null ? p.lat : ''),
        csvCell(p.lng != null ? p.lng : ''),
        csvCell(library),
        csvCell(landmarks),
        csvCell(specialties)
      ].join(',');
    });

    const csvContent = '\uFEFF' + [header].concat(rows).join('\r\n');
    downloadFile('anadolu-81-il.csv', csvContent, 'text/csv;charset=utf-8');
    return list.length;
  }

  /**
   * Create a predictable Markdown anchor slug for TOC navigation.
   */
  function toMdSlug(plateStr, name) {
    const base = `${plateStr}-${String(name || '')}`
      .toLowerCase()
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return base || 'sehir';
  }

  /**
   * Build structured Markdown e-book of all visited provinces and download ANADOLU_SEYAHATNAMESI_WEB.md.
   */
  function exportTravelogueMarkdown(app) {
    const { list, stats } = getAtlasSnapshot(app);
    const visited = list.filter((p) => Boolean(p.visited));
    const totalCount = stats.total_cities || list.length || 81;
    const visitedCount = visited.length;
    const pct = totalCount ? ((visitedCount / totalCount) * 100).toFixed(1) : '0.0';
    const estKm = Number(stats.estimated_km || 0).toLocaleString('tr-TR');
    const daysOnRoad = stats.days_on_road != null ? stats.days_on_road : visitedCount * 5;
    const visitedRegions =
      stats.visited_regions != null
        ? stats.visited_regions
        : new Set(visited.map((p) => p.region).filter(Boolean)).size;
    const totalRegions = stats.total_regions || 7;
    const dateStr = new Date().toISOString().slice(0, 10);

    const lines = [
      '# Anadolu Seyahatnamesi — Dijital Seyyah',
      '',
      '> *Anadolu\'nun kadim şehirlerinden, halk kütüphanelerinden ve yol notlarından derlenen kişisel seyahatname.*',
      '',
      '## Sefer Özeti',
      '',
      `- **Ziyaret Edilen İl:** ${visitedCount} / ${totalCount} (%${pct})`,
      `- **Ziyaret Edilen Bölge:** ${visitedRegions} / ${totalRegions}`,
      `- **Tahmini Karayolu Menzili:** ${estKm} km`,
      `- **Yoldaki Toplam Süre:** ${daysOnRoad} gün`,
      `- **Derleme Tarihi:** ${dateStr}`,
      '',
      '## İçindekiler',
      ''
    ];

    if (!visited.length) {
      lines.push('_Henüz ziyaret edilmiş bir il kaydı bulunmuyor._', '');
    } else {
      visited.forEach((p, idx) => {
        const plateStr = formatPlate(p.plate) || String(idx + 1).padStart(2, '0');
        const slug = toMdSlug(plateStr, p.name);
        lines.push(`${idx + 1}. [${plateStr} · ${p.name || 'Bilinmeyen İl'} — ${p.region || 'Anadolu'}](#${slug})`);
      });
      lines.push('');

      visited.forEach((p, idx) => {
        const plateStr = formatPlate(p.plate) || String(idx + 1).padStart(2, '0');
        const slug = toMdSlug(plateStr, p.name);
        const quote = p.custom_quote || p.quote || '';
        const library = p.custom_library || p.library || 'İl Halk Kütüphanesi';
        const landmarks = Array.isArray(p.landmarks) ? p.landmarks : [];
        const specialties = Array.isArray(p.specialties) ? p.specialties : [];

        lines.push('---', '');
        lines.push(`<a id="${slug}"></a>`);
        lines.push(`## ${plateStr} · ${p.name || 'İl'} (${p.region || 'Anadolu'})`, '');

        if (quote) {
          lines.push(`> "${String(quote).trim()}"`, '');
        }

        if (p.history) {
          lines.push('### Tarihsel Arka Plan', '', String(p.history).trim(), '');
        }

        if (landmarks.length) {
          lines.push('### Öne Çıkan Duraklar', '');
          landmarks.forEach((item) => {
            lines.push(`- ${item}`);
          });
          lines.push('');
        }

        if (specialties.length) {
          lines.push('### Yöresel Lezzetler', '');
          specialties.forEach((item) => {
            lines.push(`- ${item}`);
          });
          lines.push('');
        }

        lines.push('### Kütüphane Ofisi', '', String(library).trim(), '');

        if (p.reflection) {
          lines.push('### Seyyahın Not Defterinden', '', String(p.reflection).trim(), '');
        }
      });
    }

    const mdContent = lines.join('\n');
    downloadFile('ANADOLU_SEYAHATNAMESI_WEB.md', mdContent, 'text/markdown;charset=utf-8');
    return visitedCount;
  }

  /**
   * Read a localStorage key safely and parse JSON if possible.
   */
  function readStorageSnapshot(key) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return { exists: false, value: null };
      try {
        return { exists: true, value: JSON.parse(raw) };
      } catch (_) {
        return { exists: true, value: raw };
      }
    } catch (_) {
      return { exists: false, value: null };
    }
  }

  /**
   * Count entries inside restored/backed-up notes or favs payloads for status feedback.
   */
  function countEntries(val) {
    if (Array.isArray(val)) return val.length;
    if (val && typeof val === 'object') return Object.keys(val).length;
    if (typeof val === 'string' && val.trim()) return 1;
    return 0;
  }

  /**
   * Export personal notes and favorites from localStorage as dijital-seyyah-yedek.json.
   */
  function exportPersonalBackup() {
    const notesSnap = readStorageSnapshot(STORAGE_KEYS.notes);
    const favsSnap = readStorageSnapshot(STORAGE_KEYS.favs);

    const payload = {
      app: 'Dijital Seyyah — Anadolu Seyahatnamesi',
      schema: 'anadolu-atlas-personal-backup-v1',
      exportedAt: new Date().toISOString(),
      data: {
        [STORAGE_KEYS.notes]: notesSnap.exists ? notesSnap.value : null,
        [STORAGE_KEYS.favs]: favsSnap.exists ? favsSnap.value : null
      }
    };

    downloadFile(
      'dijital-seyyah-yedek.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );

    return {
      notesCount: countEntries(payload.data[STORAGE_KEYS.notes]),
      favsCount: countEntries(payload.data[STORAGE_KEYS.favs])
    };
  }

  /**
   * Validate and restore backup JSON into localStorage for allowed keys only.
   */
  function validateAndRestoreBackup(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, message: 'Geçersiz JSON yapısı: nesne formatında yedek bekleniyor.' };
    }

    const source =
      parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
        ? parsed.data
        : parsed;

    const presentKeys = ALLOWED_BACKUP_KEYS.filter((k) =>
      Object.prototype.hasOwnProperty.call(source, k)
    );

    if (!presentKeys.length) {
      return {
        ok: false,
        message: 'Yedek dosyasında beklenen kişisel kayıt anahtarları bulunamadı.'
      };
    }

    // Validate all present entries before mutating localStorage
    const prepared = [];
    for (let i = 0; i < presentKeys.length; i += 1) {
      const key = presentKeys[i];
      const val = source[key];
      if (val === null || val === undefined) {
        prepared.push({ key, remove: true, count: 0 });
        continue;
      }
      if (typeof val !== 'string' && typeof val !== 'object') {
        return {
          ok: false,
          message: `Geçersiz veri türü (${key}): metin, dizi veya nesne bekleniyor.`
        };
      }
      const serialized = typeof val === 'string' ? val : JSON.stringify(val);
      prepared.push({
        key,
        remove: false,
        serialized,
        count: countEntries(val)
      });
    }

    let restoredKeys = 0;
    let totalItems = 0;

    for (let i = 0; i < prepared.length; i += 1) {
      const item = prepared[i];
      try {
        if (item.remove) {
          window.localStorage.removeItem(item.key);
        } else {
          window.localStorage.setItem(item.key, item.serialized);
          restoredKeys += 1;
          totalItems += item.count;
        }
      } catch (err) {
        return {
          ok: false,
          message: `Tarayıcı depolama alanına yazılamadı (${err && err.message ? err.message : 'kota/izin hatası'}).`
        };
      }
    }

    try {
      window.dispatchEvent(
        new CustomEvent('anadolu:data-restored', {
          detail: { keys: presentKeys, restoredKeys, totalItems }
        })
      );
    } catch (_) {
      // Ignore CustomEvent issues in restricted environments
    }

    return {
      ok: true,
      restoredKeys,
      totalItems,
      message:
        restoredKeys > 0
          ? `Yedek başarıyla geri yüklendi (${restoredKeys} kayıt grubu, ${totalItems} öğe).`
          : 'Geçerli boş yedek işlendi; mevcut kişisel kayıtlar temizlendi.'
    };
  }

  /**
   * Build the .ax-data-studio archival panel DOM element.
   */
  function createStudioPanel() {
    const panel = document.createElement('div');
    panel.className = 'ax-data-studio';
    panel.setAttribute('aria-label', 'Arşiv İhracı ve Yedekleme Stüdyosu');
    panel.style.cssText = [
      'margin-top: 16px;',
      'background: var(--surface);',
      'border: 1px solid var(--line);',
      'border-radius: 10px;',
      'padding: 22px;'
    ].join(' ');

    const headingTitle = 'Veri İhracı & Kişisel Yedek Kasası';
    const headingDesc =
      '81 il arşivini Excel uyumlu CSV veya Markdown e-kitap olarak indirin; kişisel notlarınız ile favorilerinizi JSON dosyasıyla yedekleyip geri yükleyin.';

    panel.innerHTML = `
      <div class="ax-data-studio-head" style="display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:16px;">
        <div>
          <p class="eyebrow" style="margin-bottom:6px;">ARŞİV VERİ STÜDYOSU</p>
          <h3 style="font-family:var(--serif);font-size:1.22rem;font-weight:700;color:var(--ink);line-height:1.2;">${esc(headingTitle)}</h3>
        </div>
        <p style="font-size:0.83rem;color:var(--muted);max-width:520px;margin:0;">${esc(headingDesc)}</p>
      </div>
      <div class="ax-data-studio-actions" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn btn-ink ax-ds-btn" id="ax-btn-csv">📄 81 İl CSV İndir (Excel)</button>
        <button type="button" class="btn ax-ds-btn" id="ax-btn-md">📚 Seyahatname E-Kitap (.md) İndir</button>
        <button type="button" class="btn ax-ds-btn" id="ax-btn-backup">💾 Kişisel Not &amp; Favorileri Yedekle (JSON)</button>
        <button type="button" class="btn ax-ds-btn" id="ax-btn-restore">📥 JSON Yedekten Geri Yükle</button>
        <input type="file" id="ax-restore-input" accept=".json,application/json" hidden aria-label="JSON yedek dosyası seç">
      </div>
      <div id="ax-data-status" class="ax-data-status" role="status" aria-live="polite" style="margin-top:12px;font-size:0.83rem;color:var(--muted);min-height:1.25em;"></div>
    `;

    return panel;
  }

  /**
   * Initialize the Data Studio module inside #route right below .route-box.
   */
  function init(app) {
    const routeSection = document.getElementById('route');
    if (!routeSection) return;
    if (routeSection.querySelector('.ax-data-studio')) return;

    const panel = createStudioPanel();
    const routeBox = routeSection.querySelector('.route-box');
    if (routeBox) {
      routeBox.insertAdjacentElement('afterend', panel);
    } else {
      routeSection.appendChild(panel);
    }

    const statusEl = panel.querySelector('#ax-data-status');
    const btnCsv = panel.querySelector('#ax-btn-csv');
    const btnMd = panel.querySelector('#ax-btn-md');
    const btnBackup = panel.querySelector('#ax-btn-backup');
    const btnRestore = panel.querySelector('#ax-btn-restore');
    const fileInput = panel.querySelector('#ax-restore-input');

    function setStatus(message, tone) {
      if (!statusEl) return;
      statusEl.textContent = message;
      if (tone === 'ok') {
        statusEl.style.color = 'var(--green)';
      } else if (tone === 'err') {
        statusEl.style.color = 'var(--red)';
      } else {
        statusEl.style.color = 'var(--muted)';
      }
    }

    btnCsv.addEventListener('click', () => {
      try {
        const count = exportProvincesCsv(app);
        setStatus(`anadolu-81-il.csv indirildi (${count} il, UTF-8 BOM).`, 'ok');
      } catch (err) {
        setStatus(`CSV dışa aktarma hatası: ${err && err.message ? err.message : 'bilinmeyen hata'}`, 'err');
      }
    });

    btnMd.addEventListener('click', () => {
      try {
        const visitedCount = exportTravelogueMarkdown(app);
        setStatus(
          `ANADOLU_SEYAHATNAMESI_WEB.md indirildi (${visitedCount} ziyaret edilmiş il).`,
          'ok'
        );
      } catch (err) {
        setStatus(`Markdown oluşturma hatası: ${err && err.message ? err.message : 'bilinmeyen hata'}`, 'err');
      }
    });

    btnBackup.addEventListener('click', () => {
      try {
        const res = exportPersonalBackup();
        setStatus(
          `dijital-seyyah-yedek.json indirildi (${res.notesCount} not, ${res.favsCount} favori kaydı).`,
          'ok'
        );
      } catch (err) {
        setStatus(`JSON yedekleme hatası: ${err && err.message ? err.message : 'bilinmeyen hata'}`, 'err');
      }
    });

    btnRestore.addEventListener('click', () => {
      fileInput.click();
    });

    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        setStatus('Seçilen dosya 5 MB sınırını aşıyor; geçerli bir yedek dosyası seçin.', 'err');
        fileInput.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          const result = validateAndRestoreBackup(parsed);
          setStatus(result.message, result.ok ? 'ok' : 'err');
        } catch (_) {
          setStatus('JSON dosyası ayrıştırılamadı; geçerli bir yedek dosyası seçin.', 'err');
        } finally {
          fileInput.value = '';
        }
      };
      reader.onerror = () => {
        setStatus('Yedek dosyası okunurken bir hata oluştu.', 'err');
        fileInput.value = '';
      };
      reader.readAsText(file, 'utf-8');
    });
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.dataStudio = { init };
})();
