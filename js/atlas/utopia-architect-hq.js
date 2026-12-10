/* ==========================================================================
   Dijital Seyyah — Fasıl VII: Mimar & Külliyat Karargâhı (v102)
   Synthesizes @bahattinyunus's real 25 flagship GitHub repositories,
   academic credentials (ODTÜ, Hacettepe, KTÜ, TEI, SHGM İHA-1, 300+ certs),
   6 engineering domains, and a Live GitHub README.md Dossier Reader Modal.
   ========================================================================== */
(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function decodeBase64Utf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    }
    return bin;
  }

  function formatInlineMd(text) {
    return esc(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1 ↗</a>');
  }

  function renderReadmeSafe(rawMd) {
    const lines = String(rawMd || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      .split(/\r?\n/)
      .slice(0, 260);

    const out = [];
    let inCode = false;
    let codeLines = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed.startsWith('```')) {
        if (!inCode) {
          inCode = true;
          codeLines = [];
        } else {
          inCode = false;
          out.push(`<pre class="hq-md-pre"><code>${esc(codeLines.join('\n'))}</code></pre>`);
        }
        continue;
      }
      if (inCode) {
        codeLines.push(line);
        continue;
      }
      if (!trimmed || /^---+$/.test(trimmed)) continue;

      const h = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (h) {
        const lvl = Math.min(4, Math.max(2, h[1].length + 1));
        out.push(`<h${lvl} class="hq-md-h">${formatInlineMd(h[2])}</h${lvl}>`);
        continue;
      }
      if (trimmed.startsWith('>')) {
        out.push(`<blockquote class="hq-md-quote">${formatInlineMd(trimmed.slice(1).trim())}</blockquote>`);
        continue;
      }
      if (/^[-*•]\s+/.test(trimmed)) {
        out.push(`<div class="hq-md-li">◆ ${formatInlineMd(trimmed.replace(/^[-*•]\s+/, ''))}</div>`);
        continue;
      }
      out.push(`<p class="hq-md-p">${formatInlineMd(trimmed)}</p>`);
    }
    return out.join('\n');
  }

  function init(api) {
    const data = window.BAHAT_REPO_DOSSIERS;
    const portfolio = window.BAHAT_GITHUB_PORTFOLIO || { profile: {}, repos: [] };
    if (!data || !data.architect) return;

    const arch = data.architect;
    const dossiers = data.dossiers || {};
    const bakedContents = Object.assign(
      {},
      window.BAHAT_REPO_EXTENDED_CONTENTS || {},
      window.BAHAT_REPO_FULL_CONTENTS || {}
    );
    const repoMetaByName = new Map((portfolio.repos || []).map((r) => [r.name, r]));

    // -----------------------------------------------------------------------
    // 1. Cinematic Repo Dossier Modal + Live README.md Reader
    // -----------------------------------------------------------------------
    let modalBackdrop = document.getElementById('repo-dossier-backdrop');
    if (!modalBackdrop) {
      modalBackdrop = document.createElement('div');
      modalBackdrop.id = 'repo-dossier-backdrop';
      modalBackdrop.className = 'comm-backdrop';
      modalBackdrop.setAttribute('role', 'dialog');
      modalBackdrop.setAttribute('aria-modal', 'true');
      modalBackdrop.setAttribute('aria-label', 'Depo Teknik Dosyası ve README Okuyucu');
      modalBackdrop.innerHTML = '<div class="comm-modal is-wide" id="repo-dossier-modal"></div>';
      document.body.appendChild(modalBackdrop);

      modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) closeRepoModal();
      });
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalBackdrop.classList.contains('open')) closeRepoModal();
      });
    }

    const modalEl = document.getElementById('repo-dossier-modal');
    const readmeCache = new Map();

    function closeRepoModal() {
      modalBackdrop.classList.remove('open');
    }

    async function loadLiveReadme(repoName) {
      const target = document.getElementById('hq-readme-box');
      if (!target) return;
      if (readmeCache.has(repoName)) {
        target.innerHTML = readmeCache.get(repoName);
        return;
      }
      const baked = bakedContents[repoName];
      if (baked && baked.readme) {
        const html = renderReadmeSafe(baked.readme);
        readmeCache.set(repoName, html);
        target.innerHTML = html;
        return;
      }
      target.innerHTML = '<p class="comm-empty">Depo içeriği siteye çekiliyor…</p>';
      try {
        let raw = '';
        for (const branch of ['main', 'master']) {
          const r = await fetch(`https://raw.githubusercontent.com/bahattinyunus/${encodeURIComponent(repoName)}/${branch}/README.md`);
          if (r.ok) {
            raw = await r.text();
            break;
          }
        }
        if (!raw) {
          const res = await fetch(`https://api.github.com/repos/${arch.handle}/${encodeURIComponent(repoName)}/readme`);
          if (res.ok) {
            const json = await res.json();
            raw = decodeBase64Utf8(json.content || '');
          }
        }
        if (!raw) throw new Error('README bulunamadı');
        const cleaned = raw
          .replace(/<[^>]+>/g, ' ')
          .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
          .trim();
        const html = renderReadmeSafe(cleaned);
        readmeCache.set(repoName, html);
        target.innerHTML = html;
      } catch (_) {
        target.innerHTML = `<p class="comm-empty">Bu deponun README dosyası şu an yüklenemedi; ekstra detay için <a href="https://github.com/${esc(arch.handle)}/${esc(repoName)}" target="_blank" rel="noopener" style="text-decoration:underline;">GitHub kaynağını açabilirsiniz ↗</a>.</p>`;
      }
    }

    function openRepoDossier(repoName) {
      const d = dossiers[repoName];
      const meta = repoMetaByName.get(repoName) || {};
      const baked = bakedContents[repoName] || {};
      const tree = Array.isArray(baked.tree) ? baked.tree : [];
      const url = meta.url || `https://github.com/${arch.handle}/${repoName}`;
      const stars = meta.stars != null ? meta.stars : null;
      const lang = meta.lang || 'GitHub Repository';

      modalEl.innerHTML = `
        <header class="comm-head">
          <div>
            <p class="comm-eyebrow">${esc(arch.handle)} / ${esc(repoName)} · ${esc(lang)}${stars != null ? ` · ★ ${stars}` : ''}</p>
            <h3>${esc(d ? d.subtitle : repoName)}</h3>
          </div>
          <button type="button" class="comm-close" id="hq-modal-close" aria-label="Kapat">&times;</button>
        </header>
        <div class="comm-body">
          ${d && d.motto ? `<blockquote class="hq-modal-motto">${esc(d.motto)}</blockquote>` : ''}
          ${!d && meta.desc ? `<p class="comm-lead">${esc(meta.desc)}</p>` : ''}
          ${
            d && Array.isArray(d.metrics)
              ? `<div class="hq-metric-row">${d.metrics.map((m) => `<span class="hq-metric-pill">${esc(m)}</span>`).join('')}</div>`
              : ''
          }
          ${
            d && Array.isArray(d.highlights)
              ? `
            <div class="hq-dossier-sec">
              <h4>Mimari &amp; İçerik Özeti</h4>
              <ul class="hq-highlights">${d.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
            </div>`
              : ''
          }
          ${
            d && Array.isArray(d.stack)
              ? `<div class="hq-stack-row">${d.stack.map((s) => `<span class="hq-stack-tag">${esc(s)}</span>`).join('')}</div>`
              : ''
          }
          ${
            tree.length
              ? `
            <div class="hq-dossier-sec">
              <h4>Depo Klasör &amp; Dosya Yapısı</h4>
              <div class="hq-stack-row">${tree
                .slice(0, 18)
                .map((it) => `<span class="hq-stack-tag">${it.type === 'dir' ? '📁 ' : '📄 '}${esc(it.name)}</span>`)
                .join('')}</div>
            </div>`
              : ''
          }
          <div class="hq-readme-wrap">
            <div class="hq-readme-head">
              <h4>Tam README.md İçeriği (Site İçi Okuyucu)</h4>
              <a href="${esc(url)}" target="_blank" rel="noopener" class="btn btn-sm">Ekstra Detay: GitHub ↗</a>
            </div>
            <div class="hq-readme-box" id="hq-readme-box">
              <p class="comm-empty">İçerik yükleniyor…</p>
            </div>
          </div>
        </div>
      `;

      modalBackdrop.classList.add('open');
      document.getElementById('hq-modal-close').addEventListener('click', closeRepoModal);
      // Immediately render full README inside the site (no extra click or redirect!)
      loadLiveReadme(repoName);
    }

    window.OPEN_REPO_DOSSIER = openRepoDossier;

    const heroProfileBtn = document.getElementById('btn-hero-profile-readme');
    if (heroProfileBtn) {
      heroProfileBtn.addEventListener('click', () => openRepoDossier('bahattinyunus'));
    }

    // -----------------------------------------------------------------------
    // 2. Mount Fasıl VII (#ecosystem-mount) — Full Architect & Portfolio HQ
    // -----------------------------------------------------------------------
    const mount = document.getElementById('ecosystem-mount');
    if (mount) {
      let activeDomain = 'all';
      const maxCert = Math.max(...arch.certDomains.map((c) => c.count), 1);

      function renderHq() {
        const dossierEntries = Object.entries(dossiers).filter(([, d]) => activeDomain === 'all' || d.domain === activeDomain);

        mount.innerHTML = `
          <!-- Author & Academic Command Card -->
          <div class="uto-card hq-profile-card">
            <div class="hq-profile-top">
              <div>
                <p class="eyebrow">SİSTEM MİMARI &amp; ARAŞTIRMACI · ANKARA</p>
                <h3>${esc(arch.name)}</h3>
                <p class="hq-role">${esc(arch.title)}</p>
                <p class="hq-motto-inline">${esc(arch.motto)}</p>
              </div>
              <div class="hq-social-links">
                <a href="${esc(arch.github)}" target="_blank" rel="noopener" class="btn btn-ink btn-sm">GitHub (${portfolio.profile.public_repos || 428} Repo) ↗</a>
                <a href="${esc(arch.medium)}" target="_blank" rel="noopener" class="btn btn-sm">Medium (200+ Makale) ↗</a>
                <a href="${esc(arch.linkedin)}" target="_blank" rel="noopener" class="btn btn-sm">LinkedIn ↗</a>
              </div>
            </div>

            <div class="hq-edu-grid">
              <div class="hq-subpanel">
                <h4>Akademik Yolculuk &amp; Lisanslar</h4>
                <div class="hq-edu-list">
                  ${arch.education
                    .map(
                      (e) => `
                    <div class="hq-edu-item">
                      <div>
                        <strong>${esc(e.inst)}</strong>
                        <span>${esc(e.track)}</span>
                      </div>
                      <div class="hq-edu-right">
                        <em>${esc(e.period)}</em>
                        <span class="hq-status-tag">${esc(e.status)}</span>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="hq-subpanel">
                <h4>300+ Doğrulanmış Sertifika Dağılımı (BTK · T3 · Bilgeİş · TEI)</h4>
                <div class="hq-cert-bars">
                  ${arch.certDomains
                    .map((c) => {
                      const pct = Math.round((c.count / maxCert) * 100);
                      return `
                        <div class="hq-cert-row">
                          <div class="hq-cert-lbl"><span>${esc(c.label)}</span><strong>${c.count}</strong></div>
                          <div class="hq-cert-track"><i style="width:${pct}%"></i></div>
                        </div>`;
                    })
                    .join('')}
                </div>
              </div>
            </div>
          </div>

          <!-- 6 Core Engineering Domains -->
          <div class="hq-domains-grid">
            ${arch.domains
              .map(
                (dom) => `
              <button type="button" class="hq-domain-card ${activeDomain === dom.id ? 'active' : ''}" data-hq-dom="${esc(dom.id)}">
                <span class="hq-dom-code">${esc(dom.code)}</span>
                <strong>${esc(dom.title)}</strong>
                <p>${esc(dom.summary)}</p>
                <span class="hq-dom-count">${dom.repos.length} Amiral Depo →</span>
              </button>`
              )
              .join('')}
          </div>

          <!-- 24 Deep Repo Dossiers (Synthesized from Live READMEs) -->
          <div class="uto-card hq-dossiers-wrap">
            <div class="hq-dossiers-head">
              <div>
                <p class="eyebrow">CANLI README ANALİZİ · ${Object.keys(dossiers).length} AMİRAL DEPO · ${Object.keys(bakedContents).length} SİTEYE ÇEKİLMİŞ README</p>
                <h3>Mühendislik, Savunma, AI &amp; Kültür Külliyatı</h3>
              </div>
              <div class="hq-dom-filters">
                <button type="button" class="btn btn-sm ${activeDomain === 'all' ? 'btn-ink' : ''}" data-hq-dom="all">Tümü (${Object.keys(dossiers).length})</button>
                ${arch.domains
                  .map(
                    (dom) =>
                      `<button type="button" class="btn btn-sm ${activeDomain === dom.id ? 'btn-ink' : ''}" data-hq-dom="${esc(dom.id)}">${esc(dom.title.split(',')[0].split('&')[0].trim())}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="hq-dossiers-grid">
              ${dossierEntries
                .map(([name, d]) => {
                  const meta = repoMetaByName.get(name) || {};
                  const stars = meta.stars != null ? `★ ${meta.stars}` : '';
                  return `
                    <article class="hq-dossier-card">
                      <div class="hq-dc-top">
                        <span class="hq-dc-name">${esc(name)}</span>
                        <div class="hq-dc-badges">
                          ${bakedContents[name] ? '<span class="hq-dc-baked">Sitede Hazır</span>' : ''}
                          ${stars ? `<span class="uto-gh-star">${esc(stars)}</span>` : ''}
                        </div>
                      </div>
                      <h4 class="hq-dc-sub">${esc(d.subtitle)}</h4>
                      <p class="hq-dc-motto">${esc(d.motto)}</p>
                      <div class="hq-dc-metrics">
                        ${(d.metrics || []).slice(0, 3).map((m) => `<span>${esc(m)}</span>`).join('')}
                      </div>
                      <div class="hq-dc-actions">
                        <button type="button" class="btn btn-sm btn-ink" data-open-dossier="${esc(name)}">İçeriği &amp; README’yi Aç</button>
                      </div>
                    </article>`;
                })
                .join('')}
            </div>
          </div>
        `;

        mount.querySelectorAll('[data-hq-dom]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const next = btn.getAttribute('data-hq-dom');
            activeDomain = activeDomain === next && next !== 'all' ? 'all' : next;
            renderHq();
          });
        });

        mount.querySelectorAll('[data-open-dossier]').forEach((btn) => {
          btn.addEventListener('click', () => openRepoDossier(btn.getAttribute('data-open-dossier')));
        });
      }

      renderHq();
    }

    // -----------------------------------------------------------------------
    // 3. Cross-Link Civilization & Academic Repos inside Fasıl III (#philosophy)
    // -----------------------------------------------------------------------
    const philSec = document.getElementById('philosophy');
    if (philSec && !document.getElementById('hq-philosophy-bridge')) {
      const bridge = document.createElement('div');
      bridge.id = 'hq-philosophy-bridge';
      bridge.className = 'uto-card hq-phil-bridge';
      bridge.innerHTML = `
        <div class="hq-phil-head">
          <div>
            <p class="eyebrow">KARDEŞ KÜLLİYATLAR · DİJİTAL BEŞERÎ BİLİMLER</p>
            <h3>Anadolu Seyahatnamesi’ni Besleyen İki Büyük Depo</h3>
          </div>
          <a href="#ecosystem" data-chapter-link="ecosystem" class="btn btn-sm">Tüm 428 Repo &amp; Külliyat (Fasıl VII) →</a>
        </div>
        <div class="hq-phil-grid">
          <article class="hq-phil-item">
            <span class="hq-dom-code">1069 · YUSUF HAS HACİB · REŞİT RAHMETİ ARAT NEŞRİ</span>
            <h4>Kutadgu Bilig Külliyatı (<code>kutadgu-bilig</code>)</h4>
            <p>6.645 Beyit, 85 Bab, 13 Akademik Monografi ve Adalet Dairesi (Daire-i Adliye) çerçevesiyle devlet aklı, adalet ve hikmet arşivi.</p>
            <div class="hq-dc-actions">
              <button type="button" class="btn btn-sm btn-ink" data-open-dossier="kutadgu-bilig">Site İçinde Oku</button>
            </div>
          </article>
          <article class="hq-phil-item">
            <span class="hq-dom-code">UAOS v5.0-POLYMATH · 133★</span>
            <h4>Evrensel Akademik İşletim Sistemi (<code>university-courses</code>)</h4>
            <p>21 Tematik Fakülte, 374 Akademik Disiplin, 2.618 Modül ve 50 Master Monograf ile 81 İl Halk Kütüphanesi mesailerinin zihinsel karargâhı.</p>
            <div class="hq-dc-actions">
              <button type="button" class="btn btn-sm btn-ink" data-open-dossier="university-courses">Site İçinde Oku</button>
            </div>
          </article>
        </div>
      `;
      philSec.appendChild(bridge);
      bridge.querySelectorAll('[data-open-dossier]').forEach((btn) => {
        btn.addEventListener('click', () => openRepoDossier(btn.getAttribute('data-open-dossier')));
      });
    }
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaArchitectHq = { init };
})();
