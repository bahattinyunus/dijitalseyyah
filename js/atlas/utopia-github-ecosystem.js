/* ==========================================================================
   Dijital Seyyah — Bahattin Yunus GitHub Ecosystem Showcase (v101)
   Showcases @bahattinyunus's full public GitHub portfolio (428 public repos,
   350 original projects, 2,418+ stars, 9,898+ followers) using the verified
   local snapshot (window.BAHAT_GITHUB_PORTFOLIO) + optional live GitHub API sync.
   ========================================================================== */
(function () {
  'use strict';

  const GH_USER = 'bahattinyunus';
  const CATEGORIES = [
    { id: 'all', label: 'Tümü' },
    { id: 'ai', label: 'Yapay Zekâ & Vision' },
    { id: 'defense', label: 'Savunma, Siber & Uzay' },
    { id: 'systems', label: 'Sistem, Silikon & Enerji' },
    { id: 'academy', label: 'Akademi & BTK' },
    { id: 'civilization', label: 'Medeniyet, Dil & Felsefe' },
    { id: 'web', label: 'Web, Veri & Mimari' }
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

  function categorizeRepo(repo) {
    const hay = norm(`${repo.name} ${repo.desc} ${(repo.topics || []).join(' ')} ${repo.lang}`);
    if (/(kutadgu|davud|freud|dedekorkut|istanbul|france|alman|irfan|felsefe|human-spec|cultural-syntax|sun-tzu|seyyah|edebiyat|tarih)/.test(hay)) return 'civilization';
    if (/(ai|yapay zeka|vision|neuro|llm|agent|multimedya|etik|ethics|transformer|attention|h100|dil-modelleri|post-ai|nizam-ai|nlp|datathon)/.test(hay)) return 'ai';
    if (/(elektronik harp|teknofest|uav|siber|cyber|sentinel|feza|uzay|poseidon|savunma|kizagan|hava_savunma|denizalti|e-vizor|kiyamet|sancar|roket)/.test(hay)) return 'defense';
    if (/(assembly|verilog|fpga|asic|cpp|c\+\+|en50600|efficiency|powershell|sistem|kernel|silicon|batarya|bms|arduino|autonomous|ros2|neptune)/.test(hay)) return 'systems';
    if (/(btk|university|tubitak|academic|akademik|course|egitim|atolye|business-analysis|freelance|sermaye|dev-cephaneligi|autodidact|go|java)/.test(hay)) return 'academy';
    return 'web';
  }

  function formatNum(n) {
    try {
      return Number(n || 0).toLocaleString('tr-TR');
    } catch (_) {
      return String(n || 0);
    }
  }

  function init() {
    const anchor = document.getElementById('personal-journey') || document.getElementById('atlas');
    if (!anchor || document.getElementById('utopia-github-ecosystem')) return;

    const snapshot = window.BAHAT_GITHUB_PORTFOLIO || { profile: {}, repos: [] };
    let profile = Object.assign(
      {
        login: GH_USER,
        name: 'Bahattin Yunus ÇETİN',
        bio: 'AI Infrastructure & Integration Orchestrator | Tech Philosophy | Freelance Academic Researcher',
        location: 'Ankara',
        avatar_url: 'https://avatars.githubusercontent.com/u/83650878?v=4',
        html_url: `https://github.com/${GH_USER}`,
        public_repos: 428,
        own_repos_count: 350,
        followers: 9898,
        total_stars: 2418,
        top_languages: []
      },
      snapshot.profile || {}
    );
    let repos = Array.isArray(snapshot.repos) ? snapshot.repos.slice() : [];

    const bakedMap = Object.assign(
      {},
      window.BAHAT_REPO_EXTENDED_CONTENTS || {},
      window.BAHAT_REPO_FULL_CONTENTS || {}
    );
    let activeCat = 'all';
    let sortBy = 'stars'; // 'stars' | 'updated'
    let query = '';
    let visibleLimit = 12;
    let syncStatus = '';

    const card = document.createElement('section');
    card.id = 'utopia-github-ecosystem';
    card.className = 'uto-card uto-gh-card';
    card.setAttribute('aria-label', 'Bahattin Yunus GitHub Ekosistemi');
    anchor.appendChild(card);

    function getFiltered() {
      const q = norm(query.trim());
      return repos
        .filter((r) => {
          if (activeCat !== 'all' && categorizeRepo(r) !== activeCat) return false;
          if (!q) return true;
          return norm(`${r.name} ${r.desc} ${r.lang}`).includes(q);
        })
        .sort((a, b) => {
          if (sortBy === 'updated') {
            return String(b.updated || '').localeCompare(String(a.updated || ''));
          }
          return (b.stars || 0) - (a.stars || 0) || (b.forks || 0) - (a.forks || 0);
        });
    }

    async function syncLiveGithub() {
      const btn = document.getElementById('uto-gh-sync');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Senkronize Ediliyor…';
      }
      try {
        const [uRes, rRes] = await Promise.all([
          fetch(`https://api.github.com/users/${GH_USER}`),
          fetch(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=updated`)
        ]);
        if (!uRes.ok || !rRes.ok) throw new Error(`HTTP ${uRes.status}`);
        const uData = await uRes.json();
        const rList = await rRes.json();

        profile = Object.assign({}, profile, {
          name: uData.name || profile.name,
          bio: uData.bio || profile.bio,
          location: uData.location || profile.location,
          avatar_url: uData.avatar_url || profile.avatar_url,
          public_repos: uData.public_repos || profile.public_repos,
          followers: uData.followers || profile.followers
        });

        const byName = new Map(repos.map((r) => [r.name, r]));
        (Array.isArray(rList) ? rList : [])
          .filter((r) => !r.fork)
          .forEach((r) => {
            byName.set(r.name, {
              name: r.name,
              desc: String(r.description || '').trim(),
              stars: r.stargazers_count || 0,
              forks: r.forks_count || 0,
              lang: r.language || 'Markdown / Multi',
              url: r.html_url,
              homepage: r.homepage || '',
              updated: String(r.pushed_at || '').slice(0, 10),
              topics: r.topics || []
            });
          });
        repos = Array.from(byName.values());
        syncStatus = `Canlı GitHub API ile güncellendi (${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })})`;
      } catch (_) {
        syncStatus = 'GitHub API hız sınırına ulaşıldı; doğrulanmış yerel arşiv gösteriliyor.';
      } finally {
        render();
      }
    }

    function render() {
      const filtered = getFiltered();
      const visible = filtered.slice(0, visibleLimit);
      const langs = Array.isArray(profile.top_languages) ? profile.top_languages.slice(0, 8) : [];
      const catCounts = { all: repos.length };
      CATEGORIES.slice(1).forEach((c) => { catCounts[c.id] = 0; });
      repos.forEach((r) => {
        const c = categorizeRepo(r);
        catCounts[c] = (catCounts[c] || 0) + 1;
      });
      const bakedCount = Object.keys(bakedMap).length;

      card.innerHTML = `
        <div class="uto-gh-head">
          <div class="uto-gh-identity">
            <img src="${esc(profile.avatar_url)}" alt="${esc(profile.name)}" class="uto-gh-avatar" loading="lazy">
            <div>
              <p class="eyebrow">AÇIK KAYNAK KÜLLİYATI · @${esc(profile.login)}</p>
              <h3>${esc(profile.name)} — GitHub Ekosistemi</h3>
              <p class="uto-gh-bio">${esc(profile.bio)} · ${esc(profile.location || 'Ankara')}</p>
            </div>
          </div>
          <div class="uto-gh-cta">
            <button type="button" class="btn btn-sm" id="uto-gh-sync">Canlı API Yenile</button>
            <a href="${esc(profile.html_url)}" target="_blank" rel="noopener" class="btn btn-ink btn-sm">GitHub Profili &amp; Takip Et ↗</a>
          </div>
        </div>

        <div class="uto-gh-kpis">
          <div class="uto-gh-kpi"><span>Toplam Public Repo</span><strong>${formatNum(profile.public_repos)}</strong><em>Açık kaynak deposu</em></div>
          <div class="uto-gh-kpi"><span>Özgün Proje</span><strong>${formatNum(profile.own_repos_count)}</strong><em>Tamamı bu sitede dizinli</em></div>
          <div class="uto-gh-kpi"><span>Gömülü README</span><strong>${formatNum(bakedCount)}</strong><em>Anında site içi okuma</em></div>
          <div class="uto-gh-kpi"><span>Takipçi · Yıldız</span><strong>${formatNum(profile.followers)}</strong><em>★ ${formatNum(profile.total_stars)} topluluk</em></div>
        </div>

        ${
          langs.length
            ? `<div class="uto-gh-langs" aria-label="Teknoloji Dağılımı">${langs
                .map((l) => `<span class="uto-gh-lang-chip"><strong>${esc(l.lang)}</strong> · ${l.count}</span>`)
                .join('')}</div>`
            : ''
        }

        <div class="uto-gh-toolbar">
          <div class="uto-gh-cats" role="tablist" aria-label="Repo Kategorileri">
            ${CATEGORIES.map(
              (c) =>
                `<button type="button" class="uto-gh-cat ${activeCat === c.id ? 'active' : ''}" data-gh-cat="${c.id}">${esc(c.label)} <span class="uto-cat-cnt">${catCounts[c.id] || 0}</span></button>`
            ).join('')}
          </div>
          <div class="uto-gh-search-row">
            <input type="search" id="uto-gh-search" class="search-input uto-gh-search" placeholder="Repo veya konu ara…" value="${esc(query)}">
            <select id="uto-gh-sort" class="select-input" aria-label="Repo sıralama">
              <option value="stars" ${sortBy === 'stars' ? 'selected' : ''}>En Çok Yıldız</option>
              <option value="updated" ${sortBy === 'updated' ? 'selected' : ''}>En Güncel</option>
            </select>
          </div>
        </div>

        ${syncStatus ? `<div class="uto-gh-sync-note">${esc(syncStatus)}</div>` : ''}

        <div class="uto-gh-grid">
          ${
            visible.length
              ? visible
                  .map(
                    (r) => `
                  <article class="uto-gh-repo">
                    <div class="uto-gh-repo-top">
                      <button type="button" class="uto-gh-repo-name" data-gh-dossier="${esc(r.name)}">${esc(r.name)}</button>
                      <span class="uto-gh-star">★ ${formatNum(r.stars)}</span>
                    </div>
                    <p class="uto-gh-repo-desc">${esc(r.desc || 'Açık kaynak mühendislik ve araştırma deposu.')}</p>
                    <div class="uto-gh-repo-meta">
                      <span>${esc(r.lang || 'Markdown / Docs')}</span>
                      <span>Fork: ${formatNum(r.forks)}</span>
                      ${bakedMap[r.name] ? '<span class="uto-gh-baked">◆ Tam README</span>' : (r.updated ? `<span>${esc(r.updated)}</span>` : '')}
                      <button type="button" class="uto-gh-readme-link" data-gh-dossier="${esc(r.name)}">Site İçinde Oku →</button>
                    </div>
                  </article>`
                  )
                  .join('')
              : '<p class="uto-gh-empty">Arama ölçütüne uyan depo bulunamadı.</p>'
          }
        </div>

        <div class="uto-gh-foot">
          <span>${visible.length} / ${filtered.length} özgün proje gösteriliyor (${bakedCount} deponun tam README içeriği siteye gömülü)</span>
          <div class="uto-gh-foot-actions">
            ${
              visibleLimit < filtered.length
                ? `<button type="button" class="btn btn-sm btn-ink" id="uto-gh-more">+24 Repo Daha Göster</button>`
                : ''
            }
            ${
              filtered.length > 12
                ? `<button type="button" class="btn btn-sm" id="uto-gh-toggle">${visibleLimit >= filtered.length ? 'İlk 12’ye Daralt' : `Tümünü Listele (${filtered.length})`}</button>`
                : ''
            }
            <a href="https://github.com/${GH_USER}?tab=repositories" target="_blank" rel="noopener" class="btn btn-sm">GitHub Dış Kaynak ↗</a>
          </div>
        </div>
      `;

      document.getElementById('uto-gh-sync').addEventListener('click', syncLiveGithub);
      card.querySelectorAll('[data-gh-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCat = btn.getAttribute('data-gh-cat');
          visibleLimit = 12;
          render();
        });
      });

      const sInp = document.getElementById('uto-gh-search');
      sInp.addEventListener('input', (e) => {
        query = e.target.value;
        visibleLimit = 12;
        render();
        const nextInp = document.getElementById('uto-gh-search');
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
        }
      });

      document.getElementById('uto-gh-sort').addEventListener('change', (e) => {
        sortBy = e.target.value;
        render();
      });

      const moreBtn = document.getElementById('uto-gh-more');
      if (moreBtn) {
        moreBtn.addEventListener('click', () => {
          visibleLimit = Math.min(filtered.length, visibleLimit + 24);
          render();
        });
      }

      const tgl = document.getElementById('uto-gh-toggle');
      if (tgl) {
        tgl.addEventListener('click', () => {
          visibleLimit = visibleLimit >= filtered.length ? 12 : filtered.length;
          render();
        });
      }

      card.querySelectorAll('[data-gh-dossier]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const repoName = btn.getAttribute('data-gh-dossier');
          if (typeof window.OPEN_REPO_DOSSIER === 'function') {
            window.OPEN_REPO_DOSSIER(repoName);
          }
        });
      });
    }

    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaGithubEcosystem = { init };
})();
