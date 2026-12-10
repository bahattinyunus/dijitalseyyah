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
    { id: 'academy', label: 'Akademi & BTK' },
    { id: 'defense', label: 'Savunma, Siber & Uzay' },
    { id: 'systems', label: 'Sistem & Donanım' },
    { id: 'web', label: 'Web & Mimari' }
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
    if (/(ai|yapay zeka|vision|neuro|llm|agent|multimedya|etik|ethics)/.test(hay)) return 'ai';
    if (/(btk|university|tubitak|academic|akademik|course|egitim|atolye)/.test(hay)) return 'academy';
    if (/(elektronik harp|teknofest|uav|siber|cyber|sentinel|feza|uzay|poseidon|savunma)/.test(hay)) return 'defense';
    if (/(assembly|verilog|fpga|asic|cpp|c\+\+|en50600|efficiency|powershell|sistem|kernel)/.test(hay)) return 'systems';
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

    let activeCat = 'all';
    let sortBy = 'stars'; // 'stars' | 'updated'
    let query = '';
    let showAll = false;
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
      const visible = showAll ? filtered : filtered.slice(0, 9);
      const langs = Array.isArray(profile.top_languages) ? profile.top_languages.slice(0, 6) : [];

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
          <div class="uto-gh-kpi"><span>Özgün Proje</span><strong>${formatNum(profile.own_repos_count)}</strong><em>Fork hariç üretim</em></div>
          <div class="uto-gh-kpi"><span>Toplam Yıldız</span><strong>${formatNum(profile.total_stars)}</strong><em>Geliştirici topluluğu</em></div>
          <div class="uto-gh-kpi"><span>Takipçi</span><strong>${formatNum(profile.followers)}</strong><em>@bahattinyunus</em></div>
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
                `<button type="button" class="uto-gh-cat ${activeCat === c.id ? 'active' : ''}" data-gh-cat="${c.id}">${esc(c.label)}</button>`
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
                      <span>${esc(r.lang)}</span>
                      <span>Fork: ${formatNum(r.forks)}</span>
                      ${r.updated ? `<span>${esc(r.updated)}</span>` : ''}
                      <button type="button" class="uto-gh-readme-link" data-gh-dossier="${esc(r.name)}">Site İçinde Oku →</button>
                    </div>
                  </article>`
                  )
                  .join('')
              : '<p class="uto-gh-empty">Arama ölçütüne uyan depo bulunamadı.</p>'
          }
        </div>

        <div class="uto-gh-foot">
          <span>${filtered.length} özgün proje listeleniyor (toplam ${formatNum(profile.public_repos)} public deponun öne çıkan seçkisi)</span>
          <div class="uto-gh-foot-actions">
            ${
              filtered.length > 9
                ? `<button type="button" class="btn btn-sm" id="uto-gh-toggle">${showAll ? 'Daha Az Göster' : `Tüm Seçkiyi Göster (${filtered.length})`}</button>`
                : ''
            }
            <a href="https://github.com/${GH_USER}?tab=repositories" target="_blank" rel="noopener" class="btn btn-sm btn-ink">Tüm ${formatNum(profile.public_repos)} Depoyu GitHub’da Gör ↗</a>
          </div>
        </div>
      `;

      document.getElementById('uto-gh-sync').addEventListener('click', syncLiveGithub);
      card.querySelectorAll('[data-gh-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCat = btn.getAttribute('data-gh-cat');
          showAll = false;
          render();
        });
      });

      const sInp = document.getElementById('uto-gh-search');
      sInp.addEventListener('input', (e) => {
        query = e.target.value;
        showAll = false;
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

      const tgl = document.getElementById('uto-gh-toggle');
      if (tgl) {
        tgl.addEventListener('click', () => {
          showAll = !showAll;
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
