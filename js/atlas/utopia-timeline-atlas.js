/* ==========================================================================
   Dijital Seyyah — 10.000 Yıllık Anadolu Medeniyet Katmanları (Fasıl III)
   Interactive archival stratigraphy timeline mounted at the bottom of
   #philosophy, connecting 7 Anatolian civilization strata to province dossiers.
   ========================================================================== */
(function () {
  'use strict';

  const ERAS = [
    {
      id: 'neolithic',
      numeral: 'I',
      shortDate: 'MÖ 9600',
      span: 'MÖ 9600 — MÖ 5500',
      title: 'Neolitik & Göbeklitepe (MÖ 9600)',
      kicker: 'KATMAN I · İNSANLIK TARİHİNİN ŞAFAĞI',
      summary:
        'Yukarı Mezopotamya ile Orta Anadolu’nun bereketli eşiklerinde avcı-toplayıcı toplulukların ilk kez yerleşik düzene, tarıma ve anıtsal kutsal mekân inşasına geçtiği kurucu dönem. Taşın yalnızca barınak değil, kozmolojik bir hafıza taşıyıcısına dönüştüğü bu çağ; Göbeklitepe, Karahantepe, Körtik Tepe, Çatalhöyük ve Aşıklı Höyük kazılarıyla uygarlık tarihini yeniden yazmıştır.',
      archLegacy:
        'T biçimli kireçtaşı dikilitaşlar (steler), dairesel kutsal yapılar, kerpiç bitişik nizam kent dokusu ve damdan girilen Çatalhöyük evleri ile ilk düzenli mekân kurgusu.',
      philLegacy:
        'İnsanın doğayla kurduğu ilk simgesel anlaşma: ölüm, bereket ve gökyüzü döngülerini taş kabartmalarla ölümsüzleştiren kolektif ritüel ve ortak bellek bilinci.',
      provinces: ['Şanlıurfa', 'Diyarbakır', 'Konya', 'Aksaray']
    },
    {
      id: 'hittite-urartu',
      numeral: 'II',
      shortDate: 'MÖ 1650',
      span: 'MÖ 1650 — MÖ 600',
      title: 'Hitit & Urartu (MÖ 1650)',
      kicker: 'KATMAN II · TUNÇ VE DEMİR ÇAĞI DEVLET AKLI',
      summary:
        'Kızılırmak kavsinde teşekkül eden Hitit İmparatorluğu ile Van Gölü havzasının yüksek yaylalarında yükselen Urartu Krallığı, Anadolu’da yazılı hukuk, diplomasi ve mühendislik geleneğinin temelini atmıştır. Hattuşa’nın çivi yazılı tablet arşivleri ve Tuşpa’nın sulama kanalları, Anadolu’nun ilk merkezi devlet hafızasını temsil eder.',
      archLegacy:
        'Kiklopik sur sistemleri, Yazılıkaya açık hava tapınağı, Aslantepe ve Kültepe saray kompleksleri ile Urartu kaya kaleleri ve Şamram sulama kanalı.',
      philLegacy:
        'Kadeş Antlaşması’yla somutlaşan diplomasi ve ahde vefa kültürü; “Bin Tanrılı İl” tasavvuru içinde farklı inanç ve dilleri bir arada tutan erken çoğulculuk.',
      provinces: ['Çorum', 'Van', 'Yozgat', 'Kayseri', 'Ankara']
    },
    {
      id: 'ionia-lydia-lycia',
      numeral: 'III',
      shortDate: 'MÖ 700',
      span: 'MÖ 700 — MÖ 133',
      title: 'İyonya, Lidya & Likya (MÖ 700)',
      kicker: 'KATMAN III · DOĞA FELSEFESİ VE LİMAN POLİSLERİ',
      summary:
        'Ege ve Akdeniz kıyılarındaki İyonya, Lidya ve Likya kentleri; mitostan logosa geçişin, bilimsel düşüncenin, sikke ekonomisinin ve federatif kent meclislerinin doğduğu sahadır. Milet’ten Efes’e, Sardes’ten Patara’ya uzanan bu kıyı uygarlığı, insan aklının evreni ölçme cesaretini Anadolu toprağında filizlendirmiştir.',
      archLegacy:
        'İyon düzeni tapınaklar, Celsus Kütüphanesi ve antik tiyatrolar, Patara Meclis Binası, Likya kaya mezarları ile Kral Yolu ticaret şebekesi.',
      philLegacy:
        'Thales, Anaksimandros ve Herakleitos’un arkhe arayışı; değişim ve ölçü (logos) fikri, sikke ile standartlaşan mübadele düzeni ve erken temsilî meclis geleneği.',
      provinces: ['İzmir', 'Aydın', 'Manisa', 'Muğla', 'Antalya']
    },
    {
      id: 'rome-byzantium',
      numeral: 'IV',
      shortDate: 'MS 330',
      span: 'MS 330 — 1071',
      title: 'Roma & Bizans (MS 330)',
      kicker: 'KATMAN IV · İMPARATORLUK YOL AĞI VE KONSEYLER ÇAĞI',
      summary:
        'Konstantinopolis’in MS 330’da imparatorluk başkenti ilân edilmesiyle Anadolu, Akdeniz dünyasının idarî, hukukî ve teolojik merkezine dönüşmüştür. İznik ve Kadıköy konsillerinden Kapadokya ve Sümela manastır yaşamına, Antakya’dan Hierapolis’e uzanan birikim, kentsel altyapı ile metafizik tefekkürü birleştirmiştir.',
      archLegacy:
        'Ayasofya’nın pandantifli kubbe devrimi, su kemerleri, sarnıçlar, İznik surları ve kiliseleri, Hierapolis hamam-bazilikaları ve Trabzon Sümela kaya manastırı.',
      philLegacy:
        'Roma hukuku (Corpus Juris Civilis) düzeni, konsil tartışmalarıyla biçimlenen teolojik yöntem ve Antakya ile İstanbul okullarında gelişen Doğu-Batı ilim sentezi.',
      provinces: ['İstanbul', 'Bursa', 'İznik/Bursa', 'Denizli', 'Hatay', 'Trabzon']
    },
    {
      id: 'seljuk-beyliks',
      numeral: 'V',
      shortDate: '1071',
      span: '1071 — 1299',
      title: 'Selçuklu & Beylikler (1071)',
      kicker: 'KATMAN V · ANADOLU İRFANI, AHİLİK VE KERVANSARAY YOLU',
      summary:
        'Malazgirt sonrası Anadolu’yu imar eden Türkiye Selçukluları ve Anadolu Beylikleri, bozkırdan şehre uzanan ticaret hatlarını hanlar, şifahaneler ve medreselerle donatmıştır. Konya, Sivas, Erzurum ve Mardin gibi merkezlerde taş işçiliği ile tasavvuf edebiyatı tarihsel bir olgunluğa erişmiştir.',
      archLegacy:
        'Sultan Hanları ve kervansaray ağı, Divriği Ulu Camii ve Darüşşifası, Çifte Minareli Medrese, Gök Medrese, İnce Minareli Medrese ve Artuklu taş avluları.',
      philLegacy:
        'Mevlânâ, Yunus Emre ve Hacı Bektaş-ı Velî’nin gönül dili; Ahi Evran’ın üretim ve ticaret ahlâkını esas alan fütüvvet teşkilatı.',
      provinces: ['Konya', 'Sivas', 'Erzurum', 'Kayseri', 'Mardin', 'Kastamonu']
    },
    {
      id: 'ottoman',
      numeral: 'VI',
      shortDate: '1299',
      span: '1299 — 1922',
      title: 'Osmanlı Medeniyeti (1299)',
      kicker: 'KATMAN VI · KÜLLİYE DÜZENİ VE VAKIF ŞEHİRCİLİĞİ',
      summary:
        'Söğüt ve Bilecik’te başlayan yürüyüşün Bursa, Edirne ve İstanbul başkentlikleriyle cihanşümul bir nizama dönüştüğü altı asırlık dönem. Camii merkeze alan, etrafını medrese, kütüphane, imaret ve şifahaneyle ören vakıf külliyeleri; Anadolu taşrasını Amasya’dan Tokat’a uzanan bir ilim ve zanaat ağıyla birbirine bağlamıştır.',
      archLegacy:
        'Bursa Ulu Camii’nden Edirne Selimiye’ye uzanan Mimar Sinan kubbe mühendisliği, Süleymaniye Külliyesi, Söğüt-Bilecik erken dönem yapıları ve Tokat-Amasya hanları.',
      philLegacy:
        'Şeyh Edebali’nin “İnsanı yaşat ki devlet yaşasın” düsturu; vakıf medeniyeti, Evliya Çelebi’nin seyahat hafızası ve milletler arası birlikte yaşama hukuku.',
      provinces: ['Bilecik', 'Bursa', 'Edirne', 'İstanbul', 'Amasya', 'Tokat']
    },
    {
      id: 'republic',
      numeral: 'VII',
      shortDate: '1923',
      span: '1923 — GÜNÜMÜZ',
      title: 'Cumhuriyet & Modern Anadolu (1923)',
      kicker: 'KATMAN VII · MİLLÎ İRADE, ÇAĞDAŞ İMAR VE BİLİM YÜRÜYÜŞÜ',
      summary:
        'Samsun’da yakılan bağımsızlık meşalesinin Erzurum ve Sivas kongreleriyle millet iradesine dönüştüğü, Ankara’nın modern bir başkent olarak planlandığı yeniden doğuş dönemi. Halkevleri, köy enstitüleri, demiryolu ağları ve Anadolu’nun dört bir yanına yayılan üniversite-kütüphane hamlesi bu katmanın omurgasını oluşturur.',
      archLegacy:
        'Anıtkabir ve Birinci-İkinci Ulusal Mimarlık akımı, Ankara’nın Jansen planlı modern kent kurgusu, Eskişehir Porsuk ve demiryolu yerleşkeleri, Cumhuriyet müzeleri.',
      philLegacy:
        'Egemenliğin kayıtsız şartsız millete devri; “Hayatta en hakiki mürşit ilimdir” ilkesiyle Anadolu’nun her iline yayılan akıl, eğitim ve yurttaşlık bilinci.',
      provinces: ['Ankara', 'Samsun', 'Erzurum', 'Sivas', 'İzmir', 'Eskişehir']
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

  function normTr(str) {
    return String(str || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/i\u0307/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }

  function resolveProvince(label, list) {
    if (!Array.isArray(list) || !list.length) return null;
    const raw = String(label || '').trim();
    const candidates = [raw];
    if (raw.includes('/')) {
      const parts = raw.split('/').map((s) => s.trim()).filter(Boolean);
      parts.slice().reverse().forEach((p) => candidates.push(p));
    }

    for (let i = 0; i < candidates.length; i += 1) {
      const target = normTr(candidates[i]);
      if (!target) continue;
      const found = list.find((p) => normTr(p.name) === target || normTr(p.key) === target);
      if (found) return found;
    }
    return null;
  }

  function ensureStyles() {
    if (document.getElementById('uto-timeline-styles')) return;
    const style = document.createElement('style');
    style.id = 'uto-timeline-styles';
    style.textContent = `
      .uto-card {
        margin-top: 28px;
        padding: 28px 30px;
        border: 1px solid var(--line);
        border-top: 3px solid var(--gold);
        border-radius: 8px;
        background: var(--surface);
        color: var(--ink);
        box-shadow: 0 4px 20px rgba(20, 20, 20, 0.04);
      }

      .uto-era-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding-bottom: 18px;
        border-bottom: 1px solid var(--line);
      }

      .uto-era-eyebrow {
        font-family: var(--sans);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--red);
        margin: 0 0 6px;
      }

      .uto-era-title {
        font-family: var(--serif);
        font-size: clamp(1.35rem, 2.2vw, 1.75rem);
        font-weight: 600;
        line-height: 1.2;
        color: var(--ink);
        margin: 0 0 6px;
      }

      .uto-era-sub {
        font-family: var(--sans);
        font-size: 0.9rem;
        line-height: 1.55;
        color: var(--muted);
        max-width: 68ch;
        margin: 0;
      }

      .uto-era-scale {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--paper-warm);
        font-family: var(--sans);
        font-size: 0.75rem;
        font-weight: 600;
        letter-spacing: 0.04em;
        color: var(--ink-soft);
        white-space: nowrap;
      }

      .uto-era-tabs {
        display: grid;
        grid-template-columns: repeat(7, minmax(128px, 1fr));
        gap: 8px;
        margin: 20px 0 22px;
        overflow-x: auto;
        padding-bottom: 4px;
      }

      .uto-era-tab {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 5px;
        padding: 11px 12px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--paper);
        color: var(--ink-soft);
        text-align: left;
        cursor: pointer;
        font-family: var(--sans);
        transition: border-color 0.18s ease, background-color 0.18s ease, color 0.18s ease, transform 0.15s ease;
      }

      .uto-era-tab:hover {
        border-color: var(--line-strong);
        background: var(--paper-warm);
        color: var(--ink);
      }

      .uto-era-tab:focus-visible {
        outline: 2px solid var(--gold);
        outline-offset: 2px;
      }

      .uto-era-tab.is-active {
        border-color: var(--red);
        background: var(--paper-warm);
        color: var(--ink);
        box-shadow: inset 0 2px 0 var(--red);
      }

      .uto-era-tab-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        gap: 6px;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--muted);
      }

      .uto-era-tab.is-active .uto-era-tab-meta {
        color: var(--red);
      }

      .uto-era-tab-name {
        font-family: var(--serif);
        font-size: 0.88rem;
        font-weight: 600;
        line-height: 1.28;
        color: inherit;
      }

      .uto-era-panel {
        padding: 22px 24px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--paper-warm);
      }

      .uto-era-kicker {
        font-family: var(--sans);
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--gold);
        margin: 0 0 6px;
      }

      .uto-era-heading-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }

      .uto-era-heading {
        font-family: var(--serif);
        font-size: clamp(1.25rem, 2vw, 1.55rem);
        font-weight: 600;
        color: var(--ink);
        margin: 0;
      }

      .uto-era-span {
        font-family: var(--sans);
        font-size: 0.76rem;
        font-weight: 600;
        letter-spacing: 0.06em;
        color: var(--muted);
        padding: 3px 9px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
      }

      .uto-era-summary {
        font-family: var(--sans);
        font-size: 0.94rem;
        line-height: 1.68;
        color: var(--ink-soft);
        margin: 0 0 18px;
      }

      .uto-era-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 20px;
      }

      .uto-era-legacy-box {
        padding: 15px 16px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--surface);
      }

      .uto-era-legacy-label {
        font-family: var(--sans);
        font-size: 0.69rem;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--muted);
        margin: 0 0 7px;
      }

      .uto-era-legacy-text {
        font-family: var(--sans);
        font-size: 0.88rem;
        line-height: 1.58;
        color: var(--ink-soft);
        margin: 0;
      }

      .uto-era-provinces {
        padding-top: 16px;
        border-top: 1px solid var(--line);
      }

      .uto-era-prov-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }

      .uto-era-prov-title {
        font-family: var(--sans);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--ink-soft);
        margin: 0;
      }

      .uto-era-prov-hint {
        font-family: var(--sans);
        font-size: 0.76rem;
        color: var(--muted);
      }

      .uto-era-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 9px;
      }

      .uto-era-chip {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 12px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        color: var(--ink);
        font-family: var(--sans);
        font-size: 0.84rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.14s ease;
      }

      .uto-era-chip:hover:not(:disabled) {
        border-color: var(--red);
        background: var(--paper);
        transform: translateY(-1px);
      }

      .uto-era-chip:focus-visible {
        outline: 2px solid var(--gold);
        outline-offset: 2px;
      }

      .uto-era-chip:disabled {
        opacity: 0.6;
        cursor: default;
      }

      .uto-era-chip-plate {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        padding: 1px 6px;
        border-radius: 999px;
        background: var(--paper-warm);
        border: 1px solid var(--line);
        font-size: 0.72rem;
        font-weight: 700;
        color: var(--muted);
      }

      .uto-era-chip.is-visited {
        border-color: var(--green);
      }

      .uto-era-chip-status {
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--green);
      }

      .uto-era-chip-arrow {
        font-size: 0.8rem;
        color: var(--muted);
      }

      .uto-era-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-top: 16px;
        padding-top: 14px;
        border-top: 1px solid var(--line);
        flex-wrap: wrap;
      }

      .uto-era-step-group {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .uto-era-step-btn {
        padding: 6px 12px;
        border: 1px solid var(--line);
        border-radius: 5px;
        background: var(--surface);
        color: var(--ink-soft);
        font-family: var(--sans);
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.16s ease, color 0.16s ease;
      }

      .uto-era-step-btn:hover {
        border-color: var(--line-strong);
        color: var(--ink);
      }

      .uto-era-counter {
        font-family: var(--sans);
        font-size: 0.76rem;
        color: var(--muted);
        letter-spacing: 0.04em;
      }

      @media (max-width: 960px) {
        .uto-era-tabs {
          grid-template-columns: repeat(7, minmax(152px, 1fr));
        }
      }

      @media (max-width: 700px) {
        .uto-card {
          padding: 20px 18px;
        }
        .uto-era-panel {
          padding: 16px;
        }
        .uto-era-grid {
          grid-template-columns: 1fr;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function init(api) {
    const philosophySection = document.getElementById('philosophy');
    if (!philosophySection) return;

    ensureStyles();

    let card = document.getElementById('utopia-timeline-card');
    if (!card) {
      card = document.createElement('article');
      card.id = 'utopia-timeline-card';
      card.className = 'uto-card';
      card.setAttribute('aria-label', '10.000 Yıllık Anadolu Medeniyet Katmanları');
      philosophySection.appendChild(card);
    }

    const list = (api && api.state && Array.isArray(api.state.list)) ? api.state.list : [];
    let activeIndex = 0;

    function render() {
      const era = ERAS[activeIndex];
      const resolvedProvinces = era.provinces.map((label) => ({
        label,
        province: resolveProvince(label, list)
      }));
      const visitedCount = resolvedProvinces.filter((item) => item.province && item.province.visited).length;

      card.innerHTML = `
        <header class="uto-era-head">
          <div>
            <p class="uto-era-eyebrow">TARİHSEL STRATİGRAFİ · MEDENİYET ARŞİVİ</p>
            <h3 class="uto-era-title">10.000 Yıllık Anadolu Medeniyet Katmanları</h3>
            <p class="uto-era-sub">
              Neolitik tapınaklardan Cumhuriyet’in çağdaş kentlerine uzanan yedi tarihî katmanı seçerek mimarî, irfanî ve şehirsel sürekliliği inceleyin.
            </p>
          </div>
          <div class="uto-era-scale">7 Katman · MÖ 9600 – Günümüz</div>
        </header>

        <div class="uto-era-tabs" role="tablist" aria-label="Anadolu Medeniyet Katmanları">
          ${ERAS.map((item, idx) => {
            const isActive = idx === activeIndex;
            return `
              <button
                type="button"
                role="tab"
                id="uto-tab-${esc(item.id)}"
                class="uto-era-tab${isActive ? ' is-active' : ''}"
                aria-selected="${isActive ? 'true' : 'false'}"
                aria-controls="uto-era-panel"
                tabindex="${isActive ? '0' : '-1'}"
                data-uto-idx="${idx}"
              >
                <span class="uto-era-tab-meta">
                  <span>Katman ${esc(item.numeral)}</span>
                  <span>${esc(item.shortDate)}</span>
                </span>
                <span class="uto-era-tab-name">${esc(item.title)}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div
          id="uto-era-panel"
          class="uto-era-panel"
          role="tabpanel"
          aria-labelledby="uto-tab-${esc(era.id)}"
        >
          <p class="uto-era-kicker">${esc(era.kicker)}</p>
          <div class="uto-era-heading-row">
            <h4 class="uto-era-heading">${esc(era.title)}</h4>
            <span class="uto-era-span">${esc(era.span)}</span>
          </div>
          <p class="uto-era-summary">${esc(era.summary)}</p>

          <div class="uto-era-grid">
            <div class="uto-era-legacy-box">
              <p class="uto-era-legacy-label">Mimarî &amp; Mekânsal Miras</p>
              <p class="uto-era-legacy-text">${esc(era.archLegacy)}</p>
            </div>
            <div class="uto-era-legacy-box">
              <p class="uto-era-legacy-label">Felsefî &amp; İrfanî Birikim</p>
              <p class="uto-era-legacy-text">${esc(era.philLegacy)}</p>
            </div>
          </div>

          <div class="uto-era-provinces">
            <div class="uto-era-prov-head">
              <p class="uto-era-prov-title">Bu Katmanın Başlıca Şehir Dosyaları</p>
              <span class="uto-era-prov-hint">
                İl dosyasına gitmek için şehre tıklayın · ${visitedCount} / ${resolvedProvinces.length} ziyaret edildi
              </span>
            </div>
            <div class="uto-era-chips">
              ${resolvedProvinces.map((entry) => {
                const p = entry.province;
                if (!p) {
                  return `
                    <button type="button" class="uto-era-chip" disabled>
                      <span class="uto-era-chip-name">${esc(entry.label)}</span>
                    </button>
                  `;
                }
                const plate = String(p.plate || '').padStart(2, '0');
                return `
                  <button
                    type="button"
                    class="uto-era-chip${p.visited ? ' is-visited' : ''}"
                    data-uto-province="${esc(p.key)}"
                    title="${esc(p.name)} il dosyasını aç"
                  >
                    <span class="uto-era-chip-plate">${esc(plate)}</span>
                    <span class="uto-era-chip-name">${esc(entry.label)}</span>
                    ${p.visited ? '<span class="uto-era-chip-status">Mühürlü</span>' : ''}
                    <span class="uto-era-chip-arrow" aria-hidden="true">→</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="uto-era-footer">
            <div class="uto-era-step-group">
              <button type="button" class="uto-era-step-btn" data-uto-step="-1">← Önceki Katman</button>
              <button type="button" class="uto-era-step-btn" data-uto-step="1">Sonraki Katman →</button>
            </div>
            <span class="uto-era-counter">Katman ${activeIndex + 1} / ${ERAS.length} · ${esc(era.shortDate)}</span>
          </div>
        </div>
      `;

      card.querySelectorAll('[data-uto-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = Number(btn.getAttribute('data-uto-idx'));
          if (!Number.isNaN(next) && next >= 0 && next < ERAS.length) {
            activeIndex = next;
            render();
          }
        });
        btn.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const delta = e.key === 'ArrowRight' ? 1 : -1;
            activeIndex = (activeIndex + delta + ERAS.length) % ERAS.length;
            render();
            const focusedTab = card.querySelector(`[data-uto-idx="${activeIndex}"]`);
            if (focusedTab) focusedTab.focus();
          }
        });
      });

      card.querySelectorAll('[data-uto-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const delta = Number(btn.getAttribute('data-uto-step')) || 0;
          activeIndex = (activeIndex + delta + ERAS.length) % ERAS.length;
          render();
        });
      });

      card.querySelectorAll('[data-uto-province]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-uto-province');
          if (key && api && typeof api.openDossier === 'function') {
            api.openDossier(key);
          }
        });
      });
    }

    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.utopiaTimeline = { init };
})();
