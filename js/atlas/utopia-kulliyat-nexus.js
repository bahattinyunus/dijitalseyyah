/* ==========================================================================
   Dijital Seyyah — Külliyat & Anadolu Nexus (v111)
   Unites Bahattin Yunus ÇETİN's 350 original repositories and 6 engineering
   domains with the 81-province Anatolian geography via:
     1. Interactive 6-Axis Architecture Radar (live SVG computed from repo data)
     2. Domain Deep-Dive Telemetry & Clickable Flagship Repos
     3. Anatolia ↔ Engineering Knowledge Bridge (Province Dossier + Repo README)
   Mounts inside #ecosystem right after #uto-curriculum-lab.
   ========================================================================== */
(function () {
  'use strict';

  const DOMAIN_AXES = [
    {
      id: 'ai',
      short: 'Edge AI & Görü',
      label: 'Yapay Zekâ & Bilgisayarlı Görü',
      regex: /(ai|yapay zeka|vision|neuro|llm|agent|multimedya|etik|ethics|transformer|attention|h100|dil-modelleri|post-ai|nizam-ai|nlp|datathon)/
    },
    {
      id: 'defense',
      short: 'Savunma & Uzay',
      label: 'Bilişsel EW, İHA Sürüsü & Havacılık',
      regex: /(elektronik harp|teknofest|uav|feza|uzay|poseidon|savunma|kizagan|hava_savunma|denizalti|sancar|roket|direction-finder|formula_student)/
    },
    {
      id: 'security',
      short: 'Siber & EN50600',
      label: 'Ulusal Siber Savunma & Veri Merkezi',
      regex: /(siber|cyber|sentinel|en50600|e-vizor|kiyamet|neptune|kyber|ebpf)/
    },
    {
      id: 'systems',
      short: 'Silikon & Sistem',
      label: 'Assembly, FPGA/RISC-V & Sistem Verimliliği',
      regex: /(assembly|verilog|fpga|asic|cpp|c\+\+|efficiency|powershell|sistem|kernel|silicon|batarya|bms|arduino|ros2|anka|novachat|cephaneligi)/
    },
    {
      id: 'academy',
      short: 'Akademi & UAOS',
      label: 'Evrensel Akademik OS, TÜBİTAK & BTK',
      regex: /(btk|university|tubitak|academic|akademik|course|egitim|atolye|business-analysis|freelance|sermaye|gelistirme|radar)/
    },
    {
      id: 'civilization',
      short: 'Medeniyet & İrfan',
      label: 'Kutadgu Bilig, Davud-u Kayseri & Anadolu',
      regex: /(kutadgu|davud|freud|dedekorkut|istanbul|france|alman|irfan|felsefe|human-spec|cultural-syntax|sun-tzu|seyyah|edebiyat|tarih)/
    }
  ];

  const ANATOLIA_BRIDGE = [
    {
      cityKey: '04_IcAnadolu/Ankara',
      cityLabel: '06 · Ankara',
      role: 'Karargâh · ODTÜ · Hacettepe · TEI',
      summary: 'Bilişsel Elektronik Harp, havacılık motorları ve sistem mühendisliği araştırmalarının ana merkezi.',
      repo: 'arat_elektronik_harp',
      repoTag: 'TEKNOFEST · RF / EW'
    },
    {
      cityKey: '05_Karadeniz/Trabzon',
      cityLabel: '61 · Trabzon',
      role: 'KTÜ Yazılım Müh. & BTK AI Atölyesi',
      summary: 'Yazılım mühendisliği temelleri ve Karadeniz kıyısında Multimedya Güvenliği / Deepfake AI çalışmaları.',
      repo: 'btk_atolye_trabzon_ai_multimedya_guvenligi',
      repoTag: 'BTK Atölyesi · CNN/ViT'
    },
    {
      cityKey: '04_IcAnadolu/Konya',
      cityLabel: '42 · Konya',
      role: 'Selçuklu Başkenti & Medeniyet Hafızası',
      summary: '1069 Kutadgu Bilig devlet aklı neşri, Adalet Dairesi ve Mevlânâ tefekkür ekseniyle kurulan kültür hattı.',
      repo: 'kutadgu-bilig',
      repoTag: '6.645 Beyit · 85 Bab'
    },
    {
      cityKey: '01_Marmara/Istanbul',
      cityLabel: '34 · İstanbul',
      role: 'İki Kıtanın Köprüsü & İnsan Bilimleri',
      summary: 'Evliya Çelebi’nin şehri; Dijital Beşerî Bilimler, İstanbul Sözleri ve Polimat Akademik OS ile bütünleşen arşiv.',
      repo: 'university-courses',
      repoTag: 'UAOS v5.0 · 21 Fakülte'
    },
    {
      cityKey: '02_Ege/Izmir',
      cityLabel: '35 · İzmir',
      role: 'Kıyı & Denizcilik · Kestirimci AI',
      summary: 'Ege ve Akdeniz denizcilik koridorundan ilham alan gemi ana makinesi kestirimci bakım ve Edge CV hatları.',
      repo: 'PoseidonEye',
      repoTag: 'Denizcilik · Edge AI'
    },
    {
      cityKey: '07_GuneydoguAnadolu/Mardin',
      cityLabel: '47 · Mardin',
      role: 'Mezopotamya (0/9) Hedefi · El-Cezerî Mirası',
      summary: 'Sibernetik ve mekanik bilimin öncüsü El-Cezerî’nin coğrafyasında sıradaki 5 Gün Kuralı sefer menzili.',
      repo: 'VisionMaster',
      repoTag: 'Optik & Bilgisayarlı Görü'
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

  function norm(str) {
    return String(str || '')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'ı')
      .toLowerCase()
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u');
  }

  function classifyRepo(repo) {
    const hay = norm(`${repo.name} ${repo.desc} ${(repo.topics || []).join(' ')} ${repo.lang}`);
    for (let i = 0; i < DOMAIN_AXES.length; i++) {
      if (DOMAIN_AXES[i].regex.test(hay)) return DOMAIN_AXES[i].id;
    }
    return 'academy';
  }

  function buildRadarSvg(metrics, activeId) {
    const size = 320;
    const cx = size / 2;
    const cy = size / 2;
    const maxR = 104;
    const maxCount = Math.max(...metrics.map((m) => m.count), 1);

    const angleAt = (idx) => -Math.PI / 2 + (idx * Math.PI * 2) / metrics.length;

    const rings = [0.33, 0.66, 1.0].map((ratio) => {
      const pts = metrics
        .map((_, idx) => {
          const a = angleAt(idx);
          return `${(cx + Math.cos(a) * maxR * ratio).toFixed(1)},${(cy + Math.sin(a) * maxR * ratio).toFixed(1)}`;
        })
        .join(' ');
      return `<polygon class="knx-radar-ring" points="${pts}" />`;
    });

    const spokes = metrics.map((_, idx) => {
      const a = angleAt(idx);
      const x2 = (cx + Math.cos(a) * maxR).toFixed(1);
      const y2 = (cy + Math.sin(a) * maxR).toFixed(1);
      return `<line class="knx-radar-spoke" x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" />`;
    });

    const dataPts = metrics
      .map((m, idx) => {
        const a = angleAt(idx);
        const r = Math.max(0.24, m.count / maxCount) * maxR;
        return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
      })
      .join(' ');

    const nodes = metrics.map((m, idx) => {
      const a = angleAt(idx);
      const r = Math.max(0.24, m.count / maxCount) * maxR;
      const px = (cx + Math.cos(a) * r).toFixed(1);
      const py = (cy + Math.sin(a) * r).toFixed(1);
      const lx = (cx + Math.cos(a) * (maxR + 28)).toFixed(1);
      const ly = (cy + Math.sin(a) * (maxR + 22)).toFixed(1);
      const isAct = m.id === activeId;
      const anchor = Math.cos(a) > 0.25 ? 'start' : Math.cos(a) < -0.25 ? 'end' : 'middle';
      return `
        <g class="knx-radar-node ${isAct ? 'is-active' : ''}" data-knx-dom="${esc(m.id)}" role="button" tabindex="0" aria-label="${esc(m.label)} (${m.count} repo)">
          <circle cx="${px}" cy="${py}" r="${isAct ? 6.5 : 4.5}" />
          <text x="${lx}" y="${ly}" text-anchor="${anchor}" dominant-baseline="central">${esc(m.short)} (${m.count})</text>
        </g>
      `;
    });

    return `
      <svg viewBox="0 0 ${size} ${size}" class="knx-radar-svg" role="img" aria-label="6 Eksenli Külliyat Mimari Radarı">
        ${rings.join('')}
        ${spokes.join('')}
        <polygon class="knx-radar-area" points="${dataPts}" />
        ${nodes.join('')}
      </svg>
    `;
  }

  function init(api) {
    const ecoSection = document.getElementById('ecosystem');
    if (!ecoSection || document.getElementById('utopia-kulliyat-nexus')) return;

    const portfolio = window.BAHAT_GITHUB_PORTFOLIO || { profile: {}, repos: [] };
    const repos = Array.isArray(portfolio.repos) ? portfolio.repos : [];
    const bakedMap = Object.assign(
      {},
      window.BAHAT_REPO_EXTENDED_CONTENTS || {},
      window.BAHAT_REPO_FULL_CONTENTS || {}
    );
    const provinces = (api && api.state && api.state.provinces) || {};

    const domainBuckets = new Map(DOMAIN_AXES.map((d) => [d.id, []]));
    repos.forEach((r) => {
      const cid = classifyRepo(r);
      const arr = domainBuckets.get(cid);
      if (arr) arr.push(r);
    });

    const metrics = DOMAIN_AXES.map((ax) => {
      const list = (domainBuckets.get(ax.id) || []).slice().sort((a, b) => (b.stars || 0) - (a.stars || 0));
      const stars = list.reduce((s, r) => s + (r.stars || 0), 0);
      const baked = list.filter((r) => Boolean(bakedMap[r.name])).length;
      const langCounts = {};
      list.forEach((r) => {
        const l = r.lang || 'Markdown';
        langCounts[l] = (langCounts[l] || 0) + 1;
      });
      const topLangs = Object.entries(langCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([lang, cnt]) => `${lang} (${cnt})`);
      return {
        id: ax.id,
        short: ax.short,
        label: ax.label,
        count: list.length,
        stars,
        baked,
        topLangs,
        topRepos: list.slice(0, 4)
      };
    });

    const card = document.createElement('div');
    card.id = 'utopia-kulliyat-nexus';
    card.className = 'uto-card knx-card';
    const labEl = document.getElementById('uto-curriculum-lab');
    if (labEl && labEl.parentNode === ecoSection) {
      labEl.insertAdjacentElement('afterend', card);
    } else {
      ecoSection.appendChild(card);
    }

    let activeDomainId = metrics[0] ? metrics[0].id : 'ai';

    function render() {
      const activeMetric = metrics.find((m) => m.id === activeDomainId) || metrics[0];
      const visitedCount = Object.values(provinces).filter((p) => p && p.visited).length || 39;

      card.innerHTML = `
        <div class="knx-head">
          <div>
            <p class="eyebrow">KÜLLİYAT &amp; ANADOLU NEXUS · CANLI MİMARİ RADAR</p>
            <h3>350 Özgün Depo ile 81 İl Arasındaki Coğrafî &amp; Zihinsel Köprü</h3>
            <p class="knx-sub">Her mühendislik alanı Anadolu’daki bir menzile, her menzil ise açık kaynaklı bir ilim mesaisine bağlanır (${visitedCount}/81 gezilmiş il).</p>
          </div>
          <div class="knx-tabs" role="tablist" aria-label="Külliyat Eksenleri">
            ${metrics
              .map(
                (m) =>
                  `<button type="button" role="tab" class="knx-tab ${m.id === activeDomainId ? 'active' : ''}" data-knx-dom="${esc(m.id)}" aria-selected="${m.id === activeDomainId}">${esc(m.short)} (${m.count})</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="knx-grid">
          <div class="knx-radar-wrap">
            ${buildRadarSvg(metrics, activeDomainId)}
            <span class="knx-radar-hint">Eksenlere tıklayarak alan derinliğini inceleyin</span>
          </div>

          <div class="knx-domain-panel">
            <div class="knx-panel-top">
              <div>
                <span class="knx-panel-code">${esc(activeMetric.short)}</span>
                <h4>${esc(activeMetric.label)}</h4>
              </div>
              <div class="knx-panel-kpis">
                <span><strong>${activeMetric.count}</strong> Depo</span>
                <span><strong>★ ${activeMetric.stars.toLocaleString('tr-TR')}</strong> Yıldız</span>
                <span><strong>${activeMetric.baked}</strong> Gömülü README</span>
              </div>
            </div>

            ${
              activeMetric.topLangs.length
                ? `<div class="knx-langs">${activeMetric.topLangs.map((l) => `<span>${esc(l)}</span>`).join('')}</div>`
                : ''
            }

            <div class="knx-repo-list">
              ${activeMetric.topRepos
                .map(
                  (r) => `
                <button type="button" class="knx-repo-btn" data-knx-repo="${esc(r.name)}">
                  <div>
                    <strong>${esc(r.name)}</strong>
                    <small>${esc(r.desc || 'Açık kaynak mühendislik deposu')}</small>
                  </div>
                  <span>${bakedMap[r.name] ? '◆ README · ' : ''}★ ${r.stars || 0} →</span>
                </button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="knx-bridge-wrap">
          <div class="knx-bridge-head">
            <span class="eyebrow">ANADOLU ↔ KÜLLİYAT EŞLEŞME ATLASI</span>
            <small>Her karttan hem ilgili ilin seyahat dosyasına hem de o ruhu taşıyan amiral depo README’sine geçebilirsiniz.</small>
          </div>
          <div class="knx-bridge-grid">
            ${ANATOLIA_BRIDGE.map((b) => {
              const prov = provinces[b.cityKey];
              const statusTxt = prov && prov.visited ? 'Gezildi ✓' : 'Sıradaki Hedef';
              return `
                <article class="knx-bridge-card">
                  <div class="knx-bc-top">
                    <span class="knx-bc-city">${esc(b.cityLabel)}</span>
                    <span class="knx-bc-status ${prov && prov.visited ? 'is-visited' : ''}">${esc(statusTxt)}</span>
                  </div>
                  <strong>${esc(b.role)}</strong>
                  <p>${esc(b.summary)}</p>
                  <div class="knx-bc-actions">
                    <button type="button" class="btn btn-sm" data-knx-city="${esc(b.cityKey)}">İl Dosyası</button>
                    <button type="button" class="btn btn-sm btn-ink" data-knx-repo="${esc(b.repo)}">${esc(b.repoTag)} →</button>
                  </div>
                </article>`;
            }).join('')}
          </div>
        </div>
      `;

      card.querySelectorAll('[data-knx-dom]').forEach((el) => {
        const activate = () => {
          activeDomainId = el.getAttribute('data-knx-dom');
          render();
        };
        el.addEventListener('click', activate);
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
          }
        });
      });

      card.querySelectorAll('[data-knx-repo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const repoName = btn.getAttribute('data-knx-repo');
          if (typeof window.OPEN_REPO_DOSSIER === 'function') {
            window.OPEN_REPO_DOSSIER(repoName);
          }
        });
      });

      card.querySelectorAll('[data-knx-city]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cityKey = btn.getAttribute('data-knx-city');
          if (api && typeof api.openDossier === 'function') {
            api.openDossier(cityKey);
          }
        });
      });
    }

    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaKulliyatNexus = { init };
})();
