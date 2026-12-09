/* ==========================================================================
   Dijital Seyyah — İnteraktif Anadolu Bilgi, Anıt & Mesafe Yarışması (#quiz)
   3 Archival Quiz Modes powered by TRAVEL_DATA (81 provinces) & 86 Monuments:
     1. Anıtı Tanı (Authentic monument photo -> guess province)
     2. Miras & Lezzet Bilmecesi (Landmark/specialty -> guess province)
     3. Karayolu Mesafe Düellosu (2 provinces -> estimate road km)
   ========================================================================== */
(function () {
  'use strict';

  const BEST_KEY = 'dijital_seyyah_quiz_best_v73';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function roadKm(a, b) {
    const R = 6371.0;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const s =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.35);
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function init(app) {
    const mount = document.getElementById('quiz-mount');
    if (!mount) return;

    const list = app.state.list || [];
    const monuments = (app.state.monuments || []).filter(
      (m) => Array.isArray(m.provinces) && m.provinces.length && app.state.provinces[m.provinces[0]]
    );

    let mode = 'monument'; // 'monument' | 'culture' | 'distance'
    let score = 0;
    let streak = 0;
    let best = 0;
    try { best = Number(localStorage.getItem(BEST_KEY) || 0); } catch (e) {}

    let currentQ = null;
    let answered = false;

    function saveBest() {
      if (score > best) {
        best = score;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {}
      }
    }

    function nextQuestion() {
      answered = false;
      if (mode === 'monument' && monuments.length) {
        const m = pickRandom(monuments);
        const correct = app.state.provinces[m.provinces[0]];
        const correctKey = m.provinces[0];
        const distractors = shuffle(list.filter((p) => p.key !== correctKey)).slice(0, 3);
        const options = shuffle([{ key: correctKey, ...correct }, ...distractors]);
        currentQ = {
          type: 'monument',
          img: m.src,
          prompt: `"${m.title}" (${m.category}) hangi ilimizdedir?`,
          answerKey: correctKey,
          answerName: correct.name,
          options
        };
      } else if (mode === 'culture') {
        const p = pickRandom(list.filter((x) => (x.landmarks || []).length || (x.specialties || []).length));
        const useFood = Math.random() > 0.5 && (p.specialties || []).length;
        const clue = useFood ? pickRandom(p.specialties) : pickRandom(p.landmarks);
        const distractors = shuffle(list.filter((x) => x.key !== p.key)).slice(0, 3);
        const options = shuffle([p, ...distractors]);
        currentQ = {
          type: 'culture',
          prompt: useFood
            ? `"${clue}" yöresel lezzeti hangi ilimizle özdeşleşmiştir?`
            : `"${clue}" tarihî/doğal durağı hangi ilimizdedir?`,
          answerKey: p.key,
          answerName: p.name,
          options
        };
      } else {
        const a = pickRandom(list);
        const b = pickRandom(list.filter((x) => x.key !== a.key));
        const actual = roadKm(a, b);
        currentQ = {
          type: 'distance',
          cityA: a,
          cityB: b,
          actualKm: actual
        };
      }
      render();
    }

    function render(feedbackHtml) {
      mount.innerHTML = `
        <div class="ax-quiz-box">
          <div class="ax-quiz-top">
            <div class="ax-tabs" style="margin:0;">
              <button type="button" class="btn ${mode === 'monument' ? 'active' : ''}" data-qmode="monument">🏛️ Anıtı Tanı</button>
              <button type="button" class="btn ${mode === 'culture' ? 'active' : ''}" data-qmode="culture">🍽️ Miras &amp; Lezzet</button>
              <button type="button" class="btn ${mode === 'distance' ? 'active' : ''}" data-qmode="distance">📏 Mesafe Düellosu</button>
            </div>
            <div class="ax-quiz-scores">
              <span>Puan: <strong>${score}</strong></span>
              <span>Seri: <strong>${streak}</strong></span>
              <span>Rekor: <strong>${best}</strong></span>
            </div>
          </div>

          <div class="ax-quiz-stage">
            ${
              currentQ.type === 'monument'
                ? `<div class="ax-quiz-photo"><img src="${esc(currentQ.img)}" alt="Anıt Sorusu"></div>`
                : ''
            }
            ${
              currentQ.type === 'distance'
                ? `
                  <h3 class="ax-quiz-q">${String(currentQ.cityA.plate).padStart(2, '0')} ${esc(currentQ.cityA.name)} ↔ ${String(currentQ.cityB.plate).padStart(2, '0')} ${esc(currentQ.cityB.name)} arası tahmini karayolu mesafesi kaç km?</h3>
                  <div class="ax-quiz-dist-row">
                    <input type="range" id="ax-q-slider" min="50" max="1800" step="10" value="500" style="flex:1;accent-color:var(--red);">
                    <strong id="ax-q-slider-val" style="min-width:86px;text-align:right;font-family:var(--serif);font-size:1.25rem;">500 km</strong>
                    <button type="button" class="btn btn-ink" id="ax-q-submit-dist" ${answered ? 'disabled' : ''}>Tahmin Et</button>
                  </div>
                `
                : `
                  <h3 class="ax-quiz-q">${esc(currentQ.prompt)}</h3>
                  <div class="ax-quiz-options">
                    ${currentQ.options
                      .map(
                        (opt) => `
                      <button type="button" class="ax-quiz-opt" data-qopt="${esc(opt.key)}" ${answered ? 'disabled' : ''}>
                        <strong>${String(opt.plate).padStart(2, '0')}</strong> ${esc(opt.name)}
                        <small>${esc(opt.region.replace(' Bölgesi', ''))}</small>
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                `
            }
            ${feedbackHtml || ''}
          </div>
        </div>
      `;

      mount.querySelectorAll('[data-qmode]').forEach((b) => {
        b.addEventListener('click', () => {
          mode = b.getAttribute('data-qmode');
          nextQuestion();
        });
      });

      if (currentQ.type === 'distance') {
        const sl = mount.querySelector('#ax-q-slider');
        const val = mount.querySelector('#ax-q-slider-val');
        sl.addEventListener('input', () => { val.textContent = `${sl.value} km`; });
        mount.querySelector('#ax-q-submit-dist').addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const guess = Number(sl.value);
          const diff = Math.abs(guess - currentQ.actualKm);
          const pts = diff <= 60 ? 25 : diff <= 150 ? 15 : diff <= 300 ? 5 : 0;
          if (pts > 0) { score += pts; streak += 1; saveBest(); } else { streak = 0; }
          const fb = `
            <div class="ax-quiz-fb ${pts > 0 ? 'ok' : 'err'}">
              <span>${pts > 0 ? `🎯 Harika! (+${pts} puan)` : '📍 Yaklaştın!'} Gerçek mesafe: <strong>~${currentQ.actualKm} km</strong> (Fark: ${diff} km)</span>
              <button type="button" class="btn btn-ink" id="ax-q-next">Sonraki Soru ➔</button>
            </div>
          `;
          render(fb);
          mount.querySelector('#ax-q-next').addEventListener('click', nextQuestion);
        });
      } else {
        mount.querySelectorAll('[data-qopt]').forEach((b) => {
          b.addEventListener('click', () => {
            if (answered) return;
            answered = true;
            const picked = b.getAttribute('data-qopt');
            const isOk = picked === currentQ.answerKey;
            if (isOk) { score += 10; streak += 1; saveBest(); } else { streak = 0; }
            const fb = `
              <div class="ax-quiz-fb ${isOk ? 'ok' : 'err'}">
                <span>${isOk ? '✅ Doğru! (+10 puan)' : `❌ Doğru cevap: <strong>${esc(currentQ.answerName)}</strong>`}</span>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn" id="ax-q-open-city">İl Dosyasını Aç</button>
                  <button type="button" class="btn btn-ink" id="ax-q-next">Sonraki Soru ➔</button>
                </div>
              </div>
            `;
            render(fb);
            mount.querySelector('#ax-q-open-city').addEventListener('click', () => app.openDossier(currentQ.answerKey));
            mount.querySelector('#ax-q-next').addEventListener('click', nextQuestion);
          });
        });
      }
    }

    nextQuestion();
  }

  window.ANADOLU_ATLAS_EXT = window.ANADOLU_ATLAS_EXT || {};
  window.ANADOLU_ATLAS_EXT.anatoliaQuiz = { init };
})();
