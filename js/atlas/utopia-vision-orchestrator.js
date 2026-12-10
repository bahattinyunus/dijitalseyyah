/* ==========================================================================
   Dijital Seyyah — Unified Vision Orchestrator (v103)
   Transforms the landing screen into a 4-pillar command portal uniting:
     1. Dijital Seyyah (81 İl, 86 Anıt, 81 Kütüphane)
     2. Deep-Tech & AI (428 GitHub Repos: VisionMaster, ARAT OMEGA, DUG, PoseidonEye)
     3. Academy & UAOS (ODTÜ, Hacettepe, KTÜ, TEI, 300+ Certs, 374 Disciplines)
     4. Civilization & Philosophy (Kutadgu Bilig, Sefer Der Vatan)
   plus the Silicon-to-Orbit Engineering Spectrum bar.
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

  function init(api) {
    const mount = document.getElementById('vision-orchestrator-mount');
    if (!mount) return;

    const visitedCount =
      api && api.state && Array.isArray(api.state.list)
        ? api.state.list.filter((p) => p.visited).length
        : 39;

    const pillars = [
      {
        code: '01 · ANADOLU ATLASI',
        title: 'Dijital Seyyah (81 İl)',
        desc: `${visitedCount}/81 gezilmiş il, 86 anıt, 81 İl Halk Kütüphanesi ve 2-Opt sefer rotası.`,
        actionLabel: 'Haritaya İn',
        actionType: 'scroll',
        target: '.map-stage-card'
      },
      {
        code: '02 · DERİN TEKNOLOJİ',
        title: '428 Açık Kaynak Repo',
        desc: 'ARAT OMEGA, DUG İHA Sürüsü, VisionMaster, PoseidonEye ve CENELEC EN 50600.',
        actionLabel: 'Fasıl II · Külliyat →',
        actionType: 'chapter',
        target: 'ecosystem'
      },
      {
        code: '03 · AKADEMİ & BİLGİ OS',
        title: 'UAOS & 300+ Sertifika',
        desc: 'ODTÜ, Hacettepe, KTÜ, TEI Havacılık Motorları, 374 Disiplin ve 2.618 Modül.',
        actionLabel: 'UAOS Dosyası →',
        actionType: 'dossier',
        target: 'university-courses'
      },
      {
        code: '04 · MEDENİYET & İRFAN',
        title: 'Kutadgu Bilig & Tefekkür',
        desc: '1069 Karahanlı siyasetnamesi (6.645 Beyit), Adalet Dairesi ve Anadolu hikmetleri.',
        actionLabel: 'Fasıl IV · İrfan →',
        actionType: 'chapter',
        target: 'philosophy'
      }
    ];

    const spectrum = [
      { stage: '01 · Silikon & BIOS', tech: 'x86-64 NASM · Verilog · RISC-V', repo: 'Assembly-Learning-Journey' },
      { stage: '02 · Edge AI & Görü', tech: 'CMOS/ISP · YOLO · Stereo · LSTM', repo: 'VisionMaster' },
      { stage: '03 · Harp, İHA & Uzay', tech: 'Cognitive EW · ROS2 Mesh · TUA', repo: 'arat_elektronik_harp' },
      { stage: '04 · Siber & Veri Merkezi', tech: 'eBPF · Kyber-1024 · EN 50600', repo: 'EN50600-Architect-Hub' },
      { stage: '05 · Kültür & Devlet Aklı', tech: 'Kutadgu Bilig · 81 İl · UAOS', repo: 'kutadgu-bilig' }
    ];

    mount.innerHTML = `
      <div class="uto-vision-wrap" aria-label="Bütünsel Vizyon ve Külliyat Portalı">
        <div class="uto-pillars-grid">
          ${pillars
            .map(
              (p) => `
            <button type="button" class="uto-pillar-card" data-vis-type="${esc(p.actionType)}" data-vis-target="${esc(p.target)}">
              <span class="uto-pillar-code">${esc(p.code)}</span>
              <strong>${esc(p.title)}</strong>
              <p>${esc(p.desc)}</p>
              <span class="uto-pillar-cta">${esc(p.actionLabel)}</span>
            </button>`
            )
            .join('')}
        </div>

        <div class="uto-spectrum-bar" aria-label="Silikondan Yörüngeye Mühendislik Spektrumu">
          <span class="uto-spec-label">SİLİKONDAN YÖRÜNGEYE MİMARİ HAT:</span>
          <div class="uto-spec-steps">
            ${spectrum
              .map(
                (s) => `
              <button type="button" class="uto-spec-pill" data-spec-repo="${esc(s.repo)}" title="${esc(s.repo)} dosyasını aç">
                <strong>${esc(s.stage)}</strong>
                <span>${esc(s.tech)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-vis-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.getAttribute('data-vis-type');
        const target = btn.getAttribute('data-vis-target');
        if (t === 'chapter' && api && typeof api.goChapter === 'function') {
          api.goChapter(target);
        } else if (t === 'dossier' && typeof window.OPEN_REPO_DOSSIER === 'function') {
          window.OPEN_REPO_DOSSIER(target);
        } else if (t === 'scroll') {
          const el = document.querySelector(target);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    mount.querySelectorAll('[data-spec-repo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const repoName = btn.getAttribute('data-spec-repo');
        if (typeof window.OPEN_REPO_DOSSIER === 'function') {
          window.OPEN_REPO_DOSSIER(repoName);
        } else if (api && typeof api.goChapter === 'function') {
          api.goChapter('ecosystem');
        }
      });
    });
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaVision = { init };
})();
