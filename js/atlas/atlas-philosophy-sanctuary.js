/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahat Felsefesi & Tefekkür Kürsüsü (v78)
   Deepens the contemplative, literary, and philosophical soul of the atlas:
     1. 4 Pillars of "Sefer Der Vatan" Philosophy (Zikir · Fikir · Kod · Şükür)
     2. "Yedi İklim, Yedi Hikmet" — Contemplative Virtues of 7 Regions
     3. "Ustalar Meclisi" — Curated Anthology (Ankebût 20, Yunus Emre, Mevlânâ,
        Evliya Çelebi, İbn Battûta, Ahmet Hamdi Tanpınar, Nurettin Topçu)
     4. Personal "Tefekkür Defteri" — LocalStorage reflection journal with .md export
   ========================================================================== */
(function () {
  'use strict';

  const JOURNAL_KEY = 'seyyah_tefekkur_notes_v1';

  const PILLARS = [
    {
      num: 'I',
      title: 'Sefer Der Vatan',
      subtitle: 'Vatanda Yolculuk, İçe Doğru Hicret',
      body: 'Nakşibendî geleneğinin “Sefer der Vatan” ilkesi, insanın yalnızca dış coğrafyayı değil kendi iç âlemini de katetmesini öğütler. Anadolu’nun 81 iline uzanan bu yürüyüş; turistik bir tüketim değil, her menzilde nefsi terbiye eden sakin bir tanıklıktır.'
    },
    {
      num: 'II',
      title: 'Beş Gün Kuralı & Sükûnet',
      subtitle: 'Hız Çağına Karşı Derinleşme',
      body: 'Modern seyahat hızla geçip fotoğraf biriktirmeyi dayatır. Oysa bir şehrin sabah ezanını, kütüphane sessizliğini ve akşam çarşısını duymadan o şehir tanınmaz. Her ilde beş gün kalmak, mekânla sahici bir ünsiyet kurmanın disiplinidir.'
    },
    {
      num: 'III',
      title: 'Kütüphane & Zanaat Ahlâkı',
      subtitle: 'Ahi Evran’dan Açık Kaynağa',
      body: 'Her şehrin İl Halk Kütüphanesi’nde sabah dört saat üretmek, yolculuğu aylaklıktan çıkarıp bir ilim ve zanaat mesaisine dönüştürür. Yazılan her satır kod, tıpkı Anadolu ahilerinin el emeği gibi topluma bırakılan bir vakıf niteliği taşır.'
    },
    {
      num: 'IV',
      title: 'Tefekkür & Şükür Coğrafyası',
      subtitle: 'Ankebût Suresi 20. Ayet Işığında',
      body: '“Yeryüzünde gezip dolaşın da yaratılışın nasıl başladığına bakın” emri, coğrafyayı bir ayetler kitabı olarak okumayı teklif eder. Kervansaray taşından yayla sisine kadar her durak, hayret ve şükrü tazeleyen bir derstir.'
    }
  ];

  const SEVEN_WISDOMS = [
    { code: '01_Marmara', region: 'Marmara', virtue: 'Köprü & Mîzan', master: 'Şeyh Edebali · Mimar Sinan', note: 'İki kıtanın ve iki zamanın dengesi; devlet aklıyla estetiğin buluştuğu eşik.' },
    { code: '02_Ege', region: 'Ege', virtue: 'Hikmet & İtidal', master: 'Herakleitos · Birgivî', note: 'Zeytin ağacının sabrı, antik mermerin ölçüsü ve değişimin içindeki dinginlik.' },
    { code: '03_Akdeniz', region: 'Akdeniz', virtue: 'Ferahlık & Bereket', master: 'Elmalılı Hamdi Yazır', note: 'Torosların vakarı ile limanların açıklığı arasında insanı genişleten ufuk.' },
    { code: '04_IcAnadolu', region: 'İç Anadolu', virtue: 'İrfan & Tevazu', master: 'Mevlânâ · Yunus Emre · Hacı Bektaş', note: 'Bozkırın sadeliğinde olgunlaşan gönül dili; az sözle derin mana.' },
    { code: '05_Karadeniz', region: 'Karadeniz', virtue: 'Zikir & Direnç', master: 'Sümela · Yayla Geleneği', note: 'Hırçın dalgalar ve dik yamaçlarda yoğrulan emek, tevekkül ve tabiatla uyum.' },
    { code: '06_DoguAnadolu', region: 'Doğu Anadolu', virtue: 'Vakar & Metanet', master: 'İbrahim Hakkı · Ahmed-i Hânî', note: 'Yüksek platoların berrak göğü altında zorlukla pişen sarsılmaz karakter.' },
    { code: '07_GuneydoguAnadolu', region: 'Güneydoğu Anadolu', virtue: 'Kadim Hafıza & Bilim', master: 'El-Cezerî · Melayê Cizîrî', note: 'Göbeklitepe’den Cizre’ye insanlık tarihinin şafağı, taşta yankılanan hikmet.' }
  ];

  const MASTERS = [
    {
      author: 'Kur’an-ı Kerim (Ankebût, 20)',
      era: 'Vahiy · Yolun İlk Emri',
      quote: '“De ki: Yeryüzünde gezip dolaşın da Allah’ın yaratmaya nasıl başladığını görün.”',
      commentary: 'Seyahat, kaçış değil; varlığın hikmetini yerinde müşahede etme sorumluluğudur.'
    },
    {
      author: 'Yunus Emre',
      era: 'XIII. Yüzyıl · Anadolu İrfanı',
      quote: '“İlim ilim bilmektir, ilim kendin bilmektir; sen kendini bilmezsin, ya nice okumaktır.”',
      commentary: '81 ili dolaşmanın gayesi, haritayı değil kendini tanımaktır.'
    },
    {
      author: 'Evliya Çelebi',
      era: 'XVII. Yüzyıl · Seyahatnâme',
      quote: '“Şefâat yâ Resûlallah yerine seyahat yâ Resûlallah dedim; elli yıl diyar diyar gezdim.”',
      commentary: 'Merakla ve muhabbetle bakan göz, en sıradan kasabada bile bir hazine bulur.'
    },
    {
      author: 'Ahmet Hamdi Tanpınar',
      era: 'XX. Yüzyıl · Beş Şehir',
      quote: '“Değişerek devam etmek, devam ederek değişmek.”',
      commentary: 'Anadolu şehirleri yalnızca geçmişin müzesi değil, yaşayan bir süreklilik dersidir.'
    },
    {
      author: 'İbn Battûta',
      era: 'XIV. Yüzyıl · Rıhle',
      quote: '“Seyahat seni önce dilsiz bırakır, sonra da iyi bir hikâye anlatıcısına dönüştürür.”',
      commentary: 'Yolda susmayı ve dinlemeyi öğrenen seyyah, döndüğünde sahici bir şahit olur.'
    },
    {
      author: 'Nurettin Topçu',
      era: 'XX. Yüzyıl · Hareket Felsefesi',
      quote: '“Anadolu, taşından toprağına kadar bir ahlâk ve merhamet coğrafyasıdır.”',
      commentary: 'Bir ülkeyi sevmek, onun en ücra kütüphanesinde oturup insanının derdini dinlemektir.'
    }
  ];

  const PROMPTS = [
    'Bugün haritada baktığın şehirlerden hangisi sana sükûneti hatırlatıyor ve neden?',
    'Bir şehirde beş gün kalsan, ilk sabah kütüphanede hangi kitabı açmak isterdin?',
    'Hız çağında yavaşlayarak gezmek insana ne kazandırır?',
    'Anadolu’nun henüz görmediğin bir köşesine bırakmak istediğin tek cümlelik selam nedir?'
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadNotes() {
    try {
      const raw = localStorage.getItem(JOURNAL_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveNotes(list) {
    try {
      localStorage.setItem(JOURNAL_KEY, JSON.stringify(list));
    } catch (_) { /* ignore */ }
  }

  function downloadMd(filename, text) {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  function init(api) {
    const mount = document.getElementById('philosophy-mount');
    if (!mount) return;

    let masterIdx = 0;
    let promptIdx = new Date().getDate() % PROMPTS.length;
    let notes = loadNotes();

    function render() {
      const m = MASTERS[masterIdx];
      mount.innerHTML = `
        <div class="phil-shell">
          <!-- 1. Featured Master Quote Sanctuary -->
          <article class="phil-sanctuary-card">
            <div class="phil-sanctuary-top">
              <span class="eyebrow">USTALAR MECLİSİ · ${masterIdx + 1} / ${MASTERS.length}</span>
              <div class="phil-master-nav">
                <button type="button" class="btn btn-sm" id="phil-prev" aria-label="Önceki hikmet">← Önceki</button>
                <button type="button" class="btn btn-sm" id="phil-next" aria-label="Sonraki hikmet">Sonraki →</button>
              </div>
            </div>
            <blockquote class="phil-big-quote">${esc(m.quote)}</blockquote>
            <div class="phil-master-meta">
              <strong>${esc(m.author)}</strong>
              <span>${esc(m.era)}</span>
            </div>
            <p class="phil-commentary">${esc(m.commentary)}</p>
          </article>

          <!-- 2. Four Pillars of Sefer Der Vatan -->
          <div class="phil-pillars-grid">
            ${PILLARS.map((p) => `
              <article class="phil-pillar-card">
                <div class="phil-pillar-num">${p.num}</div>
                <h3>${esc(p.title)}</h3>
                <div class="phil-pillar-sub">${esc(p.subtitle)}</div>
                <p>${esc(p.body)}</p>
              </article>
            `).join('')}
          </div>

          <!-- 3. Yedi İklim, Yedi Hikmet -->
          <div class="phil-wisdom-block">
            <div class="phil-block-head">
              <div>
                <p class="eyebrow">ANADOLU’NUN MANEVÎ HARİTASI</p>
                <h3>Yedi İklim, Yedi Hikmet</h3>
              </div>
              <p>Her coğrafi bölgenin seyyaha fısıldadığı temel erdem ve irfan mirası. Bölgeye tıklayarak illerine geçebilirsiniz.</p>
            </div>
            <div class="phil-wisdom-grid">
              ${SEVEN_WISDOMS.map((w) => `
                <button type="button" class="phil-wisdom-card" data-phil-region="${esc(w.code)}">
                  <div class="phil-wisdom-top">
                    <span class="phil-w-reg">${esc(w.region)}</span>
                    <span class="phil-w-virtue">${esc(w.virtue)}</span>
                  </div>
                  <div class="phil-w-master">${esc(w.master)}</div>
                  <p>${esc(w.note)}</p>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- 4. Personal Tefekkür Defteri -->
          <div class="phil-journal-card">
            <div class="phil-journal-head">
              <div>
                <p class="eyebrow">TEFEKKÜR DEFTERİ · YEREL ARŞİV</p>
                <h3>Yolculuk Üzerine Kısa Bir Not Bırak</h3>
              </div>
              <button type="button" class="btn btn-sm" id="phil-prompt-swap">Başka Soru</button>
            </div>
            <p class="phil-prompt-q">“${esc(PROMPTS[promptIdx])}”</p>
            <textarea id="phil-note-input" class="phil-textarea" rows="3" placeholder="Tefekkür notunuzu buraya yazın (tarayıcınızda güvenle saklanır)…"></textarea>
            <div class="phil-journal-actions">
              <button type="button" class="btn btn-ink" id="phil-note-save">Deftere Kaydet</button>
              ${notes.length ? '<button type="button" class="btn" id="phil-note-export">Markdown (.md) İndir</button>' : ''}
              <span class="phil-note-count">${notes.length} kayıtlı tefekkür notu</span>
            </div>
            ${notes.length ? `
              <div class="phil-notes-list">
                ${notes.slice(0, 5).map((n, idx) => `
                  <div class="phil-note-item">
                    <div class="phil-note-meta">
                      <span>${esc(n.date)}</span>
                      <button type="button" class="phil-note-del" data-del-note="${idx}" aria-label="Notu sil">Sil</button>
                    </div>
                    <p>${esc(n.text)}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      `;

      const prevBtn = document.getElementById('phil-prev');
      const nextBtn = document.getElementById('phil-next');
      if (prevBtn) prevBtn.addEventListener('click', () => { masterIdx = (masterIdx - 1 + MASTERS.length) % MASTERS.length; render(); });
      if (nextBtn) nextBtn.addEventListener('click', () => { masterIdx = (masterIdx + 1) % MASTERS.length; render(); });

      mount.querySelectorAll('[data-phil-region]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.getAttribute('data-phil-region');
          if (api && api.state) {
            api.state.region = code;
            const sel = document.getElementById('region-filter');
            if (sel) sel.value = code;
            if (typeof api.renderCities === 'function') api.renderCities();
            if (typeof api.goChapter === 'function') api.goChapter('provinces', 'provinces');
          }
        });
      });

      const swapBtn = document.getElementById('phil-prompt-swap');
      if (swapBtn) swapBtn.addEventListener('click', () => { promptIdx = (promptIdx + 1) % PROMPTS.length; render(); });

      const saveBtn = document.getElementById('phil-note-save');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          const inp = document.getElementById('phil-note-input');
          const txt = inp ? inp.value.trim() : '';
          if (!txt) return;
          notes.unshift({
            date: new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }),
            prompt: PROMPTS[promptIdx],
            text: txt
          });
          saveNotes(notes);
          render();
        });
      }

      const expBtn = document.getElementById('phil-note-export');
      if (expBtn) {
        expBtn.addEventListener('click', () => {
          const md = [
            '# Dijital Seyyah — Tefekkür Defteri',
            '',
            ...notes.flatMap((n) => [`### ${n.date}`, `> ${n.prompt}`, '', n.text, ''])
          ].join('\n');
          downloadMd('dijital-seyyah-tefekkur-defteri.md', md);
        });
      }

      mount.querySelectorAll('[data-del-note]').forEach((b) => {
        b.addEventListener('click', () => {
          notes.splice(Number(b.getAttribute('data-del-note')), 1);
          saveNotes(notes);
          render();
        });
      });
    }

    render();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.philosophySanctuary = { init };
})();
