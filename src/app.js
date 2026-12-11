/* ==========================================================================
   Voyage au cœur des étoiles — Presentation Engine & Quiz Controller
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

  /* ------------------------------------------------------------------------
     1. Ambient Background Starfield (lightweight, subtle twinkling)
     ------------------------------------------------------------------------ */
  function initBgStars() {
    const canvas = document.getElementById('bg-stars');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1;
    let stars = [];
    let shooter = null;
    let nextShooterAt = performance.now() + 5000;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(180, Math.max(70, Math.floor((w * h) / 9500)));
      stars = Array.from({ length: count }, (_, i) => {
        const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
        const r1 = s - Math.floor(s);
        const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
        const r2 = s2 - Math.floor(s2);
        const s3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
        const r3 = s3 - Math.floor(s3);
        const tint = r3 > 0.85 ? '#ffd89b' : r3 < 0.18 ? '#a5f3fc' : '#e8f0ff';
        return {
          x: r1 * w,
          y: r2 * h,
          r: 0.5 + r3 * 1.45,
          phase: r1 * Math.PI * 2,
          speed: 0.4 + r2 * 1.3,
          tint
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
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.tint;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!shooter && now > nextShooterAt) {
        shooter = {
          x: w * (0.15 + Math.random() * 0.65),
          y: h * (0.05 + Math.random() * 0.25),
          vx: 420 + Math.random() * 200,
          vy: 140 + Math.random() * 90,
          life: 0,
          maxLife: 0.65
        };
        nextShooterAt = now + 9000 + Math.random() * 9000;
      }

      if (shooter) {
        shooter.life += 0.016;
        const p = shooter.life / shooter.maxLife;
        if (p >= 1) {
          shooter = null;
        } else {
          const cx = shooter.x + shooter.vx * shooter.life;
          const cy = shooter.y + shooter.vy * shooter.life;
          const tx = cx - shooter.vx * 0.14;
          const ty = cy - shooter.vy * 0.14;
          const grad = ctx.createLinearGradient(tx, ty, cx, cy);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(1, `rgba(255,244,214,${(1 - p) * 0.7})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(cx, cy);
          ctx.stroke();
        }
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------------
     2. Cover Animated Star Emblem
     ------------------------------------------------------------------------ */
  function initCoverOrb(canvas) {
    if (!canvas) return { start() {}, stop() {} };
    const ctx = canvas.getContext('2d');
    const size = 260;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = null;

    function draw(now) {
      const t = now * 0.001;
      const cx = size / 2;
      const cy = size / 2;
      ctx.clearRect(0, 0, size, size);

      // Soft outer corona
      const corona = ctx.createRadialGradient(cx, cy, 18, cx, cy, 122);
      corona.addColorStop(0, 'rgba(255, 224, 130, 0.52)');
      corona.addColorStop(0.42, 'rgba(255, 168, 40, 0.18)');
      corona.addColorStop(0.75, 'rgba(100, 223, 223, 0.07)');
      corona.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.fill();

      // Tilted orbital rings
      const orbits = [
        { rx: 82, ry: 30, tilt: -0.35, speed: 0.9, color: '#64dfdf', planetR: 5.5 },
        { rx: 108, ry: 42, tilt: 0.28, speed: -0.55, color: '#a78bfa', planetR: 4.2 }
      ];

      orbits.forEach((o, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(o.tilt);
        ctx.strokeStyle = 'rgba(148, 179, 255, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        const ang = t * o.speed + idx * 2.1;
        const px = Math.cos(ang) * o.rx;
        const py = Math.sin(ang) * o.ry;

        // Glow behind planet
        const pg = ctx.createRadialGradient(px, py, 0, px, py, o.planetR * 3);
        pg.addColorStop(0, o.color);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, o.planetR * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, o.planetR * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Central glowing star with subtle pulsing rays
      const starR = 36 + Math.sin(t * 2.2) * 1.4;
      const starGrad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, starR);
      starGrad.addColorStop(0, '#fffef2');
      starGrad.addColorStop(0.45, '#ffd166');
      starGrad.addColorStop(0.85, '#f59e0b');
      starGrad.addColorStop(1, '#d97706');

      ctx.fillStyle = starGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, starR, 0, Math.PI * 2);
      ctx.fill();

      // Delicate 4-point diffraction sparkle
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.08);
      for (let k = 0; k < 2; k++) {
        ctx.rotate(Math.PI / 2);
        const sg = ctx.createLinearGradient(-72, 0, 72, 0);
        sg.addColorStop(0, 'rgba(255,245,200,0)');
        sg.addColorStop(0.5, 'rgba(255,250,230,0.45)');
        sg.addColorStop(1, 'rgba(255,245,200,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-72, -1, 144, 2);
      }
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    }

    return {
      start() {
        if (!rafId) rafId = requestAnimationFrame(draw);
      },
      stop() {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  }

  /* ------------------------------------------------------------------------
     3. Quiz Data ("Le Défi Cap'ten d'Élise")
     ------------------------------------------------------------------------ */
  const QUIZ_ITEMS = [
    {
      q: "1. Quelle couleur d'étoile est la PLUS chaude en physique ?",
      options: [
        "Une étoile rouge, comme la lave",
        "Une étoile jaune, comme le Soleil",
        "Une étoile bleue-blanche !"
      ],
      correct: 2,
      explain: "Bravo ! Contrairement aux robinets, dans l'espace les étoiles bleues atteignent 20 000 à 40 000 °C, alors que les rouges sont autour de 3 000 °C."
    },
    {
      q: "2. Une étoile filante, c'est en réalité...",
      options: [
        "Une vraie étoile qui tombe du ciel",
        "Un minuscule grain de poussière qui brûle dans notre atmosphère",
        "Une planète qui change d'orbite"
      ],
      correct: 1,
      explain: "Exactement ! Souvent pas plus grand qu'un grain de sable, il fonce à ~60 km/s et chauffe l'air à 100 km d'altitude."
    },
    {
      q: "3. Où naissent les nouvelles étoiles ?",
      options: [
        "Dans de gigantesques nuages de gaz et de poussière appelés nébuleuses",
        "Au fond des océans des planètes géantes",
        "Elles existent toutes depuis toujours sans jamais naître"
      ],
      correct: 0,
      explain: "Parfait ! Les nébuleuses sont de vraies pouponnières d'étoiles : la gravité rassemble le gaz jusqu'à allumer la fusion nucléaire."
    },
    {
      q: "4. Que font les étoiles en plein midi quand il fait grand soleil ?",
      options: [
        "Elles s'éteignent pour économiser leur énergie",
        "Elles partent de l'autre côté de la Terre",
        "Elles continuent de briller, mais le ciel bleu éclairé par le Soleil les cache"
      ],
      correct: 2,
      explain: "Top ! Sur la Lune (sans atmosphère) ou pendant une éclipse totale de Soleil, on les voit briller en plein jour !"
    },
    {
      q: "5. Si Élise prend l'avion pour l'Australie (hémisphère Sud), que remarque-t-elle ?",
      options: [
        "On voit exactement le même ciel qu'en Belgique",
        "L'Étoile Polaire disparaît, la Croix du Sud apparaît, et Orion a la tête en bas !",
        "Il n'y a pas d'étoiles dans l'hémisphère Sud"
      ],
      correct: 1,
      explain: "Gagné ! Parce que la Terre est ronde, chaque hémisphère regarde vers une direction différente de l'espace."
    }
  ];

  /* ------------------------------------------------------------------------
     4. Main Deck Bootstrap
     ------------------------------------------------------------------------ */
  function initApp() {
    const content = window.ELISE_CONTENT;
    const simsRegistry = window.ELISE_SIMS || {};
    if (!content || !Array.isArray(content.questions)) {
      console.error('ELISE_CONTENT manquant.');
      return;
    }

    initBgStars();

    const viewport = document.getElementById('deck-viewport');
    const navPills = document.getElementById('nav-pills');
    const prevBtn = document.getElementById('btn-prev');
    const nextBtn = document.getElementById('btn-next');
    const progressLabel = document.getElementById('progress-label');
    const progressFill = document.getElementById('progress-fill');
    const notesBtn = document.getElementById('btn-notes');
    const notesDrawer = document.getElementById('notes-drawer');
    const notesClose = document.getElementById('notes-close');
    const notesList = document.getElementById('notes-list');
    const printBtn = document.getElementById('btn-print');
    const fullscreenBtn = document.getElementById('btn-fullscreen');
    const brandBtn = document.getElementById('brand-home');
    const printSheet = document.getElementById('print-sheet');

    const slidesMeta = [];
    const mountedSims = new Map();
    let coverOrbCtrl = null;
    let currentIdx = 0;

    /* --- Build Cover Slide (Index 0) --- */
    const coverSlide = document.createElement('section');
    coverSlide.className = 'slide';
    coverSlide.dataset.slideId = 'cover';
    coverSlide.innerHTML = `
      <div class="cover-layout">
        <div class="cover-hero">
          <div>
            <div class="cover-badge">✨ ${esc(content.meta.introBadge)}</div>
            <h1 class="cover-title">${esc(content.meta.title)}</h1>
            <p class="cover-subtitle">${esc(content.meta.subtitle)}</p>
            <p class="cover-intro">${esc(content.meta.introText)}</p>
            <div class="cover-cta-row">
              <button class="btn-primary" id="start-journey">
                <span>Démarrer le voyage (Question 1)</span>
                <span>→</span>
              </button>
              <button class="btn-secondary" id="open-quiz-cover">
                <span>🌟 Défi Quiz d'Élise</span>
              </button>
            </div>
          </div>
          <div class="cover-orb-wrap">
            <canvas class="cover-orb-canvas" id="cover-orb"></canvas>
            <span style="font-size:12px; color:var(--text-muted);">9 animations interactives codées sur mesure</span>
          </div>
        </div>

        <div class="cover-grid-header">
          <h2 class="cover-grid-title">Les 9 questions techniques de ta feuille Cap'ten — clique pour explorer</h2>
        </div>
        <div class="cover-grid">
          ${content.questions.map((q, i) => `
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
      pillLabel: 'Accueil',
      special: true,
      label: 'Accueil — Voyage au cœur des étoiles',
      notes: [
        "Bienvenue ! Utilisez les flèches ← / → du clavier ou les pastilles 1 à 9 en haut pour sauter directement à n'importe quelle question qu'Élise pose.",
        "Appuyez sur la touche N (ou le bouton Notes) pour afficher ou cacher ces notes physicien à tout moment.",
        "Le bouton « Imprimer » crée une belle fiche récapitulative sur fond blanc qu'Élise peut garder pour son dossier Cap'ten !"
      ]
    });

    /* --- Build 9 Question Slides (Indices 1..9) --- */
    content.questions.forEach((q) => {
      const slide = document.createElement('section');
      slide.className = 'slide';
      slide.dataset.slideId = q.id;
      slide.innerHTML = `
        <div class="q-layout">
          <div class="q-info-col">
            <div class="q-meta-row">
              <span class="q-num-badge">Question ${q.number} / ${content.questions.length}</span>
              <span class="q-cat-chip">${esc(q.category)}</span>
            </div>
            <h2 class="q-heading">${esc(q.question)}</h2>
            <div class="q-answer-box">${esc(q.answerSimple)}</div>
            <ul class="q-points">
              ${q.keyPoints.map(pt => `
                <li class="q-point">
                  <span class="q-point-icon">${esc(pt.icon)}</span>
                  <span><strong>${esc(pt.lead)}</strong> ${esc(pt.text)}</span>
                </li>
              `).join('')}
            </ul>
            <div class="q-analogy">
              <div class="q-analogy-title">💡 ${esc(q.analogy.title)}</div>
              <p class="q-analogy-text">${esc(q.analogy.text)}</p>
            </div>
            <div class="q-funfact">
              <span class="q-funfact-label">Le sais-tu ? ✨</span>${esc(q.funFact)}
            </div>
          </div>

          <div class="q-sim-col">
            <div class="sim-topbar">
              <div class="sim-hint">
                <span class="sim-live-dot"></span>
                <span>${esc(q.interactionHint)}</span>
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
        label: `Question ${q.number} / ${content.questions.length} — ${q.shortTitle}`,
        notes: q.physicistNotes || []
      });
    });

    /* --- Build Quiz Slide (Index 10) --- */
    const quizSlide = document.createElement('section');
    quizSlide.className = 'slide';
    quizSlide.dataset.slideId = 'quiz';
    let quizScore = 0;
    let quizAnswered = 0;

    quizSlide.innerHTML = `
      <div class="quiz-layout">
        <div class="quiz-header">
          <h2>🌟 Le Défi Cap'ten d'Élise !</h2>
          <p>5 mini-questions rigolotes pour vérifier tes super-pouvoirs d'astrophysicienne</p>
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
          <button class="btn-secondary" id="quiz-reset">🔄 Recommencer le quiz</button>
        </div>
      </div>
    `;
    viewport.appendChild(quizSlide);
    slidesMeta.push({
      id: 'quiz',
      el: quizSlide,
      pillLabel: 'Quiz',
      special: true,
      label: "Le Défi Cap'ten d'Élise",
      notes: [
        "Moment ludique à la fin de l'interview pour laisser Élise cliquer sur les réponses et repartir fière de tout ce qu'elle a retenu !",
        "Vous pouvez réinitialiser le quiz à tout moment si elle veut le refaire ou le montrer à sa classe."
      ]
    });

    // Quiz interaction
    const scoreBar = quizSlide.querySelector('#quiz-score-bar');
    function resetQuiz() {
      quizScore = 0;
      quizAnswered = 0;
      scoreBar.textContent = `Score : 0 / ${QUIZ_ITEMS.length}`;
      quizSlide.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.disabled = false;
        btn.classList.remove('is-correct', 'is-wrong');
      });
      QUIZ_ITEMS.forEach((_, qi) => {
        const fb = quizSlide.querySelector(`#quiz-fb-${qi}`);
        if (fb) fb.textContent = '';
      });
    }

    quizSlide.addEventListener('click', (e) => {
      const btn = e.target.closest('.quiz-opt');
      if (!btn || btn.disabled) return;
      const qi = Number(btn.dataset.qi);
      const oi = Number(btn.dataset.oi);
      const item = QUIZ_ITEMS[qi];
      const card = btn.closest('.quiz-card');
      const allBtns = card.querySelectorAll('.quiz-opt');
      allBtns.forEach(b => { b.disabled = true; });
      quizAnswered += 1;

      const fb = card.querySelector(`#quiz-fb-${qi}`);
      if (oi === item.correct) {
        btn.classList.add('is-correct');
        quizScore += 1;
        fb.textContent = `✅ ${item.explain}`;
      } else {
        btn.classList.add('is-wrong');
        allBtns[item.correct].classList.add('is-correct');
        fb.textContent = `✨ Presque ! ${item.explain}`;
      }

      const suffix = quizAnswered === QUIZ_ITEMS.length
        ? (quizScore === QUIZ_ITEMS.length ? ' — 🏆 Sans-faute, vraie astrophysicienne !' : ' — 🌟 Super boulot Élise !')
        : '';
      scoreBar.textContent = `Score : ${quizScore} / ${QUIZ_ITEMS.length}${suffix}`;
    });
    quizSlide.querySelector('#quiz-reset').addEventListener('click', resetQuiz);

    /* --- Build Personal Bonus Slide (Index 11) --- */
    const bonus = content.personalBonus;
    const bonusSlide = document.createElement('section');
    bonusSlide.className = 'slide';
    bonusSlide.dataset.slideId = 'bonus';
    bonusSlide.innerHTML = `
      <div class="bonus-layout">
        <div class="bonus-hero">
          <h2>🎤 ${esc(bonus.title)}</h2>
          <p>${esc(bonus.subtitle)}</p>
        </div>
        <div class="bonus-grid">
          <div class="bonus-col">
            <h3>⭐ « Avez-vous une étoile préférée ? »</h3>
            ${bonus.favoriteStars.map(s => `
              <div class="bonus-item">
                <strong>${esc(s.name)}</strong>
                ${esc(s.pitch)}
              </div>
            `).join('')}
          </div>
          <div class="bonus-col">
            <h3>💖 «&nbsp;Quel nom donner à une étoile&nbsp;?&nbsp;»</h3>
            ${bonus.starNameIdeas.map(idea => `
              <div class="bonus-item">${esc(idea)}</div>
            `).join('')}
          </div>
          <div class="bonus-col">
            <h3>😄 « Une anecdote rigolote sur les étoiles ? »</h3>
            ${bonus.funnyAnecdotes.map(a => `
              <div class="bonus-item">
                <strong>${esc(a.title)}</strong>
                ${esc(a.story)}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    viewport.appendChild(bonusSlide);
    slidesMeta.push({
      id: 'bonus',
      el: bonusSlide,
      pillLabel: 'Bonus',
      special: true,
      label: 'Bonus — Questions personnelles & anecdotes',
      notes: [
        "La maîtresse d'Élise a écrit « J'adore ♥ » juste à côté de sa question sur le nom d'une étoile : c'est le moment parfait pour proposer de l'appeler « Élise » ou « Cap'ten Élise » !",
        "L'anecdote du four à micro-ondes de l'observatoire de Parkes fait rire tous les enfants de 12 ans à coup sûr."
      ]
    });

    /* --- Build Navigation Pills --- */
    slidesMeta.forEach((meta, idx) => {
      const btn = document.createElement('button');
      btn.className = 'nav-pill' + (meta.special ? ' nav-pill--special' : '');
      btn.textContent = meta.pillLabel;
      if (meta.pillTitle) btn.title = meta.pillTitle;
      btn.addEventListener('click', () => goTo(idx));
      navPills.appendChild(btn);
      meta.pillEl = btn;
    });

    /* --- Populate Print Sheet --- */
    if (printSheet) {
      printSheet.innerHTML = `
        <div class="print-header">
          <h1>✨ ${esc(content.meta.title)} — Fiche Cap'ten d'Élise</h1>
          <p>Récapitulatif des 9 questions scientifiques sur les étoiles • Interview d'un physicien</p>
        </div>
        ${content.questions.map(q => `
          <article class="print-card">
            <h2>${q.number}. ${esc(q.question)}</h2>
            <p><strong>En bref :</strong> ${esc(q.answerSimple)}</p>
            <ul class="print-points">
              ${q.keyPoints.map(pt => `<li><strong>${esc(pt.lead)}</strong> ${esc(pt.text)}</li>`).join('')}
            </ul>
            <div class="print-extra"><strong>💡 Image pour comprendre :</strong> ${esc(q.analogy.text)}</div>
            <div class="print-extra"><strong>✨ Le sais-tu ?</strong> ${esc(q.funFact)}</div>
          </article>
        `).join('')}
      `;
    }

    /* --- Slide Transition & Simulation Lifecycle --- */
    function updateNotes(meta) {
      if (!notesList) return;
      notesList.innerHTML = (meta.notes || []).map(n => `<li>${esc(n)}</li>`).join('');
    }

    function ensureSimMounted(id) {
      if (mountedSims.has(id)) return mountedSims.get(id);
      const factory = simsRegistry[id];
      const stageEl = document.getElementById(`stage-${id}`);
      const controlsEl = document.getElementById(`controls-${id}`);
      if (typeof factory === 'function' && stageEl && controlsEl) {
        try {
          const ctrl = factory(stageEl, controlsEl);
          mountedSims.set(id, ctrl);
          return ctrl;
        } catch (err) {
          console.error(`Erreur lors du montage de la simulation ${id}:`, err);
        }
      }
      return null;
    }

    function goTo(idx) {
      const clamped = Math.max(0, Math.min(slidesMeta.length - 1, idx));
      const prevMeta = slidesMeta[currentIdx];
      const nextMeta = slidesMeta[clamped];

      // Stop previous animation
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
        try {
          nextMeta.pillEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        } catch (_) {}
      }

      // Start active animation after layout settles
      if (nextMeta.id === 'cover' && coverOrbCtrl) {
        coverOrbCtrl.start();
      } else if (nextMeta.id.startsWith('q')) {
        requestAnimationFrame(() => {
          const ctrl = ensureSimMounted(nextMeta.id);
          if (ctrl && typeof ctrl.start === 'function') ctrl.start();
        });
      }

      // Update footer progress & arrows
      prevBtn.disabled = currentIdx === 0;
      nextBtn.disabled = currentIdx === slidesMeta.length - 1;
      progressLabel.textContent = nextMeta.label;
      const pct = slidesMeta.length > 1 ? (currentIdx / (slidesMeta.length - 1)) * 100 : 100;
      progressFill.style.width = `${pct}%`;

      updateNotes(nextMeta);
    }

    /* --- Event Listeners --- */
    coverSlide.querySelector('#start-journey').addEventListener('click', () => goTo(1));
    coverSlide.querySelector('#open-quiz-cover').addEventListener('click', () => goTo(10));
    coverSlide.querySelectorAll('.cover-q-card').forEach(card => {
      card.addEventListener('click', () => goTo(Number(card.dataset.jump)));
    });

    brandBtn.addEventListener('click', () => goTo(0));
    prevBtn.addEventListener('click', () => goTo(currentIdx - 1));
    nextBtn.addEventListener('click', () => goTo(currentIdx + 1));

    function toggleNotes() {
      const open = notesDrawer.classList.toggle('is-open');
      notesBtn.classList.toggle('is-active', open);
    }
    notesBtn.addEventListener('click', toggleNotes);
    notesClose.addEventListener('click', () => {
      notesDrawer.classList.remove('is-open');
      notesBtn.classList.remove('is-active');
    });

    printBtn.addEventListener('click', () => window.print());

    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen && document.exitFullscreen().catch(() => {});
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goTo(currentIdx + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goTo(currentIdx - 1);
      } else if (e.key === 'n' || e.key === 'N') {
        toggleNotes();
      } else if (e.key === 'f' || e.key === 'F') {
        fullscreenBtn.click();
      } else if (e.key === 'Home') {
        goTo(0);
      } else if (e.key >= '1' && e.key <= '9') {
        goTo(Number(e.key));
      }
    });

    // Expose safe debug/navigation handle
    window.ELISE_DECK = { goTo, count: () => slidesMeta.length, current: () => currentIdx };

    // Initialize on cover (or hash like #q3)
    const hash = window.location.hash.replace('#', '');
    const hashIdx = slidesMeta.findIndex(m => m.id === hash);
    goTo(hashIdx >= 0 ? hashIdx : 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
