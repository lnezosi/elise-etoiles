/* ==========================================================================
   Voyage au cœur des étoiles — Teams Live Presentation Controller
   ========================================================================== */
(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initBgStars() {
    const canvas = document.getElementById('bg-stars');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, stars = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(160, Math.max(60, Math.floor((w * h) / 10000)));
      stars = Array.from({ length: count }, (_, i) => {
        const r1 = (Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
        const r2 = (Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
        const r3 = (Math.sin(i * 419.2 + 71.9) * 43758.5453) % 1;
        const a1 = r1 < 0 ? r1 + 1 : r1;
        const a2 = r2 < 0 ? r2 + 1 : r2;
        const a3 = r3 < 0 ? r3 + 1 : r3;
        return {
          x: a1 * w,
          y: a2 * h,
          r: 0.5 + a3 * 1.4,
          phase: a1 * Math.PI * 2,
          speed: 0.4 + a2 * 1.2,
          tint: a3 > 0.85 ? '#ffd89b' : a3 < 0.18 ? '#a5f3fc' : '#e8f0ff'
        };
      });
    }
    resize();
    window.addEventListener('resize', resize);

    function frame(now) {
      ctx.clearRect(0, 0, w, h);
      const t = now * 0.001;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        ctx.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
        ctx.fillStyle = st.tint;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function initCoverOrb(canvas) {
    if (!canvas) return { start() {}, stop() {} };
    const ctx = canvas.getContext('2d');
    const size = 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let rafId = null;

    function draw(now) {
      const t = now * 0.001;
      const cx = size / 2, cy = size / 2;
      ctx.clearRect(0, 0, size, size);

      const corona = ctx.createRadialGradient(cx, cy, 16, cx, cy, 105);
      corona.addColorStop(0, 'rgba(255, 224, 130, 0.52)');
      corona.addColorStop(0.45, 'rgba(255, 168, 40, 0.18)');
      corona.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, 105, 0, Math.PI * 2);
      ctx.fill();

      [
        { rx: 72, ry: 26, tilt: -0.35, speed: 0.9, color: '#64dfdf', r: 5 },
        { rx: 94, ry: 36, tilt: 0.28, speed: -0.55, color: '#a78bfa', r: 4 }
      ].forEach((o, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(o.tilt);
        ctx.strokeStyle = 'rgba(148, 179, 255, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        const ang = t * o.speed + idx * 2.1;
        const px = Math.cos(ang) * o.rx, py = Math.sin(ang) * o.ry;
        const pg = ctx.createRadialGradient(px, py, 0, px, py, o.r * 3);
        pg.addColorStop(0, o.color);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, o.r * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(px, py, o.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      const starR = 32 + Math.sin(t * 2.2) * 1.2;
      const sg = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, starR);
      sg.addColorStop(0, '#fffef2');
      sg.addColorStop(0.5, '#ffd166');
      sg.addColorStop(1, '#d97706');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, cy, starR, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(draw);
    }
    return {
      start() { if (!rafId) rafId = requestAnimationFrame(draw); },
      stop() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }
    };
  }

  const QUIZ_ITEMS = [
    {
      q: "1. Quelle couleur d'étoile est la PLUS chaude ?",
      options: ["Rouge", "Jaune (Soleil)", "Bleue-blanche !"],
      correct: 2,
      explain: "Les étoiles bleues atteignent 25 000–40 000 °C, contre ~3 000 °C pour une naine rouge."
    },
    {
      q: "2. Une étoile filante, c'est...",
      options: ["Une étoile qui tombe", "Un grain de poussière qui brûle dans l'air", "Une planète"],
      correct: 1,
      explain: "Un grain < 1 mm qui chauffe l'air vers 100 km d'altitude !"
    },
    {
      q: "3. Où naissent les étoiles ?",
      options: ["Dans des nébuleuses (gaz & poussières)", "Dans les océans", "Elles existent depuis toujours"],
      correct: 0,
      explain: "Dans les nébuleuses, de vraies pouponnières d'étoiles !"
    },
    {
      q: "4. Que font les étoiles en plein midi ?",
      options: ["Elles s'éteignent", "Elles brillent toujours, cachées par le ciel bleu", "Elles partent ailleurs"],
      correct: 1,
      explain: "Elles brillent 24 h / 24 — visibles pendant une éclipse totale ou sur la Lune !"
    },
    {
      q: "5. En Australie (hémisphère Sud), que remarque-t-on ?",
      options: ["Exactement le même ciel", "Croix du Sud visible & Orion a la tête en bas !", "Aucune étoile"],
      correct: 1,
      explain: "Parce que la Terre est ronde, on regarde l'autre moitié de l'espace !"
    }
  ];

  function initPresent() {
    const data = window.ELISE_PRESENT;
    const simsRegistry = window.ELISE_SIMS || {};
    if (!data || !Array.isArray(data.questions)) return;

    initBgStars();

    const viewport = document.getElementById('deck-viewport');
    const navPills = document.getElementById('nav-pills');
    const prevBtn = document.getElementById('btn-prev');
    const nextBtn = document.getElementById('btn-next');
    const progressLabel = document.getElementById('progress-label');
    const progressFill = document.getElementById('progress-fill');
    const fullscreenBtn = document.getElementById('btn-fullscreen');
    const brandBtn = document.getElementById('brand-home');

    const slidesMeta = [];
    const mountedSims = new Map();
    let coverOrbCtrl = null;
    let currentIdx = 0;

    /* --- Slide 0: Cover / Sommaire --- */
    const coverSlide = document.createElement('section');
    coverSlide.className = 'slide';
    coverSlide.dataset.slideId = 'cover';
    coverSlide.innerHTML = `
      <div class="cover-layout">
        <div class="cover-hero">
          <div>
            <div class="cover-badge">✨ ${esc(data.meta.badge)}</div>
            <h1 class="cover-title">${esc(data.meta.title)}</h1>
            <p class="cover-subtitle">${esc(data.meta.subtitle)}</p>
            <div class="cover-cta-row" style="margin-top:18px;">
              <button class="btn-primary" id="start-journey">
                <span>Démarrer (Question 1)</span>
                <span>→</span>
              </button>
              <button class="btn-secondary" id="open-quiz-cover">
                <span>🌟 Mini-Quiz</span>
              </button>
            </div>
          </div>
          <div class="cover-orb-wrap">
            <canvas class="cover-orb-canvas" id="cover-orb"></canvas>
          </div>
        </div>

        <div class="cover-grid-header">
          <h2 class="cover-grid-title">Sommaire — Informatif : clique sur n'importe quelle question</h2>
        </div>
        <div class="cover-grid">
          ${data.questions.map((q, i) => `
            <button class="cover-q-card" data-jump="${i + 1}">
              <span class="cover-q-num">${q.number}</span>
              <span class="cover-q-body">
                <span class="cover-q-cat">${esc(q.category)}</span>
                <span class="cover-q-text">${esc(q.question)}</span>
              </span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    viewport.appendChild(coverSlide);
    coverOrbCtrl = initCoverOrb(coverSlide.querySelector('#cover-orb'));
    slidesMeta.push({
      id: 'cover',
      el: coverSlide,
      pillLabel: 'Sommaire',
      special: true,
      label: 'Sommaire — Voyage au cœur des étoiles'
    });

    /* --- Slides 1..9: Keynote Bullet + Big Interactive Simulation --- */
    data.questions.forEach((q) => {
      const slide = document.createElement('section');
      slide.className = 'slide';
      slide.dataset.slideId = q.id;
      slide.innerHTML = `
        <div class="q-layout">
          <div class="q-info-col">
            <div class="q-meta-row">
              <span class="q-num-badge">Question ${q.number} / ${data.questions.length}</span>
              <span class="q-cat-chip">${esc(q.category)}</span>
            </div>
            <h2 class="q-heading">${esc(q.question)}</h2>
            <div class="present-stat">${esc(q.heroStat)}</div>
            <ul class="present-bullets">
              ${q.bullets.map(b => `
                <li class="present-bullet">
                  <span class="present-bullet-icon">${esc(b.icon)}</span>
                  <span><strong>${esc(b.lead)}</strong>${b.text ? ' ' + esc(b.text) : ''}</span>
                </li>
              `).join('')}
            </ul>
          </div>

          <div class="q-sim-col">
            <div class="sim-topbar">
              <div class="sim-hint">
                <span class="sim-live-dot"></span>
                <span>${esc(q.hint)}</span>
              </div>
            </div>
            <div class="sim-stage" id="stage-${q.id}"></div>
            <div class="sim-controls" id="controls-${q.id}"></div>
          </div>
        </div>
      `;
      viewport.appendChild(slide);
      slidesMeta.push({
        id: q.id,
        el: slide,
        pillLabel: String(q.number),
        pillTitle: q.question,
        special: false,
        label: `Question ${q.number} / ${data.questions.length} — ${q.shortTitle}`
      });
    });

    /* --- Slide 10: Quick Interactive Quiz --- */
    const quizSlide = document.createElement('section');
    quizSlide.className = 'slide';
    quizSlide.dataset.slideId = 'quiz';
    let quizScore = 0, quizAnswered = 0;
    quizSlide.innerHTML = `
      <div class="quiz-layout">
        <div class="quiz-header">
          <h2>🌟 Le Défi Cap'ten d'Élise !</h2>
          <p>5 questions rapides pour finir en beauté</p>
          <div class="quiz-score-bar" id="quiz-score-bar">Score : 0 / ${QUIZ_ITEMS.length}</div>
        </div>
        <div class="quiz-list">
          ${QUIZ_ITEMS.map((item, qi) => `
            <div class="quiz-card" data-qi="${qi}">
              <p class="quiz-q">${esc(item.q)}</p>
              <div class="quiz-options">
                ${item.options.map((opt, oi) => `
                  <button class="quiz-opt" data-qi="${qi}" data-oi="${oi}">${esc(opt)}</button>
                `).join('')}
              </div>
              <div class="quiz-feedback" id="quiz-fb-${qi}"></div>
            </div>
          `).join('')}
        </div>
        <div style="text-align:center;">
          <button class="btn-secondary" id="quiz-reset">🔄 Recommencer</button>
        </div>
      </div>
    `;
    viewport.appendChild(quizSlide);
    slidesMeta.push({
      id: 'quiz',
      el: quizSlide,
      pillLabel: 'Quiz',
      special: true,
      label: "Le Défi Cap'ten d'Élise"
    });

    const scoreBar = quizSlide.querySelector('#quiz-score-bar');
    quizSlide.addEventListener('click', (e) => {
      const btn = e.target.closest('.quiz-opt');
      if (!btn || btn.disabled) return;
      const qi = Number(btn.dataset.qi), oi = Number(btn.dataset.oi);
      const item = QUIZ_ITEMS[qi];
      const card = btn.closest('.quiz-card');
      const allBtns = card.querySelectorAll('.quiz-opt');
      allBtns.forEach(b => { b.disabled = true; });
      quizAnswered += 1;
      const fb = card.querySelector(`#quiz-fb-${qi}`);
      if (oi === item.correct) {
        btn.classList.add('is-correct');
        quizScore += 1;
        fb.textContent = `✅ Bravo ! ${item.explain}`;
      } else {
        btn.classList.add('is-wrong');
        allBtns[item.correct].classList.add('is-correct');
        fb.textContent = `❌ Pas tout à fait ! ${item.explain}`;
      }
      const suffix = quizAnswered === QUIZ_ITEMS.length
        ? (quizScore === QUIZ_ITEMS.length ? ' 🏆' : quizScore >= 3 ? ' 🌟' : ' 🔭')
        : '';
      scoreBar.textContent = `Score : ${quizScore} / ${QUIZ_ITEMS.length}${suffix}`;
    });
    quizSlide.querySelector('#quiz-reset').addEventListener('click', () => {
      quizScore = 0; quizAnswered = 0;
      scoreBar.textContent = `Score : 0 / ${QUIZ_ITEMS.length}`;
      quizSlide.querySelectorAll('.quiz-opt').forEach(b => { b.disabled = false; b.classList.remove('is-correct', 'is-wrong'); });
      QUIZ_ITEMS.forEach((_, qi) => { const fb = quizSlide.querySelector(`#quiz-fb-${qi}`); if (fb) fb.textContent = ''; });
    });

    /* --- Navigation Pills --- */
    slidesMeta.forEach((meta, idx) => {
      const btn = document.createElement('button');
      btn.className = 'nav-pill' + (meta.special ? ' nav-pill--special' : '');
      btn.textContent = meta.pillLabel;
      if (meta.pillTitle) btn.title = meta.pillTitle;
      btn.addEventListener('click', () => goTo(idx));
      navPills.appendChild(btn);
      meta.pillEl = btn;
    });

    function ensureSimMounted(id) {
      if (mountedSims.has(id)) return mountedSims.get(id);
      const factory = simsRegistry[id];
      const stageEl = document.getElementById(`stage-${id}`);
      const controlsEl = document.getElementById(`controls-${id}`);
      if (typeof factory === 'function' && stageEl && controlsEl) {
        const ctrl = factory(stageEl, controlsEl);
        mountedSims.set(id, ctrl);
        return ctrl;
      }
      return null;
    }

    function goTo(idx) {
      const clamped = Math.max(0, Math.min(slidesMeta.length - 1, idx));
      const prevMeta = slidesMeta[currentIdx];
      const nextMeta = slidesMeta[clamped];

      if (prevMeta) {
        prevMeta.el.classList.remove('is-active');
        prevMeta.pillEl.classList.remove('is-active');
        if (prevMeta.id === 'cover' && coverOrbCtrl) coverOrbCtrl.stop();
        if (mountedSims.has(prevMeta.id)) {
          const prevCtrl = mountedSims.get(prevMeta.id);
          if (prevCtrl && typeof prevCtrl.stop === 'function') prevCtrl.stop();
        }
      }

      currentIdx = clamped;
      nextMeta.el.classList.add('is-active');
      nextMeta.el.scrollTop = 0;
      nextMeta.pillEl.classList.add('is-active');
      if (typeof nextMeta.pillEl.scrollIntoView === 'function') {
        try { nextMeta.pillEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (_) {}
      }

      if (nextMeta.id === 'cover' && coverOrbCtrl) {
        coverOrbCtrl.start();
      } else if (nextMeta.id.startsWith('q')) {
        requestAnimationFrame(() => {
          const ctrl = ensureSimMounted(nextMeta.id);
          if (ctrl && typeof ctrl.start === 'function') ctrl.start();
        });
      }

      prevBtn.disabled = currentIdx === 0;
      nextBtn.disabled = currentIdx === slidesMeta.length - 1;
      progressLabel.textContent = nextMeta.label;
      progressFill.style.width = `${(currentIdx / (slidesMeta.length - 1)) * 100}%`;
    }

    coverSlide.querySelector('#start-journey').addEventListener('click', () => goTo(1));
    coverSlide.querySelector('#open-quiz-cover').addEventListener('click', () => goTo(10));
    coverSlide.querySelectorAll('.cover-q-card').forEach(c => c.addEventListener('click', () => goTo(Number(c.dataset.jump))));
    brandBtn.addEventListener('click', () => goTo(0));
    prevBtn.addEventListener('click', () => goTo(currentIdx - 1));
    nextBtn.addEventListener('click', () => goTo(currentIdx + 1));

    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen && document.exitFullscreen().catch(() => {});
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(currentIdx + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(currentIdx - 1); }
      else if (e.key === 'f' || e.key === 'F') { if (fullscreenBtn) fullscreenBtn.click(); }
      else if (e.key === 'Home') { goTo(0); }
      else if (e.key >= '1' && e.key <= '9') { goTo(Number(e.key)); }
    });

    const hash = window.location.hash.replace('#', '');
    const hashIdx = slidesMeta.findIndex(m => m.id === hash);
    goTo(hashIdx >= 0 ? hashIdx : 0);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPresent);
  else initPresent();
})();
