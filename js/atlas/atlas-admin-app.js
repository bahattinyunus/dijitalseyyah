/* ==========================================================================
   Dijital Seyyah — Standalone Archival Admin Command Center (v81)
   Houses all technical AI settings, Gemini API key / model controls,
   live diagnostics, 81-province visit overrides, and storage utilities
   strictly behind salted SHA-256 authentication — invisible to visitors.
   ========================================================================== */
(function () {
  'use strict';

  const AUTH_SALT = 'dijital-seyyah-v15-salt';
  const AUTH_DIGEST = 'f395248b5e6e762e29e4a39072cd95c978ac5525eff489ae71bdf86e801f6f7f';
  const SESSION_KEY = 'dijital_seyyah_admin_auth_ok';

  const KEYS = {
    geminiKey: 'dijital_seyyah_gemini_api_key',
    geminiModel: 'dijital_seyyah_gemini_model',
    visitOverrides: 'seyyah_visit_overrides_v1',
    notes: 'dijital_seyyah_notes_v70',
    favs: 'dijital_seyyah_favs_v70',
    theme: 'anadolu_atlas_theme'
  };

  const DEFAULT_MODEL = 'gemini-flash-lite-latest';
  const MODEL_OPTIONS = [
    { value: 'gemini-flash-lite-latest', label: 'Gemini Flash Lite (Önerilen)' },
    { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite' },
    { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
    { value: 'gemini-flash-latest', label: 'Gemini Flash Latest' }
  ];

  let isUnlocked = false;
  try {
    isUnlocked =
      sessionStorage.getItem(SESSION_KEY) === AUTH_DIGEST ||
      localStorage.getItem(SESSION_KEY) === AUTH_DIGEST;
  } catch (_) {}

  let activeTab = 'overview'; // 'overview' | 'ai' | 'provinces' | 'system'
  let provQuery = '';
  let provFilter = 'all'; // 'all' | 'visited' | 'pending'

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normTr(str) {
    return String(str || '')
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

  async function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(text);
      const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  async function verifyCredentials(username, password) {
    const cleanUser = String(username || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const cleanPass = String(password || '').trim();
    const digest = await sha256Hex(`${AUTH_SALT}:${cleanUser}:${cleanPass}`);
    return digest === AUTH_DIGEST;
  }

  function toast(msg) {
    const el = document.getElementById('adm-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function hasApiKey() {
    try {
      return Boolean((localStorage.getItem(KEYS.geminiKey) || '').trim());
    } catch (_) {
      return false;
    }
  }

  function getModel() {
    try {
      return (localStorage.getItem(KEYS.geminiModel) || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
    } catch (_) {
      return DEFAULT_MODEL;
    }
  }

  function getProvincesList() {
    const map = (window.TRAVEL_DATA && window.TRAVEL_DATA.provinces) || {};
    const overrides = readJson(KEYS.visitOverrides, {});
    return Object.entries(map)
      .map(([key, p]) => {
        const hasOv = Object.prototype.hasOwnProperty.call(overrides, key);
        return {
          key,
          name: p.name,
          plate: Number(p.plate) || 0,
          region: p.region || '',
          baseVisited: Boolean(p.visited),
          visited: hasOv ? Boolean(overrides[key]) : Boolean(p.visited),
          overridden: hasOv
        };
      })
      .sort((a, b) => a.plate - b.plate);
  }

  function downloadJson(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function initTheme() {
    const saved = localStorage.getItem(KEYS.theme);
    if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    const btn = document.getElementById('adm-theme-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
          document.documentElement.removeAttribute('data-theme');
          localStorage.setItem(KEYS.theme, 'light');
        } else {
          document.documentElement.setAttribute('data-theme', 'dark');
          localStorage.setItem(KEYS.theme, 'dark');
        }
      });
    }
  }

  function render() {
    const mount = document.getElementById('adm-app');
    const logoutBtn = document.getElementById('adm-logout-btn');
    if (!mount) return;
    if (logoutBtn) logoutBtn.hidden = !isUnlocked;

    if (!isUnlocked) {
      renderLoginGate(mount);
      return;
    }

    const list = getProvincesList();
    const visitedCount = list.filter((p) => p.visited).length;
    const overrideCount = list.filter((p) => p.overridden).length;
    const keyed = hasApiKey();

    mount.innerHTML = `
      <nav class="adm-tabs" role="tablist">
        <button type="button" class="adm-tab ${activeTab === 'overview' ? 'active' : ''}" data-adm-tab="overview">Genel Bakış</button>
        <button type="button" class="adm-tab ${activeTab === 'ai' ? 'active' : ''}" data-adm-tab="ai">Seyyah AI &amp; Gemini</button>
        <button type="button" class="adm-tab ${activeTab === 'provinces' ? 'active' : ''}" data-adm-tab="provinces">81 İl &amp; Ziyaret (${visitedCount}/81)</button>
        <button type="button" class="adm-tab ${activeTab === 'system' ? 'active' : ''}" data-adm-tab="system">Sistem &amp; Önbellek</button>
      </nav>
      <div id="adm-panel-body"></div>
    `;

    mount.querySelectorAll('[data-adm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-adm-tab');
        render();
      });
    });

    const body = document.getElementById('adm-panel-body');
    if (activeTab === 'overview') {
      renderOverview(body, { list, visitedCount, overrideCount, keyed });
    } else if (activeTab === 'ai') {
      renderAiTab(body, { keyed });
    } else if (activeTab === 'provinces') {
      renderProvincesTab(body, list);
    } else if (activeTab === 'system') {
      renderSystemTab(body);
    }
  }

  function renderLoginGate(mount) {
    mount.innerHTML = `
      <section class="adm-gate">
        <div class="adm-gate-eyebrow">YETKİLİ GİRİŞİ · SHA-256</div>
        <h2>Yönetim Paneline Giriş</h2>
        <p>Teknik AI ayarları, API anahtarları ve 81 il yönetim araçları yalnızca site yöneticisine açıktır.</p>
        <form id="adm-login-form">
          <div class="adm-field">
            <label for="adm-user">Kullanıcı Adı</label>
            <input type="text" id="adm-user" class="adm-input" autocomplete="username" required>
          </div>
          <div class="adm-field">
            <label for="adm-pass">Parola</label>
            <input type="password" id="adm-pass" class="adm-input" autocomplete="current-password" required>
          </div>
          <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--muted);margin-bottom:10px;cursor:pointer;">
            <input type="checkbox" id="adm-remember" checked> Bu tarayıcıda oturumu hatırla
          </label>
          <div class="adm-err" id="adm-err"></div>
          <button type="submit" class="btn btn-ink" style="width:100%;">Giriş Yap</button>
        </form>
      </section>
    `;

    const form = document.getElementById('adm-login-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = document.getElementById('adm-user').value;
      const p = document.getElementById('adm-pass').value;
      const rem = document.getElementById('adm-remember').checked;
      const errEl = document.getElementById('adm-err');
      errEl.textContent = '';

      const ok = await verifyCredentials(u, p);
      if (!ok) {
        errEl.textContent = 'Kullanıcı adı veya parola hatalı.';
        return;
      }
      isUnlocked = true;
      try {
        sessionStorage.setItem(SESSION_KEY, AUTH_DIGEST);
        if (rem) localStorage.setItem(SESSION_KEY, AUTH_DIGEST);
      } catch (_) {}
      toast('Yönetim paneli açıldı.');
      render();
    });
  }

  function renderOverview(body, info) {
    const pct = info.list.length ? ((info.visitedCount / info.list.length) * 100).toFixed(1) : '0.0';
    body.innerHTML = `
      <div class="adm-kpis">
        <div class="adm-kpi"><span>Ziyaret Edilen</span><strong>${info.visitedCount} / 81</strong><em>%${pct} keşif oranı</em></div>
        <div class="adm-kpi"><span>Yerel Değişiklik</span><strong>${info.overrideCount}</strong><em>seyyah_visit_overrides_v1</em></div>
        <div class="adm-kpi"><span>Gemini BYOK Anahtarı</span><strong>${info.keyed ? 'Aktif' : 'Oto'}</strong><em>${esc(getModel())}</em></div>
        <div class="adm-kpi"><span>Yayın Ortamı</span><strong>${esc(window.location.hostname || 'Yerel')}</strong><em>${esc(window.location.protocol)}</em></div>
      </div>

      <div class="adm-card">
        <h3>Yönetici Özeti</h3>
        <p class="adm-card-lead">
          Ziyaretçiler canlı sitede yalnızca temiz Anadolu Atlası ve Seyyah AI sohbet arayüzünü görür. Teknik notlar, Gemini API anahtarı yönetimi, model seçimi, bağlantı testleri ve önbellek araçları yalnızca bu panelde yer alır.
        </p>
        <div class="adm-row">
          <button type="button" class="btn btn-ink" id="adm-go-ai">Seyyah AI Ayarlarına Git</button>
          <button type="button" class="btn" id="adm-go-provs">81 İl Yönetimi</button>
          <a href="../" class="btn">Canlı Siteyi Aç ↗</a>
        </div>
      </div>
    `;
    document.getElementById('adm-go-ai').addEventListener('click', () => { activeTab = 'ai'; render(); });
    document.getElementById('adm-go-provs').addEventListener('click', () => { activeTab = 'provinces'; render(); });
  }

  function renderAiTab(body, info) {
    const curModel = getModel();
    body.innerHTML = `
      <div class="adm-card">
        <h3>Seyyah AI &amp; Gemini Motor Yönetimi</h3>
        <div class="adm-note">
          <strong>Çalışma Mimarisi (Sadece Yönetici Görür):</strong><br>
          Netlify üzerinde <code>/.netlify/functions/seyyah-ai</code> aracılığıyla ortam değişkenindeki <code>GEMINI_API_KEY</code> ile otomatik Gemini AI çalışır.
          Statik yayında (GitHub Pages veya yerel) yerleşik <strong>81 İl Bilgi Grafiği</strong> anında yanıt verir; dilerseniz aşağıdan kendi ücretsiz Gemini API anahtarınızı yalnızca bu tarayıcıda saklayarak doğrudan canlı Gemini yanıtı ve SSE akışı alabilirsiniz.
        </div>

        <div class="adm-field">
          <label for="adm-gemini-key">Gemini API Anahtarı (Write-Only — Güvenlik gereği kaydedildikten sonra geri gösterilmez)</label>
          <div class="adm-row">
            <input type="password" id="adm-gemini-key" class="adm-input" placeholder="Yeni Gemini API anahtarı yapıştırın (AIza…)" autocomplete="off" spellcheck="false">
            <button type="button" class="btn btn-ink" id="adm-key-save">Kaydet</button>
            <button type="button" class="btn" id="adm-key-clear" ${info.keyed ? '' : 'hidden'}>Anahtarı Sil</button>
          </div>
        </div>

        <div class="adm-row" style="margin-top:12px;">
          <div style="min-width:240px;flex:1;">
            <label for="adm-model-sel" style="display:block;font-size:0.76rem;font-weight:600;color:var(--ink-soft);margin-bottom:5px;">Tercih Edilen Gemini Modeli</label>
            <select id="adm-model-sel" class="adm-select">
              ${MODEL_OPTIONS.map((m) => `<option value="${esc(m.value)}" ${m.value === curModel ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
            </select>
          </div>
          <span class="adm-badge ${info.keyed ? 'ok' : 'warn'}" style="margin-top:20px;">
            ${info.keyed ? '● Kişisel Gemini Anahtarı Kayıtlı' : '○ Anahtar Yok (Netlify Oto / Bilgi Grafiği)'}
          </span>
        </div>
      </div>

      <div class="adm-card">
        <h3>Canlı AI Bağlantı &amp; Telemetri Testi</h3>
        <p class="adm-card-lead">Aktif motoru (Netlify Proxy → BYOK Gemini → 81 İl Bilgi Grafiği) tek tıkla test edin.</p>
        <div class="adm-row">
          <button type="button" class="btn btn-ink" id="adm-ai-test">Bağlantıyı Test Et</button>
          <button type="button" class="btn" id="adm-ai-cache-clear">AI Önbelleğini Temizle</button>
        </div>
        <div class="adm-log" id="adm-ai-test-log">Henüz test çalıştırılmadı.</div>
      </div>
    `;

    document.getElementById('adm-key-save').addEventListener('click', () => {
      const inp = document.getElementById('adm-gemini-key');
      const val = String(inp.value || '').trim();
      if (!val) {
        toast('Lütfen geçerli bir API anahtarı girin.');
        return;
      }
      try {
        localStorage.setItem(KEYS.geminiKey, val);
      } catch (_) {}
      inp.value = '';
      toast('Gemini API anahtarı tarayıcıya kaydedildi.');
      render();
    });

    const clearBtn = document.getElementById('adm-key-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        try {
          localStorage.removeItem(KEYS.geminiKey);
        } catch (_) {}
        toast('Gemini API anahtarı silindi.');
        render();
      });
    }

    document.getElementById('adm-model-sel').addEventListener('change', (e) => {
      try {
        localStorage.setItem(KEYS.geminiModel, e.target.value);
      } catch (_) {}
      toast(`Model güncellendi: ${e.target.value}`);
    });

    document.getElementById('adm-ai-cache-clear').addEventListener('click', () => {
      if (window.SEYYAH_AI && typeof window.SEYYAH_AI.clearCache === 'function') {
        window.SEYYAH_AI.clearCache();
      }
      toast('AI LRU önbelleği temizlendi.');
    });

    document.getElementById('adm-ai-test').addEventListener('click', async () => {
      const log = document.getElementById('adm-ai-test-log');
      log.textContent = 'Test çalışıyor…';
      if (!window.SEYYAH_AI) {
        log.textContent = 'Hata: window.SEYYAH_AI yüklenemedi.';
        return;
      }
      try {
        const res = await window.SEYYAH_AI.ask({
          prompt: 'Konya hakkında tek cümlelik kısa bir selamlama yaz.',
          allowLocalFallback: true,
          ctx: { data: window.TRAVEL_DATA || {} }
        });
        const src = res.source === 'netlify' ? 'Netlify Serverless Proxy' : res.offline ? '81 İl Bilgi Grafiği (Çevrimdışı)' : 'Doğrudan Gemini API';
        log.textContent =
          `Durum: BAŞARILI\nKaynak: ${src}\nModel: ${res.model}\nGecikme: ${res.latencyMs} ms\n\nYanıt:\n${res.text}`;
      } catch (err) {
        log.textContent = `Hata: ${err && err.message ? err.message : 'Bilinmeyen hata'}`;
      }
    });
  }

  function renderProvincesTab(body, list) {
    const q = normTr(provQuery);
    const filtered = list.filter((p) => {
      if (provFilter === 'visited' && !p.visited) return false;
      if (provFilter === 'pending' && p.visited) return false;
      if (!q) return true;
      return normTr(p.name).includes(q) || String(p.plate).padStart(2, '0').includes(q) || normTr(p.region).includes(q);
    });

    body.innerHTML = `
      <div class="adm-card">
        <h3>81 İl Ziyaret Yönetimi</h3>
        <p class="adm-card-lead">Buradan yaptığınız değişiklikler ana sitedeki harita, bölge oranları ve pasaport ile anında senkronize olur.</p>
        <div class="adm-row">
          <input type="search" id="adm-prov-search" class="adm-input" placeholder="İl adı, plaka veya bölge ara…" value="${esc(provQuery)}">
          <button type="button" class="btn btn-sm ${provFilter === 'all' ? 'btn-ink' : ''}" data-pf="all">Tümü (${list.length})</button>
          <button type="button" class="btn btn-sm ${provFilter === 'visited' ? 'btn-ink' : ''}" data-pf="visited">Gezilen</button>
          <button type="button" class="btn btn-sm ${provFilter === 'pending' ? 'btn-ink' : ''}" data-pf="pending">Bekleyen</button>
          <button type="button" class="btn btn-sm" id="adm-prov-export">JSON Dışa Aktar</button>
          <button type="button" class="btn btn-sm" id="adm-prov-reset">Varsayılana Sıfırla</button>
        </div>
        <div class="adm-prov-grid">
          ${filtered
            .map(
              (p) => `
            <div class="adm-prov-item ${p.visited ? 'is-visited' : ''}">
              <div>
                <strong>${String(p.plate).padStart(2, '0')} · ${esc(p.name)}</strong>
                <small>${esc(p.region)}${p.overridden ? ' · Düzenlendi' : ''}</small>
              </div>
              <button type="button" class="btn btn-sm ${p.visited ? 'btn-ink' : ''}" data-toggle-prov="${esc(p.key)}">
                ${p.visited ? 'Gezildi ✓' : 'Bekliyor'}
              </button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    const sEl = document.getElementById('adm-prov-search');
    sEl.addEventListener('input', (e) => {
      provQuery = e.target.value;
      renderProvincesTab(body, getProvincesList());
      const nextInp = document.getElementById('adm-prov-search');
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
      }
    });

    body.querySelectorAll('[data-pf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        provFilter = btn.getAttribute('data-pf');
        renderProvincesTab(body, getProvincesList());
      });
    });

    body.querySelectorAll('[data-toggle-prov]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-toggle-prov');
        const overrides = readJson(KEYS.visitOverrides, {});
        const item = list.find((x) => x.key === key);
        if (!item) return;
        const nextVal = !item.visited;
        if (nextVal === item.baseVisited) {
          delete overrides[key];
        } else {
          overrides[key] = nextVal;
        }
        writeJson(KEYS.visitOverrides, overrides);
        toast(`${item.name}: ${nextVal ? 'Gezildi' : 'Bekliyor'}`);
        render();
      });
    });

    document.getElementById('adm-prov-export').addEventListener('click', () => {
      downloadJson('dijital-seyyah-ziyaret-overrides.json', readJson(KEYS.visitOverrides, {}));
      toast('Ziyaret kayıtları indirildi.');
    });

    document.getElementById('adm-prov-reset').addEventListener('click', () => {
      localStorage.removeItem(KEYS.visitOverrides);
      toast('Tüm ziyaret değişiklikleri varsayılana sıfırlandı.');
      render();
    });
  }

  function renderSystemTab(body) {
    body.innerHTML = `
      <div class="adm-card">
        <h3>Sistem, Yedekleme &amp; Önbellek</h3>
        <p class="adm-card-lead">Tarayıcıdaki tüm Dijital Seyyah kayıtlarını yedekleyebilir veya Service Worker önbelleğini temizleyebilirsiniz.</p>
        <div class="adm-row">
          <button type="button" class="btn btn-ink" id="adm-backup-all">Tüm Yerel Verileri Yedekle (JSON)</button>
          <button type="button" class="btn" id="adm-sw-clear">Service Worker Önbelleğini Temizle</button>
        </div>
      </div>
    `;

    document.getElementById('adm-backup-all').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        visitOverrides: readJson(KEYS.visitOverrides, {}),
        notes: readJson(KEYS.notes, {}),
        favs: readJson(KEYS.favs, []),
        geminiModel: getModel()
      };
      downloadJson('dijital-seyyah-tam-yedek.json', payload);
      toast('Tam yedek indirildi (API anahtarı güvenliğiniz için hariç tutuldu).');
    });

    document.getElementById('adm-sw-clear').addEventListener('click', async () => {
      try {
        if ('caches' in window) {
          const names = await caches.keys();
          await Promise.all(names.map((n) => caches.delete(n)));
        }
        toast('Tüm tarayıcı önbellekleri temizlendi.');
      } catch (_) {
        toast('Önbellek temizlenirken hata oluştu.');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    const logoutBtn = document.getElementById('adm-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        isUnlocked = false;
        try {
          sessionStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(SESSION_KEY);
        } catch (_) {}
        toast('Oturum kapatıldı.');
        render();
      });
    }
    render();
  });
})();
