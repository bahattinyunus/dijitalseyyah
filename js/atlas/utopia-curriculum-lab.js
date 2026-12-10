/* ==========================================================================
   Dijital Seyyah — Interactive Curriculum & Lab Explorer (v105)
   Synthesized directly from the real module trees & schemas read from:
     - VisionMaster (Modules 00-07)
     - Assembly-Learning-Journey (Sections 00-10)
     - EN50600-Architect-Hub (Levels 1-7 & Zone 1-4 Defense-in-Depth)
     - kutadgu-bilig (4 Allegorical Pillars & Adalet Dairesi)
     - TUBITAK-Projects & BTK Courses (4001-1512 + Python/C++/Deepfake)
   Mounts inside #ecosystem-mount right after the 6 Engineering Domains.
   ========================================================================== */
(function () {
  'use strict';

  const TRACKS = [
    {
      id: 'vision',
      repo: 'VisionMaster',
      label: 'VisionMaster v3.0',
      eyebrow: '8 MODÜL · 19 NOTEBOOK · 8 ÇALIŞIR PROJE',
      title: 'Fotonlardan 3D Uzaya & Yapay Zekâya Bilgisayarlı Görü Boru Hattı',
      items: [
        { code: 'M00', name: 'Kamera & Optik Fiziği', detail: 'Pinhole projeksiyon, Bayer RGGB CFA, CMOS, RAW→RGB ISP, HDR, MTF50 keskinlik' },
        { code: 'M01–02', name: 'Temeller & Frekans Filtreleri', detail: 'RGB/HSV/LAB, CLAHE, Gamma LUT, Konvolüsyon, Gabor, Bilateral, DFT Notch' },
        { code: 'M03–04', name: 'Öznitelik & Morfoloji', detail: 'Sobel, Canny, Shi-Tomasi, ORB/SIFT, Hough, Niblack, Watershed, GrabCut' },
        { code: 'M05', name: 'AI Forge (Nesne Tespiti)', detail: 'Haar Cascade, HOG+SVM, OpenCV DNN, YOLO & Non-Maximum Suppression (NMS)' },
        { code: 'M06', name: '3D Stereo & Hareket Takibi', detail: 'Homografi, Stereo SGBM derinlik (Z=fB/d), PnP, Farneback Optik Akış, Kalman' },
        { code: 'M07', name: 'Kalite & Sıkıştırma Metrikleri', detail: 'MSE, PSNR, SSIM, IoU/Dice, Precision-Recall / mAP ve 8×8 DCT sıkıştırma' }
      ]
    },
    {
      id: 'assembly',
      repo: 'Assembly-Learning-Journey',
      label: 'x86-64 Assembly',
      eyebrow: '11 BÖLÜM · 20+ .ASM DOSYASI · NASM & OS DEV',
      title: 'CPU Register’larından 16-Bit BIOS Bootloader’a Düşük Seviye Yolculuk',
      items: [
        { code: '00–01', name: 'Register & Veri Tipleri', detail: 'RAX..RBP yazmaçları, Intel NASM syntax, DB/DW/DD/DQ ve .data/.bss bölümleri' },
        { code: '02–03', name: 'Kontrol Akışı & Prosedürler', detail: 'CMP/TEST flag’leri, şartlı atlamalar, ABI stack frame ve rekürsif çağrılar' },
        { code: '04–05', name: 'Bellek & Linux Syscall ABI', detail: 'Adresleme modları, LEA, Linux çekirdek sistem çağrıları ve I/O yönetimi' },
        { code: '06–07', name: 'Optimizasyon & Projeler', detail: 'Loop unrolling, branchless CMOV optimizasyonu, string kütüphanesi & hesap makinesi' },
        { code: '08–09', name: 'FPU, SIMD & Inline C/Asm', detail: 'SSE2, AVX vektör komutları, GCC extended inline assembly ve RDTSC sayaçları' },
        { code: '10', name: 'OS Dev Giriş (Bootloader)', detail: '16-bit BIOS kesmeleriyle çalışan gerçek boot.asm önyükleyici çekirdeği' }
      ]
    },
    {
      id: 'en50600',
      repo: 'EN50600-Architect-Hub',
      label: 'EN 50600 Veri Merkezi',
      eyebrow: 'CENELEC EN 50600 · 7 SEVİYE · DEFENSE-IN-DEPTH',
      title: 'Soğan Kabuğu Güvenlik Modeli ve 7 Katmanlı Veri Merkezi Mimarisi',
      items: [
        { code: 'L1', name: 'Stratejik Hazırlık (EN 50600-1)', detail: 'Business Risk Analysis (BRA), kritiklik ve Class 1–4 Availability sınıfları' },
        { code: 'L2', name: 'Yapısal Mimari (EN 50600-2-1)', detail: 'Saha seçimi, jeolojik/EM risk analizi, room-in-room ve yangın kompartmanları' },
        { code: 'L3–4', name: 'Güç & İklimlendirme (2-2 / 2-3)', detail: 'Enerji sürekliliği, PUE/REF optimizasyonu ve hassas termal kontrol' },
        { code: 'L5–6', name: 'Altyapı & Operasyon (2-4 / 3-1)', detail: 'Fiziksel güvenlik, kesintisiz bağlantı ve yaşam döngüsü yönetimi' },
        { code: 'Z1–2', name: 'Zone 1–2 (Çevre & Bina)', detail: 'Anti-ram bariyerler, termal kameralar, biyometrik Man-trap ve X-Ray kontrolü' },
        { code: 'Z3–4', name: 'Zone 3–4 (Data Hall & Faraday)', detail: 'Sunucu odası izolasyonu, HSM cihazları ve Faraday kafesli Safe Room çekirdeği' }
      ]
    },
    {
      id: 'kutadgu',
      repo: 'kutadgu-bilig',
      label: 'Kutadgu Bilig',
      eyebrow: '1069–1070 · 6.645 BEYİT · 85 BAB · 13 MONOGRAFİ',
      title: 'Yusuf Has Hacib’in Dört Alegorik Sütunu & Adalet Dairesi Mimarisi',
      items: [
        { code: 'Sütun 1', name: 'Kün Togdı — Adalet & Kanun (Törü)', detail: 'Güneş gibi doğan, herkese eşit ışık veren sarsılmaz devlet hukuku ve adalet' },
        { code: 'Sütun 2', name: 'Ay Toldı — Devlet & İkbal (Kut)', detail: 'Dolunay gibi büyüyen ve sorumlulukla dengelenen siyasi ikbal ve saadet' },
        { code: 'Sütun 3', name: 'Ögdülmiş — Akıl & Hikmet (Ukuş/Bilig)', detail: 'Bilgiyi devlet idaresine, liyakate ve stratejik karar almaya dönüştüren bilgelik' },
        { code: 'Sütun 4', name: 'Odgurmış — Akıbet & Kanaat', detail: 'Gücü içsel ölçü, ahlâk ve manevi dengeyle sınırlayan bilge vicdan sesi' },
        { code: 'Bab 38', name: 'Adalet Dairesi (Beyit 2057–2058)', detail: 'Memleket ↔ Ordu ↔ Hazine ↔ Halkın Refahı ↔ Doğru Kanun (Törü) kapalı çevrimi' },
        { code: 'Neşir', name: 'Karahanlıca & Günümüz Külliyatı', detail: 'Reşit Rahmeti Arat eleştirel neşrinden 70 Karahanlıca beyit ve 245 tematik antoloji' }
      ]
    },
    {
      id: 'academy',
      repo: 'TUBITAK-Projects',
      label: 'TÜBİTAK & BTK',
      eyebrow: '4001–1512 BİGG · BTK TRABZON ATÖLYESİ · 300+ SERTİFİKA',
      title: 'Bilimsel Araştırma Şablonları, BTK Müfredatları ve Güvenli AI Atölyesi',
      items: [
        { code: '2209/1001', name: 'TÜBİTAK Araştırma Şablonları', detail: '4001, 4004, 2209-A/B, 3501, 1001 ve 1512 BİGG öneri & bütçe şablonları' },
        { code: 'Python', name: 'BTK Python Projeleri (106★)', detail: '9 modüllük OOP, dosya/JSON, NumPy, Pandas, Matplotlib & API geliştirme arşivi' },
        { code: 'C++', name: 'BTK C++ & wxWidgets (95★)', detail: '22+ modülde pointer, bellek yönetimi, kalıtım, çok biçimlilik ve GUI projeleri' },
        { code: 'Trabzon', name: 'Multimedya Güvenliğinde AI', detail: 'BTK Trabzon Atölyesi: CNN/ViT/MesoNet Deepfake tespiti, GAN & dijital filigranlama' },
        { code: 'Etik', name: 'AI Etik & Denetim Rehberi', detail: 'EU AI Act, KVKK, GDPR, Fairness 360 ve açıklanabilir yapay zekâ uyumluluğu' },
        { code: 'SDLC', name: 'Geliştirme Araçları (96★)', detail: 'Git, Docker, Kubernetes, CI/CD, GenAI ve prompt mühendisliği laboratuvarları' }
      ]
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

  function init() {
    const ecoMount = document.getElementById('ecosystem-mount');
    if (!ecoMount || document.getElementById('uto-curriculum-lab')) return;

    // Insert cleanly inside #ecosystem right after #ecosystem-mount
    const lab = document.createElement('div');
    lab.id = 'uto-curriculum-lab';
    lab.className = 'uto-card uto-lab-card';
    ecoMount.insertAdjacentElement('afterend', lab);

    let activeTrackId = 'vision';

    function render() {
      const tr = TRACKS.find((t) => t.id === activeTrackId) || TRACKS[0];
      lab.innerHTML = `
        <div class="uto-lab-head">
          <div>
            <p class="eyebrow">${esc(tr.eyebrow)}</p>
            <h3>Müfredat &amp; Mimari Laboratuvarı</h3>
            <p class="uto-lab-sub">${esc(tr.title)}</p>
          </div>
          <div class="uto-lab-actions">
            <button type="button" class="btn btn-ink btn-sm" id="uto-lab-open-readme">Tam README’yi Site İçinde Oku →</button>
          </div>
        </div>

        <div class="uto-lab-tabs" role="tablist" aria-label="Müfredat İzlekleri">
          ${TRACKS.map(
            (t) =>
              `<button type="button" role="tab" class="uto-lab-tab ${t.id === activeTrackId ? 'active' : ''}" data-lab-track="${esc(t.id)}" aria-selected="${t.id === activeTrackId}">${esc(t.label)}</button>`
          ).join('')}
        </div>

        <div class="uto-lab-grid">
          ${tr.items
            .map(
              (it) => `
            <article class="uto-lab-item">
              <span class="uto-lab-code">${esc(it.code)}</span>
              <strong>${esc(it.name)}</strong>
              <p>${esc(it.detail)}</p>
            </article>`
            )
            .join('')}
        </div>
      `;

      lab.querySelectorAll('[data-lab-track]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTrackId = btn.getAttribute('data-lab-track');
          render();
        });
      });

      document.getElementById('uto-lab-open-readme').addEventListener('click', () => {
        if (typeof window.OPEN_REPO_DOSSIER === 'function') {
          window.OPEN_REPO_DOSSIER(tr.repo);
        }
      });
    }

    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaCurriculum = { init };
})();
