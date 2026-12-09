/* ==========================================================================
   Dijital Seyyah — Ontolojik Mukaddime & Hikmetler Şeridi (v79)
   Renders a serene, museum-grade 3-card ontological quote triptych directly
   on the initial landing screen (Fasıl I · Atlas), exploring Being (Varlık),
   Place (Mekân), and Journey (Yol & Zaman) across Anatolian & world thought.
   ========================================================================== */
(function () {
  'use strict';

  const SETS = [
    [
      {
        axis: 'VARLIK · ONTOLOJİ',
        quote: '“Varlık baştan başa bir seferdir; durağanlık yokluğa, hareket ise hakikate meyleder. Her nefes, insanın kendi hakikatine doğru attığı yeni bir adımdır.”',
        author: 'Muhyiddin İbnü’l-Arabî',
        source: 'Kitâbü’l-İsfâr (Seferlerin Sırrı)'
      },
      {
        axis: 'MEKÂN · POETİKA',
        quote: '“Mekân yalnızca haritada ölçülen bir koordinat değildir; hafıza, sükûnet ve tefekkürle yeniden kurulan canlı bir varlık sahasıdır.”',
        author: 'Gaston Bachelard',
        source: 'Mekânın Poetikası'
      },
      {
        axis: 'ZAMAN · ŞEHİR',
        quote: '“Değişerek devam etmek, devam ederek değişmek... Bir şehri anlamak, taşın hafızasında kendi zamanını dinlemektir.”',
        author: 'Ahmet Hamdi Tanpınar',
        source: 'Beş Şehir'
      }
    ],
    [
      {
        axis: 'VARLIK · HİKMET',
        quote: '“İlim ilim bilmektir, ilim kendin bilmektir; sen kendini bilmezsin, ya nice okumaktır.”',
        author: 'Yunus Emre',
        source: 'Divân · Anadolu İrfanı'
      },
      {
        axis: 'COĞRAFYA · UMRAN',
        quote: '“Coğrafya ve iklim, insanın yalnızca bastığı zemini değil; mizacını, dilini, mimarisini ve medeniyet ufkunu da dokur.”',
        author: 'İbn Haldûn',
        source: 'Mukaddime · Umran İlmi'
      },
      {
        axis: 'SEFER · ŞAHİTLİK',
        quote: '“Aradığın Sîmurg, yedi vadiyi aştığında kendi kalbinin aynasında bulacağın hakikattir.”',
        author: 'Ferîdüddin Attâr',
        source: 'Mantıku’t-Tayr'
      }
    ],
    [
      {
        axis: 'MESKEN · VAROLUŞ',
        quote: '“İnsanın yeryüzünde hakiki anlamda mesken tutması, toprağa hükmetmek değil; onu koruyan ve dinleyen bir şahitlik kurmaktır.”',
        author: 'Martin Heidegger',
        source: 'İnşa Etmek, İskân Etmek, Düşünmek'
      },
      {
        axis: 'YOL · ARINMA',
        quote: '“Yolculuk, insanın alışkanlık perdelerini aralayıp varlığı ilk defa görüyormuşçasına hayretle okumasıdır.”',
        author: 'İmam Gazzâlî',
        source: 'İhyâü Ulûmi’d-Dîn · Sefer Adabı'
      },
      {
        axis: 'ANADOLU · AHLÂK',
        quote: '“Anadolu, taşından toprağına kadar bir ahlâk, sabır ve merhamet coğrafyasıdır.”',
        author: 'Nurettin Topçu',
        source: 'Yarınki Türkiye'
      }
    ]
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function init(api) {
    const mount = document.getElementById('ontology-prologue-mount');
    if (!mount) return;

    let setIdx = 0;

    function render() {
      const items = SETS[setIdx];
      mount.innerHTML = `
        <div class="onto-prologue" aria-label="Ontolojik Mukaddime ve Felsefi Alıntılar">
          <div class="onto-head">
            <div>
              <span class="onto-eyebrow">ONTOLOJİK MUKADDİME · VARLIK, MEKÂN VE YOL (${setIdx + 1}/${SETS.length})</span>
            </div>
            <div class="onto-actions">
              <button type="button" class="btn btn-sm" id="btn-onto-cycle">Yeni Hikmetler ↻</button>
              <button type="button" class="btn btn-sm" id="btn-onto-more">İrfan &amp; Felsefe Faslı →</button>
            </div>
          </div>
          <div class="onto-grid">
            ${items.map((it) => `
              <figure class="onto-card">
                <div class="onto-axis">${esc(it.axis)}</div>
                <blockquote>${esc(it.quote)}</blockquote>
                <figcaption>
                  <strong>${esc(it.author)}</strong>
                  <span>${esc(it.source)}</span>
                </figcaption>
              </figure>
            `).join('')}
          </div>
        </div>
      `;

      const btnCycle = document.getElementById('btn-onto-cycle');
      if (btnCycle) {
        btnCycle.addEventListener('click', () => {
          setIdx = (setIdx + 1) % SETS.length;
          render();
        });
      }

      const btnMore = document.getElementById('btn-onto-more');
      if (btnMore) {
        btnMore.addEventListener('click', () => {
          if (api && typeof api.goChapter === 'function') {
            api.goChapter('philosophy');
          } else {
            window.location.hash = '#philosophy';
          }
        });
      }
    }

    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.ontologyPrologue = { init };
})();
