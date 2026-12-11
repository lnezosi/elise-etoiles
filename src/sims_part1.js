(function () {
  'use strict';

  window.ELISE_SIMS = window.ELISE_SIMS || {};

  var FONT_FAMILY = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  // ---------------------------------------------------------------------------
  // Shared Utilities
  // ---------------------------------------------------------------------------

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function lerpRGB(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  function rgba(rgb, a) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  // Deterministic PRNG for stable starfields & particles
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function createStarfield(count, seed) {
    var rnd = makeRng(seed);
    var stars = [];
    var tints = [
      [225, 238, 255],
      [255, 246, 224],
      [190, 218, 255],
      [255, 224, 195],
      [215, 205, 255]
    ];
    for (var i = 0; i < count; i++) {
      stars.push({
        nx: rnd(),
        ny: rnd(),
        r: 0.55 + Math.pow(rnd(), 2.2) * 1.85,
        phase: rnd() * Math.PI * 2,
        speed: 0.7 + rnd() * 2.2,
        baseAlpha: 0.25 + rnd() * 0.65,
        color: tints[Math.floor(rnd() * tints.length)]
      });
    }
    return stars;
  }

  function drawSpaceBg(ctx, w, h, stars, t, maxYRatio) {
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050918');
    bg.addColorStop(0.55, '#081026');
    bg.addColorStop(1, '#0c1430');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle deep nebula vignette
    var glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
    glow.addColorStop(0, 'rgba(38, 66, 145, 0.14)');
    glow.addColorStop(0.6, 'rgba(18, 28, 72, 0.06)');
    glow.addColorStop(1, 'rgba(5, 9, 24, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    var yLimit = maxYRatio ? h * maxYRatio : h;
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var sx = st.nx * w;
      var sy = st.ny * yLimit;
      var tw = 0.55 + 0.45 * Math.sin(t * st.speed + st.phase);
      var a = st.baseAlpha * tw;
      ctx.fillStyle = rgba(st.color, a);
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    if (rad < 0) rad = 0;
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawPill(ctx, text, cx, cy, opts) {
    opts = opts || {};
    var fontSize = opts.fontSize || 12.5;
    var fontWeight = opts.fontWeight || '600';
    var padX = opts.padX !== undefined ? opts.padX : 12;
    var padY = opts.padY !== undefined ? opts.padY : 6;
    var bg = opts.bg || 'rgba(10, 18, 42, 0.84)';
    var border = opts.border || 'rgba(148, 185, 255, 0.28)';
    var color = opts.color || '#eaf2ff';
    var maxW = opts.canvasW ? opts.canvasW - 16 : 9999;

    ctx.save();
    ctx.font = fontWeight + ' ' + fontSize + 'px ' + FONT_FAMILY;
    var metrics = ctx.measureText(text);
    var boxW = Math.min(metrics.width + padX * 2, maxW);
    var boxH = fontSize + padY * 2;
    var x = cx - boxW * 0.5;
    if (opts.align === 'left') x = cx;
    if (opts.align === 'right') x = cx - boxW;
    if (opts.canvasW) {
      x = clamp(x, 8, opts.canvasW - boxW - 8);
    }
    var y = cy - boxH * 0.5;
    if (opts.canvasH) {
      y = clamp(y, 8, opts.canvasH - boxH - 8);
    }

    roundRectPath(ctx, x, y, boxW, boxH, boxH * 0.5);
    ctx.fillStyle = bg;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + boxW * 0.5, y + boxH * 0.5 + 0.5, boxW - padX * 1.4);
    ctx.restore();

    return { x: x, y: y, w: boxW, h: boxH };
  }

  function makeBtn(label, opts) {
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sim-btn';
    if (opts.accent) btn.classList.add('sim-btn--accent');
    if (opts.active) btn.classList.add('is-active');
    btn.textContent = label;
    if (opts.onClick) btn.addEventListener('click', opts.onClick);
    return btn;
  }

  function makeSep() {
    var sep = document.createElement('span');
    sep.className = 'sim-sep';
    return sep;
  }

  function makeSlider(labelText, initialDisplay, min, max, step, value, onInput) {
    var group = document.createElement('div');
    group.className = 'sim-slider-group';

    var label = document.createElement('label');
    label.className = 'sim-label';
    label.appendChild(document.createTextNode(labelText + ' '));

    var valSpan = document.createElement('span');
    valSpan.className = 'sim-val';
    valSpan.textContent = initialDisplay;
    label.appendChild(valSpan);

    var input = document.createElement('input');
    input.type = 'range';
    input.className = 'sim-range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);

    input.addEventListener('input', function () {
      onInput(Number(input.value), valSpan);
    });

    group.appendChild(label);
    group.appendChild(input);

    return {
      el: group,
      input: input,
      valSpan: valSpan
    };
  }

  function createStage(stageEl, controlsEl, onDrawOnce) {
    stageEl.innerHTML = '';
    controlsEl.innerHTML = '';

    var canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    stageEl.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var state = { w: 0, h: 0, dpr: 1 };
    var ready = false;

    function resize() {
      var rect = stageEl.getBoundingClientRect();
      var w = Math.max(0, Math.floor(rect.width));
      var h = Math.max(0, Math.floor(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w !== state.w || h !== state.h || dpr !== state.dpr) {
        state.w = w;
        state.h = h;
        state.dpr = dpr;
        canvas.width = Math.max(1, Math.round(w * dpr));
        canvas.height = Math.max(1, Math.round(h * dpr));
      }
      if (ready && onDrawOnce && state.w > 10 && state.h > 10) {
        onDrawOnce();
      }
    }

    var ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(stageEl);
    }
    window.addEventListener('resize', resize);
    resize();
    ready = true;

    return {
      canvas: canvas,
      ctx: ctx,
      getSize: function () { return state; },
      resize: resize,
      cleanup: function () {
        ready = false;
        if (ro) ro.disconnect();
        window.removeEventListener('resize', resize);
      }
    };
  }

  function createLoop(stepFn, renderFn) {
    var rafId = null;
    var running = false;
    var destroyed = false;
    var lastTime = 0;

    function tick(now) {
      if (!running || destroyed) return;
      if (!lastTime) lastTime = now;
      var dt = clamp((now - lastTime) / 1000, 0, 0.05);
      lastTime = now;
      stepFn(dt);
      renderFn();
      if (running && !destroyed) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    return {
      start: function () {
        if (running || destroyed) return;
        running = true;
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      },
      stop: function () {
        running = false;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      markDestroyed: function () {
        this.stop();
        destroyed = true;
      }
    };
  }

  // ===========================================================================
  // Q1 — Qu'est-ce qu'une étoile ? (Coupe vivante + types d'étoiles)
  // ===========================================================================
  window.ELISE_SIMS.q1 = function (stageEl, controlsEl) {
    var STARS_BG = createStarfield(110, 101);

    var STAR_TYPES = {
      red: {
        name: 'Naine rouge',
        tempLabel: '3 000 °C',
        coreTemp: '8M °C',
        relR: 0.74,
        activity: 0.65,
        core: [255, 224, 165],
        mid: [255, 118, 56],
        edge: [195, 36, 26],
        corona: [255, 76, 46],
        prominence: [255, 100, 62],
        radiative: [242, 132, 62],
        convective: [215, 68, 36],
        badgeBorder: 'rgba(255, 110, 80, 0.5)'
      },
      yellow: {
        name: 'Soleil jaune',
        tempLabel: '5 500 °C',
        coreTemp: '15M °C',
        relR: 1.0,
        activity: 1.0,
        core: [255, 253, 232],
        mid: [255, 202, 72],
        edge: [238, 114, 24],
        corona: [255, 182, 58],
        prominence: [255, 150, 48],
        radiative: [255, 178, 66],
        convective: [236, 108, 30],
        badgeBorder: 'rgba(255, 200, 85, 0.5)'
      },
      blue: {
        name: 'Géante bleue',
        tempLabel: '25 000 °C',
        coreTemp: '40M °C',
        relR: 1.2,
        activity: 1.55,
        core: [248, 253, 255],
        mid: [145, 210, 255],
        edge: [48, 122, 255],
        corona: [92, 174, 255],
        prominence: [130, 212, 255],
        radiative: [110, 188, 255],
        convective: [60, 128, 245],
        badgeBorder: 'rgba(110, 195, 255, 0.6)'
      }
    };

    var selectedType = 'yellow';
    var cutawayOpen = false;
    var cutawayT = 0; // smooth 0..1

    // Current interpolated visual state
    var cur = {
      relR: STAR_TYPES.yellow.relR,
      activity: STAR_TYPES.yellow.activity,
      core: STAR_TYPES.yellow.core.slice(),
      mid: STAR_TYPES.yellow.mid.slice(),
      edge: STAR_TYPES.yellow.edge.slice(),
      corona: STAR_TYPES.yellow.corona.slice(),
      prominence: STAR_TYPES.yellow.prominence.slice(),
      radiative: STAR_TYPES.yellow.radiative.slice(),
      convective: STAR_TYPES.yellow.convective.slice()
    };

    // Seeded granules & solar prominences
    var rng = makeRng(1142);
    var granules = [];
    for (var i = 0; i < 42; i++) {
      granules.push({
        angle: rng() * Math.PI * 2,
        dist: Math.sqrt(rng()) * 0.88,
        r: 0.08 + rng() * 0.13,
        speed: (0.12 + rng() * 0.25) * (rng() < 0.5 ? 1 : -1),
        phase: rng() * Math.PI * 2,
        bright: rng() > 0.45
      });
    }

    var prominences = [];
    for (var p = 0; p < 6; p++) {
      prominences.push({
        baseAngle: (p / 6) * Math.PI * 2 + 0.35 + rng() * 0.25,
        span: 0.22 + rng() * 0.16,
        height: 0.18 + rng() * 0.16,
        phase: rng() * Math.PI * 2,
        speed: 0.9 + rng() * 0.9
      });
    }

    var time = 0;
    var stage = createStage(stageEl, controlsEl, function () { render(); });

    // Controls
    var cutBtn = makeBtn('Coupe intérieure', {
      onClick: function () {
        cutawayOpen = !cutawayOpen;
        cutBtn.classList.toggle('is-active', cutawayOpen);
      }
    });
    controlsEl.appendChild(cutBtn);
    controlsEl.appendChild(makeSep());

    var typeButtons = {};
    var typeDefs = [
      { key: 'red', label: 'Naine rouge (3 000 °C)' },
      { key: 'yellow', label: 'Soleil jaune (5 500 °C)' },
      { key: 'blue', label: 'Géante bleue (25 000 °C)' }
    ];
    typeDefs.forEach(function (td) {
      var b = makeBtn(td.label, {
        active: td.key === selectedType,
        onClick: function () {
          selectedType = td.key;
          Object.keys(typeButtons).forEach(function (k) {
            typeButtons[k].classList.toggle('is-active', k === selectedType);
          });
        }
      });
      typeButtons[td.key] = b;
      controlsEl.appendChild(b);
    });

    function step(dt) {
      time += dt;
      var target = STAR_TYPES[selectedType];
      var k = 1 - Math.exp(-dt * 4.5);
      cur.relR = lerp(cur.relR, target.relR, k);
      cur.activity = lerp(cur.activity, target.activity, k);
      cur.core = lerpRGB(cur.core, target.core, k);
      cur.mid = lerpRGB(cur.mid, target.mid, k);
      cur.edge = lerpRGB(cur.edge, target.edge, k);
      cur.corona = lerpRGB(cur.corona, target.corona, k);
      cur.prominence = lerpRGB(cur.prominence, target.prominence, k);
      cur.radiative = lerpRGB(cur.radiative, target.radiative, k);
      cur.convective = lerpRGB(cur.convective, target.convective, k);

      var cutTarget = cutawayOpen ? 1 : 0;
      cutawayT = lerp(cutawayT, cutTarget, 1 - Math.exp(-dt * 6));
      if (Math.abs(cutawayT - cutTarget) < 0.002) cutawayT = cutTarget;
    }

    function drawArrow(ctx, x1, y1, x2, y2, color, width) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      var len = Math.hypot(dx, dy);
      if (len < 6) return;
      var ang = Math.atan2(dy, dx);
      var wLine = width || 4.4;
      var head = Math.min(16, Math.max(11, wLine * 3.1), len * 0.42);
      var shaftEndX = x2 - Math.cos(ang) * (head * 0.72);
      var shaftEndY = y2 - Math.sin(ang) * (head * 0.72);

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Subtle dark outline so gold/violet arrows pop sharply against bright star plasma
      ctx.strokeStyle = 'rgba(6, 10, 26, 0.72)';
      ctx.lineWidth = wLine + 3.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(shaftEndX, shaftEndY);
      ctx.stroke();

      // Colored shaft
      ctx.strokeStyle = color;
      ctx.lineWidth = wLine;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(shaftEndX, shaftEndY);
      ctx.stroke();

      // Bold triangular arrowhead with crisp dark outline
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - Math.cos(ang - 0.48) * head, y2 - Math.sin(ang - 0.48) * head);
      ctx.lineTo(x2 - Math.cos(ang + 0.48) * head, y2 - Math.sin(ang + 0.48) * head);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(6, 10, 26, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    function render() {
      var sz = stage.getSize();
      var w = sz.w, h = sz.h;
      if (w < 10 || h < 10) return;

      var ctx = stage.ctx;
      ctx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);

      drawSpaceBg(ctx, w, h, STARS_BG, time);

      var targetType = STAR_TYPES[selectedType];
      var compact = w < 620;
      var cutEase = easeInOutCubic(cutawayT);

      // Center shifts smoothly left when cutaway opens to give generous room to callout labels
      var cx = lerp(w * 0.5, compact ? w * 0.36 : w * 0.39, cutEase);
      var cy = h * 0.51;
      var baseR = Math.min(w * (compact ? 0.215 : 0.23), h * 0.265);
      // Slightly moderate radius when cutaway is open on giant blue star so nothing collides
      var R = baseR * lerp(cur.relR, clamp(cur.relR, 0.82, 1.06), cutEase * 0.55);

      // 1. Soft multi-layer corona glow
      var pulse = 1 + 0.035 * Math.sin(time * 2.2 * cur.activity);
      var coronaR = R * 2.15 * pulse;
      var corGrad = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, Math.max(1, coronaR));
      corGrad.addColorStop(0, rgba(cur.corona, 0.48));
      corGrad.addColorStop(0.35, rgba(cur.corona, 0.20));
      corGrad.addColorStop(0.7, rgba(cur.edge, 0.06));
      corGrad.addColorStop(1, rgba(cur.edge, 0));
      ctx.fillStyle = corGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coronaR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle animated coronal rays
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.045 * cur.activity);
      for (var rIdx = 0; rIdx < 12; rIdx++) {
        var rayAng = (rIdx / 12) * Math.PI * 2;
        var rayLen = R * (1.42 + 0.22 * Math.sin(time * 1.4 + rIdx * 1.7));
        ctx.save();
        ctx.rotate(rayAng);
        var rg = ctx.createLinearGradient(R * 0.9, 0, rayLen, 0);
        rg.addColorStop(0, rgba(cur.corona, 0.16));
        rg.addColorStop(1, rgba(cur.corona, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(R * 0.9, -R * 0.08);
        ctx.lineTo(rayLen, 0);
        ctx.lineTo(R * 0.9, R * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 2. Animated solar prominences / flares
      var wedgeCenter = -0.14 * Math.PI;
      var wedgeHalf = 0.28 * Math.PI * cutEase;
      var wStart = wedgeCenter - wedgeHalf;
      var wEnd = wedgeCenter + wedgeHalf;

      for (var pIdx = 0; pIdx < prominences.length; pIdx++) {
        var pr = prominences[pIdx];
        var aMid = pr.baseAngle + Math.sin(time * 0.25 + pr.phase) * 0.08;
        // Skip prominence if inside open cutaway wedge
        var normA = Math.atan2(Math.sin(aMid - wedgeCenter), Math.cos(aMid - wedgeCenter));
        var hideFactor = cutEase > 0.05 && Math.abs(normA) < wedgeHalf + 0.2 ? 1 - cutEase : 1;
        if (hideFactor <= 0.02) continue;

        var flareWave = 0.55 + 0.45 * Math.sin(time * pr.speed * cur.activity + pr.phase);
        var lift = R * (1 + pr.height * cur.activity * (0.65 + 0.55 * flareWave));
        var a1 = aMid - pr.span * 0.5;
        var a2 = aMid + pr.span * 0.5;

        var x1 = cx + Math.cos(a1) * R * 0.97;
        var y1 = cy + Math.sin(a1) * R * 0.97;
        var x2 = cx + Math.cos(a2) * R * 0.97;
        var y2 = cy + Math.sin(a2) * R * 0.97;
        var cpx = cx + Math.cos(aMid) * lift * 1.15;
        var cpy = cy + Math.sin(aMid) * lift * 1.15;

        ctx.save();
        ctx.strokeStyle = rgba(cur.prominence, (0.35 + 0.45 * flareWave) * hideFactor);
        ctx.lineWidth = (2.2 + 2.2 * flareWave) * (R / 90);
        ctx.lineCap = 'round';
        ctx.shadowColor = rgba(cur.corona, 0.8);
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cpx, cpy, x2, y2);
        ctx.stroke();

        // Traveling plasma knot along flare arc
        var kt = (time * 0.45 * cur.activity + pr.phase) % 1;
        var omt = 1 - kt;
        var kx = omt * omt * x1 + 2 * omt * kt * cpx + kt * kt * x2;
        var ky = omt * omt * y1 + 2 * omt * kt * cpy + kt * kt * y2;
        ctx.fillStyle = rgba(cur.core, 0.85 * hideFactor * Math.sin(kt * Math.PI));
        ctx.beginPath();
        ctx.arc(kx, ky, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Star photosphere body (clipped outside cutaway wedge)
      ctx.save();
      ctx.beginPath();
      if (cutEase > 0.01) {
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, wEnd, wStart + Math.PI * 2, false);
        ctx.closePath();
      } else {
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
      }
      ctx.clip();

      var bodyGrad = ctx.createRadialGradient(
        cx - R * 0.25, cy - R * 0.25, R * 0.05,
        cx, cy, Math.max(1, R)
      );
      bodyGrad.addColorStop(0, rgba(cur.core, 1));
      bodyGrad.addColorStop(0.42, rgba(cur.mid, 1));
      bodyGrad.addColorStop(0.84, rgba(cur.edge, 1));
      bodyGrad.addColorStop(1, rgba(lerpRGB(cur.edge, [30, 8, 5], 0.35), 1));
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);

      // Rippling plasma granules
      for (var gIdx = 0; gIdx < granules.length; gIdx++) {
        var gr = granules[gIdx];
        var gAng = gr.angle + time * gr.speed * 0.45 * cur.activity;
        var gDist = gr.dist * R * (0.94 + 0.06 * Math.sin(time * 1.7 + gr.phase));
        var gx = cx + Math.cos(gAng) * gDist;
        var gy = cy + Math.sin(gAng) * gDist;
        var gRad = Math.max(2, gr.r * R * (0.85 + 0.22 * Math.sin(time * 2.4 * cur.activity + gr.phase)));
        var gGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gRad);
        if (gr.bright) {
          gGrad.addColorStop(0, rgba(cur.core, 0.32));
          gGrad.addColorStop(1, rgba(cur.mid, 0));
        } else {
          gGrad.addColorStop(0, rgba(cur.edge, 0.28));
          gGrad.addColorStop(1, rgba(cur.edge, 0));
        }
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, gRad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle bright limb rim
      ctx.strokeStyle = rgba(cur.core, 0.38);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 4. Cutaway Interior Wedge
      if (cutEase > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, wStart, wEnd, false);
        ctx.closePath();
        ctx.clip();

        // Layer 4: Photosphere rim (0.93..1.0 R)
        ctx.fillStyle = rgba(cur.mid, 1);
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();

        // Layer 3: Zone convective (0.68..0.93 R)
        var convGrad = ctx.createRadialGradient(cx, cy, R * 0.66, cx, cy, Math.max(1, R * 0.94));
        convGrad.addColorStop(0, rgba(cur.radiative, 1));
        convGrad.addColorStop(0.55, rgba(cur.convective, 1));
        convGrad.addColorStop(1, rgba(cur.edge, 1));
        ctx.fillStyle = convGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.93, 0, Math.PI * 2);
        ctx.fill();

        // Animated convection loops inside convective zone
        ctx.strokeStyle = rgba(cur.core, 0.42);
        ctx.lineWidth = 1.5;
        for (var cLoop = 0; cLoop < 5; cLoop++) {
          var la = lerp(wStart + 0.14, wEnd - 0.14, (cLoop + 0.5) / 5);
          var lDist = R * 0.805;
          var lx = cx + Math.cos(la) * lDist;
          var ly = cy + Math.sin(la) * lDist;
          var lRad = R * 0.085;
          var spin = time * 1.8 * cur.activity * (cLoop % 2 === 0 ? 1 : -1);
          ctx.beginPath();
          ctx.arc(lx, ly, lRad, spin, spin + Math.PI * 1.35);
          ctx.stroke();
        }

        // Layer 2: Zone radiative (0.30..0.68 R)
        var radGrad = ctx.createRadialGradient(cx, cy, R * 0.28, cx, cy, Math.max(1, R * 0.68));
        radGrad.addColorStop(0, rgba(cur.core, 0.98));
        radGrad.addColorStop(0.5, rgba(cur.radiative, 0.98));
        radGrad.addColorStop(1, rgba(lerpRGB(cur.radiative, cur.convective, 0.45), 1));
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
        ctx.fill();

        // Radiative diffusing photon sparkles
        for (var ph = 0; ph < 8; ph++) {
          var pt = ((time * 0.35 + ph * 0.13) % 1);
          var pa = lerp(wStart + 0.12, wEnd - 0.12, ((ph * 0.37) % 1));
          var prDist = lerp(R * 0.32, R * 0.65, pt);
          var zig = Math.sin(pt * 18 + ph) * 3.5;
          var px = cx + Math.cos(pa) * prDist - Math.sin(pa) * zig;
          var py = cy + Math.sin(pa) * prDist + Math.cos(pa) * zig;
          ctx.fillStyle = 'rgba(255, 255, 255,' + (0.75 * Math.sin(pt * Math.PI)).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(px, py, 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Layer 1: Noyau (0..0.30 R)
        var corePulse = R * (0.30 + 0.015 * Math.sin(time * 5));
        var coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, corePulse));
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.55, rgba(cur.core, 1));
        coreGrad.addColorStop(1, rgba(cur.mid, 0.95));
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, corePulse, 0, Math.PI * 2);
        ctx.fill();

        // Crisp concentric divider rings
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        [0.30, 0.68, 0.93].forEach(function (frac) {
          ctx.beginPath();
          ctx.arc(cx, cy, R * frac, wStart, wEnd);
          ctx.stroke();
        });

        ctx.restore();

        // Wedge border edges for 3D crispness
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(wStart) * R, cy + Math.sin(wStart) * R);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + Math.cos(wEnd) * R, cy + Math.sin(wEnd) * R);
        ctx.stroke();
        ctx.restore();

        // 5. Force Balance Arrows (Gravité inward vs Pression outward — collinear & head-to-head!)
        if (cutEase > 0.25) {
          var forceAlpha = clamp((cutEase - 0.25) / 0.75, 0, 1);
          var osc = Math.sin(time * 3.0) * 2.5;
          var arrowAngles = [Math.PI * 0.76, Math.PI * 1.16];
          ctx.save();
          ctx.globalAlpha = forceAlpha;
          for (var fa = 0; fa < arrowAngles.length; fa++) {
            var a = arrowAngles[fa];
            var cosA = Math.cos(a), sinA = Math.sin(a);

            // Exact collinear counterbalanced pair meeting head-to-head at the star's surface (R)
            var gStart = R * 1.50 - osc;
            var gEnd = R * 1.04 - osc * 0.35;
            drawArrow(
              ctx,
              cx + cosA * gStart, cy + sinA * gStart,
              cx + cosA * gEnd, cy + sinA * gEnd,
              '#a78bfa', 4.6
            );

            var pStart = R * 0.44 + osc;
            var pEnd = R * 0.96 + osc * 0.35;
            drawArrow(
              ctx,
              cx + cosA * pStart, cy + sinA * pStart,
              cx + cosA * pEnd, cy + sinA * pEnd,
              '#fde047', 4.6
            );

            // Subtle equilibrium glow dot right where both forces counterbalance at the rim
            var eqX = cx + cosA * R;
            var eqY = cy + sinA * R;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.beginPath();
            ctx.arc(eqX, eqY, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Compact balance legend on left/bottom-left
          var legY = h - 62;
          drawPill(ctx, '→ Gravité   ⚖️   Pression ←', compact ? w * 0.27 : w * 0.24, legY, {
            fontSize: compact ? 11.5 : 12.5,
            bg: 'rgba(14, 22, 52, 0.90)',
            border: 'rgba(167, 139, 250, 0.50)',
            color: '#e9e4ff',
            canvasW: w,
            canvasH: h
          });
          ctx.restore();
        }

        // 6. Right-side Layer Callouts (4 non-overlapping rows)
        if (cutEase > 0.35) {
          var labelAlpha = clamp((cutEase - 0.35) / 0.65, 0, 1);
          ctx.save();
          ctx.globalAlpha = labelAlpha;

          var layers = [
            { title: 'Photosphère', sub: 'Surface (' + targetType.tempLabel + ')', rFrac: 0.96, ang: wStart + (wEnd - wStart) * 0.22, dot: '#fde68a' },
            { title: 'Zone convective', sub: 'Gaz bouillonnant', rFrac: 0.80, ang: wStart + (wEnd - wStart) * 0.46, dot: '#fb923c' },
            { title: 'Zone radiative', sub: 'Lumière diffusée', rFrac: 0.49, ang: wStart + (wEnd - wStart) * 0.68, dot: '#fbbf24' },
            { title: 'Noyau (' + targetType.coreTemp + ')', sub: 'Fusion nucléaire', rFrac: 0.16, ang: wStart + (wEnd - wStart) * 0.82, dot: '#ffffff' }
          ];

          var labelX = Math.min(w - (compact ? 148 : 178), cx + R + (compact ? 22 : 38));
          var boxW = Math.min(compact ? 140 : 168, w - labelX - 10);
          var rowSpacing = clamp((h - 140) / 4, 42, 56);
          var startY = cy - rowSpacing * 1.5;

          for (var lIdx = 0; lIdx < layers.length; lIdx++) {
            var lyInfo = layers[lIdx];
            var px = cx + Math.cos(lyInfo.ang) * R * lyInfo.rFrac;
            var py = cy + Math.sin(lyInfo.ang) * R * lyInfo.rFrac;
            var rowY = startY + lIdx * rowSpacing;

            // Pointer line
            ctx.strokeStyle = 'rgba(210, 228, 255, 0.55)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(labelX - 10, rowY);
            ctx.lineTo(labelX, rowY);
            ctx.stroke();

            // Target dot
            ctx.fillStyle = lyInfo.dot;
            ctx.beginPath();
            ctx.arc(px, py, 3.2, 0, Math.PI * 2);
            ctx.fill();

            // Label card
            var cardH = 34;
            roundRectPath(ctx, labelX, rowY - cardH * 0.5, boxW, cardH, 8);
            ctx.fillStyle = 'rgba(10, 18, 44, 0.88)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(148, 185, 255, 0.30)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.font = '700 ' + (compact ? '11.5' : '12.5') + 'px ' + FONT_FAMILY;
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(lyInfo.title, labelX + 9, rowY - 6, boxW - 16);

            ctx.font = '500 ' + (compact ? '10.5' : '11') + 'px ' + FONT_FAMILY;
            ctx.fillStyle = '#94a3b8';
            ctx.fillText(lyInfo.sub, labelX + 9, rowY + 8, boxW - 16);
          }

          ctx.restore();
        }
      }

      // 7. Top star badge
      drawPill(
        ctx,
        '★ ' + targetType.name + '  •  Surface : ' + targetType.tempLabel,
        w * 0.5,
        24,
        {
          fontSize: compact ? 12.5 : 13.5,
          bg: 'rgba(10, 18, 44, 0.86)',
          border: targetType.badgeBorder,
          color: '#f8fafc',
          canvasW: w,
          canvasH: h
        }
      );

      // 8. Bottom fun-fact surprise badge
      drawPill(
        ctx,
        '💡 En physique, le bleu est plus chaud que le rouge !',
        w * 0.5,
        h - 24,
        {
          fontSize: compact ? 12 : 13,
          bg: 'rgba(14, 24, 58, 0.90)',
          border: 'rgba(96, 165, 250, 0.45)',
          color: '#dbeafe',
          canvasW: w,
          canvasH: h
        }
      );
    }

    var loop = createLoop(step, render);
    render();

    return {
      start: function () { loop.start(); },
      stop: function () { loop.stop(); },
      destroy: function () {
        loop.markDestroyed();
        stage.cleanup();
      }
    };
  };

  // ===========================================================================
  // Q2 — À quelle distance sont les étoiles ? (Course à la lumière + Échelle Orange)
  // ===========================================================================
  window.ELISE_SIMS.q2 = function (stageEl, controlsEl) {
    var STARS_BG = createStarfield(120, 202);

    var VEHICLES = {
      car: {
        name: 'Voiture',
        icon: 'car',
        speedLabel: '120 km/h',
        color: '#f97316',
        glow: [249, 115, 22],
        times: ['Départ', '4,4 mois', '142 ans', '~38 millions d\'ans', '~78 millions d\'ans', '~5 milliards d\'ans'],
        shortTimes: ['0', '4,4 mois', '142 ans', '~38M ans', '~78M ans', '~5 Md ans']
      },
      plane: {
        name: 'Avion',
        icon: 'plane',
        speedLabel: '900 km/h',
        color: '#38bdf8',
        glow: [56, 189, 248],
        times: ['Départ', '18 jours', '19 ans', '~4,5 millions d\'ans', '~10 millions d\'ans', '~650 millions d\'ans'],
        shortTimes: ['0', '18 j', '19 ans', '~4,5M ans', '~10M ans', '~650M ans']
      },
      rocket: {
        name: 'Fusée',
        icon: 'rocket',
        speedLabel: '40 000 km/h',
        color: '#f43f5e',
        glow: [244, 63, 94],
        times: ['Départ', '10 heures', '5 mois', '~110 000 ans', '~230 000 ans', '~15 millions d\'ans'],
        shortTimes: ['0', '10 h', '5 mois', '~110 000 ans', '~230 000 ans', '~15M ans']
      },
      light: {
        name: 'Lumière',
        icon: 'light',
        speedLabel: '300 000 km/s',
        color: '#fde047',
        glow: [253, 224, 71],
        times: ['Départ', '1,3 seconde', '8 minutes', '4,2 ans', '8,6 ans', '550 ans'],
        shortTimes: ['0', '1,3 s', '8 min', '4,2 ans', '8,6 ans', '550 ans']
      }
    };

    var MILESTONES = [
      { name: 'Terre', dist: '0', color: [59, 165, 255], r: 10, kind: 'earth' },
      { name: 'Lune', dist: '1,3 s', color: [203, 213, 225], r: 6.5, kind: 'moon' },
      { name: 'Soleil', dist: '8 min', color: [255, 200, 62], r: 13, kind: 'sun' },
      { name: 'Proxima', dist: '4,2 a.l.', color: [255, 110, 65], r: 9.5, kind: 'star' },
      { name: 'Sirius', dist: '8,6 a.l.', color: [175, 225, 255], r: 11.5, kind: 'brightstar' },
      { name: 'Bételgeuse', dist: '550 a.l.', color: [255, 86, 52], r: 15, kind: 'supergiant' }
    ];

    var selectedVehicle = 'light';
    var orangeMode = false;
    var raceProgress = 0; // 0 .. 5 (milestone index)
    var lastPassed = 0;
    var ripples = []; // { idx, age }
    var time = 0;

    var stage = createStage(stageEl, controlsEl, function () { render(); });

    // Controls
    var vehicleBtns = {};
    var vDefs = [
      { key: 'car', label: 'Voiture 120 km/h' },
      { key: 'plane', label: 'Avion 900 km/h' },
      { key: 'rocket', label: 'Fusée 40 000 km/h' },
      { key: 'light', label: 'Lumière ⚡ 300 000 km/s' }
    ];

    function resetRace() {
      raceProgress = 0;
      lastPassed = 0;
      ripples = [{ idx: 0, age: 0 }];
    }

    function updateControlClasses() {
      Object.keys(vehicleBtns).forEach(function (k) {
        vehicleBtns[k].classList.toggle('is-active', !orangeMode && k === selectedVehicle);
      });
      orangeBtn.classList.toggle('is-active', orangeMode);
    }

    vDefs.forEach(function (vd) {
      var b = makeBtn(vd.label, {
        active: vd.key === selectedVehicle,
        onClick: function () {
          selectedVehicle = vd.key;
          orangeMode = false;
          resetRace();
          updateControlClasses();
        }
      });
      vehicleBtns[vd.key] = b;
      controlsEl.appendChild(b);
    });

    controlsEl.appendChild(makeSep());

    var replayBtn = makeBtn('Rejouer', {
      accent: true,
      onClick: function () {
        orangeMode = false;
        resetRace();
        updateControlClasses();
      }
    });
    controlsEl.appendChild(replayBtn);

    var orangeBtn = makeBtn('Mode Échelle Orange', {
      onClick: function () {
        orangeMode = !orangeMode;
        updateControlClasses();
      }
    });
    controlsEl.appendChild(orangeBtn);

    resetRace();

    function step(dt) {
      time += dt;
      if (!orangeMode) {
        var speed = 0.58; // ~8.6s for full track 0..5
        if (raceProgress < MILESTONES.length - 1) {
          raceProgress = Math.min(MILESTONES.length - 1, raceProgress + dt * speed);
          var passedNow = Math.floor(raceProgress + 0.0001);
          if (passedNow > lastPassed) {
            for (var p = lastPassed + 1; p <= passedNow; p++) {
              ripples.push({ idx: p, age: 0 });
            }
            lastPassed = passedNow;
          }
        }
        for (var i = ripples.length - 1; i >= 0; i--) {
          ripples[i].age += dt;
          if (ripples[i].age > 1.4) ripples.splice(i, 1);
        }
      }
    }

    function drawMilestoneBody(ctx, x, y, m, active, t) {
      ctx.save();
      var glowR = m.r * (active ? 2.8 : 1.9);
      var g = ctx.createRadialGradient(x, y, m.r * 0.2, x, y, Math.max(1, glowR));
      g.addColorStop(0, rgba(m.color, active ? 0.72 : 0.35));
      g.addColorStop(0.55, rgba(m.color, active ? 0.22 : 0.09));
      g.addColorStop(1, rgba(m.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Core sphere
      var sg = ctx.createRadialGradient(x - m.r * 0.3, y - m.r * 0.3, m.r * 0.1, x, y, m.r);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.45, rgba(m.color, 1));
      sg.addColorStop(1, rgba(lerpRGB(m.color, [10, 15, 35], 0.45), 1));
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();

      if (m.kind === 'earth') {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.75)';
        ctx.beginPath();
        ctx.arc(x - 2.5, y - 1, 3.2, 0, Math.PI * 2);
        ctx.arc(x + 3.2, y + 2.2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.kind === 'brightstar') {
        // 4-point diffraction spikes for Sirius
        var sp = m.r * (1.7 + 0.2 * Math.sin(t * 4));
        ctx.strokeStyle = 'rgba(220, 245, 255, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x - sp, y); ctx.lineTo(x + sp, y);
        ctx.moveTo(x, y - sp); ctx.lineTo(x, y + sp);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawShip(ctx, x, y, veh, t) {
      ctx.save();
      // Glowing trail behind ship
      var trailLen = veh.icon === 'light' ? 56 : 36;
      var tg = ctx.createLinearGradient(x - trailLen, y, x, y);
      tg.addColorStop(0, rgba(veh.glow, 0));
      tg.addColorStop(1, rgba(veh.glow, 0.85));
      ctx.strokeStyle = tg;
      ctx.lineWidth = veh.icon === 'light' ? 4 : 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - trailLen, y);
      ctx.lineTo(x, y);
      ctx.stroke();

      // Pulsing halo
      var hr = 14 + 3 * Math.sin(t * 8);
      var hg = ctx.createRadialGradient(x, y, 2, x, y, hr);
      hg.addColorStop(0, rgba(veh.glow, 0.85));
      hg.addColorStop(1, rgba(veh.glow, 0));
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(x, y, hr, 0, Math.PI * 2);
      ctx.fill();

      // Vehicle emblem
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = veh.color;
      ctx.lineWidth = 1.6;
      if (veh.icon === 'light') {
        // Diamond photon star
        ctx.beginPath();
        ctx.moveTo(x + 9, y);
        ctx.lineTo(x, y - 5);
        ctx.lineTo(x - 7, y);
        ctx.lineTo(x, y + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (veh.icon === 'rocket') {
        ctx.beginPath();
        ctx.moveTo(x + 10, y);
        ctx.lineTo(x - 5, y - 5);
        ctx.lineTo(x - 2, y);
        ctx.lineTo(x - 5, y + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (veh.icon === 'plane') {
        ctx.beginPath();
        ctx.moveTo(x + 9, y);
        ctx.lineTo(x - 2, y - 7);
        ctx.lineTo(x - 1, y - 2);
        ctx.lineTo(x - 8, y - 2);
        ctx.lineTo(x - 8, y + 2);
        ctx.lineTo(x - 1, y + 2);
        ctx.lineTo(x - 2, y + 7);
        ctx.closePath();
        ctx.fill();
      } else {
        // Stylized space-car capsule
        roundRectPath(ctx, x - 8, y - 4, 16, 8, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawOrangeFruit(ctx, x, y, r, isProxima) {
      ctx.save();
      // Soft halo
      var halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.9);
      halo.addColorStop(0, isProxima ? 'rgba(255, 110, 50, 0.35)' : 'rgba(255, 165, 35, 0.40)');
      halo.addColorStop(1, 'rgba(255, 140, 30, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Citrus sphere
      var og = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
      if (isProxima) {
        og.addColorStop(0, '#ffb56b');
        og.addColorStop(0.5, '#f97316');
        og.addColorStop(1, '#b91c1c');
      } else {
        og.addColorStop(0, '#fde047');
        og.addColorStop(0.45, '#fb923c');
        og.addColorStop(1, '#c2410c');
      }
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Tiny citrus dimples
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      for (var d = 0; d < 7; d++) {
        var da = d * 0.9 + 0.4;
        ctx.beginPath();
        ctx.arc(x + Math.cos(da) * r * 0.55, y + Math.sin(da) * r * 0.55, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cute green leaf on top
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.22, y - r * 0.98, r * 0.34, r * 0.15, -0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.85);
      ctx.lineTo(x + 2, y - r * 1.18);
      ctx.stroke();
      ctx.restore();
    }

    function renderRace(ctx, w, h) {
      var compact = w < 640;
      var veh = VEHICLES[selectedVehicle];

      // Top HUD card: selected vehicle + current milestone travel time
      var activeIdx = Math.min(MILESTONES.length - 1, Math.floor(raceProgress));
      var activeM = MILESTONES[activeIdx];
      var hudTitle = veh.name + ' (' + veh.speedLabel + ')';
      var hudTime = activeIdx === 0
        ? 'En route depuis la Terre…'
        : activeM.name + ' : ' + veh.times[activeIdx];

      var hudW = Math.min(w - 24, 480);
      var hudH = 54;
      var hudX = (w - hudW) * 0.5;
      var hudY = 14;
      roundRectPath(ctx, hudX, hudY, hudW, hudH, 12);
      ctx.fillStyle = 'rgba(10, 18, 44, 0.88)';
      ctx.fill();
      ctx.strokeStyle = rgba(veh.glow, 0.52);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 ' + (compact ? '12.5' : '13.5') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = veh.color;
      ctx.fillText(hudTitle, w * 0.5, hudY + 18);

      ctx.font = '600 ' + (compact ? '13' : '14.5') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(hudTime, w * 0.5, hudY + 38, hudW - 20);

      // Track geometry
      var padX = compact ? 42 : 64;
      var trackY = h * 0.56;
      var usableW = w - padX * 2;
      var xs = [];
      for (var i = 0; i < MILESTONES.length; i++) {
        xs.push(padX + (i / (MILESTONES.length - 1)) * usableW);
      }

      // Base track line
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 185, 255, 0.22)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xs[0], trackY);
      ctx.lineTo(xs[xs.length - 1], trackY);
      ctx.stroke();

      // Lit progress track
      var shipX = padX + (raceProgress / (MILESTONES.length - 1)) * usableW;
      var progGrad = ctx.createLinearGradient(xs[0], trackY, shipX, trackY);
      progGrad.addColorStop(0, rgba(veh.glow, 0.25));
      progGrad.addColorStop(1, rgba(veh.glow, 0.95));
      ctx.strokeStyle = progGrad;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(xs[0], trackY);
      ctx.lineTo(shipX, trackY);
      ctx.stroke();
      ctx.restore();

      // Expanding arrival ripples
      for (var r = 0; r < ripples.length; r++) {
        var rp = ripples[r];
        var rx = xs[rp.idx];
        var pNorm = rp.age / 1.4;
        var rad = MILESTONES[rp.idx].r + pNorm * 36;
        ctx.strokeStyle = rgba(veh.glow, (1 - pNorm) * 0.75);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, trackY, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw each milestone + crisp staggered badges (zero overlap!)
      for (var mIdx = 0; mIdx < MILESTONES.length; mIdx++) {
        var m = MILESTONES[mIdx];
        var mx = xs[mIdx];
        var reached = raceProgress >= mIdx - 0.02;

        drawMilestoneBody(ctx, mx, trackY, m, reached, time);

        // Milestone name & light-distance BELOW track
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '700 ' + (compact ? '11.5' : '12.5') + 'px ' + FONT_FAMILY;
        ctx.fillStyle = reached ? '#f8fafc' : '#94a3b8';
        ctx.fillText(m.name, mx, trackY + m.r + 10);

        ctx.font = '500 ' + (compact ? '10.5' : '11.5') + 'px ' + FONT_FAMILY;
        ctx.fillStyle = reached ? '#93c5fd' : '#64748b';
        ctx.fillText('(' + m.dist + ')', mx, trackY + m.r + 25);

        // Vehicle travel time badge ABOVE track (staggered heights so adjacent pills never collide)
        if (reached && mIdx > 0) {
          var badgeY = trackY - (mIdx % 2 === 1 ? 44 : 76);
          // Thin stem line connecting badge to milestone
          ctx.strokeStyle = rgba(veh.glow, 0.45);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(mx, trackY - m.r - 4);
          ctx.lineTo(mx, badgeY + 12);
          ctx.stroke();

          var timeLabel = compact ? veh.shortTimes[mIdx] : veh.times[mIdx];
          drawPill(ctx, timeLabel, mx, badgeY, {
            fontSize: compact ? 10.5 : 11.5,
            padX: compact ? 7 : 9,
            padY: 4,
            bg: 'rgba(12, 22, 52, 0.92)',
            border: rgba(veh.glow, 0.65),
            color: '#fffbeb',
            canvasW: w,
            canvasH: h
          });
        }
      }

      // Draw animated ship/photon beacon
      drawShip(ctx, shipX, trackY, veh, time);

      // Bottom educational caption
      drawPill(
        ctx,
        'Échelle logarithmique : Proxima est 270 000 fois plus loin que le Soleil !',
        w * 0.5,
        h - 24,
        {
          fontSize: compact ? 11.5 : 12.5,
          bg: 'rgba(10, 18, 44, 0.88)',
          border: 'rgba(148, 185, 255, 0.30)',
          color: '#cbd5e1',
          canvasW: w,
          canvasH: h
        }
      );
    }

    function renderOrangeScale(ctx, w, h) {
      var compact = w < 620;

      // Top title pill
      drawPill(ctx, '🍊 Modèle réduit : et si le Soleil avait la taille d\'une orange ?', w * 0.5, 26, {
        fontSize: compact ? 12.5 : 13.5,
        bg: 'rgba(14, 24, 56, 0.90)',
        border: 'rgba(251, 146, 60, 0.55)',
        color: '#ffedd5',
        canvasW: w,
        canvasH: h
      });

      var baseY = h * 0.60;
      var sunX = w * 0.16;
      var earthX = w * 0.36;
      var proxX = w * 0.84;

      var sunR = compact ? 24 : 30;
      var proxR = compact ? 16 : 20;

      // Ground/reference cosmic baseline
      ctx.strokeStyle = 'rgba(148, 185, 255, 0.20)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(sunX, baseY);
      ctx.lineTo(proxX, baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Short bracket arc: Soleil -> Terre (15 mètres)
      ctx.save();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.72)';
      ctx.lineWidth = 2;
      var midET = (sunX + earthX) * 0.5;
      ctx.beginPath();
      ctx.moveTo(sunX + sunR + 6, baseY - 6);
      ctx.quadraticCurveTo(midET, baseY - 38, earthX - 8, baseY - 6);
      ctx.stroke();
      drawPill(ctx, '15 mètres', midET, baseY - 34, {
        fontSize: compact ? 11 : 12,
        padX: 8,
        padY: 4,
        bg: 'rgba(12, 24, 56, 0.92)',
        border: 'rgba(96, 165, 250, 0.55)',
        color: '#bfdbfe',
        canvasW: w,
        canvasH: h
      });
      ctx.restore();

      // Grand sweeping arc: Soleil -> Proxima (4 000 km)
      var arcMidX = (sunX + proxX) * 0.5;
      var arcTopY = Math.max(76, baseY - (compact ? 118 : 148));
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(sunX, baseY - sunR - 10);
      ctx.quadraticCurveTo(arcMidX, arcTopY - 36, proxX, baseY - proxR - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated pulsing signal traveling along the 4 000 km arc
      var pt = (time * 0.32) % 1;
      var omt = 1 - pt;
      var sx = sunX, sy = baseY - sunR - 10;
      var cpx = arcMidX, cpy = arcTopY - 36;
      var ex = proxX, ey = baseY - proxR - 10;
      var bx = omt * omt * sx + 2 * omt * pt * cpx + pt * pt * ex;
      var by = omt * omt * sy + 2 * omt * pt * cpy + pt * pt * ey;

      var pg = ctx.createRadialGradient(bx, by, 1, bx, by, 14);
      pg.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
      pg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing distance badge at top of arc
      drawPill(ctx, '✈️ 4 000 km  •  Bruxelles ↔ Montréal / New York !', arcMidX, arcTopY - 2, {
        fontSize: compact ? 11.5 : 13,
        padX: 12,
        padY: 6,
        bg: 'rgba(30, 18, 48, 0.92)',
        border: 'rgba(251, 146, 60, 0.72)',
        color: '#fef08a',
        canvasW: w,
        canvasH: h
      });
      ctx.restore();

      // Draw Soleil (Orange)
      drawOrangeFruit(ctx, sunX, baseY, sunR, false);

      // Draw Terre (tiny grain of sand + radar ring so Élise can spot it!)
      var ringP = (time * 0.9) % 1;
      ctx.strokeStyle = 'rgba(96, 165, 250,' + ((1 - ringP) * 0.7).toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(earthX, baseY, 4 + ringP * 16, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(earthX, baseY, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Draw Proxima (distant Orange)
      drawOrangeFruit(ctx, proxX, baseY, proxR, true);

      // Labels below each object
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      // Soleil label
      ctx.font = '700 ' + (compact ? '12.5' : '13.5') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#fed7aa';
      ctx.fillText('Soleil', sunX, baseY + sunR + 12);
      ctx.font = '500 ' + (compact ? '11' : '12') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('1 orange ici', sunX, baseY + sunR + 29);

      // Terre label
      ctx.font = '700 ' + (compact ? '12.5' : '13.5') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#93c5fd';
      ctx.fillText('Terre', earthX, baseY + sunR + 12);
      ctx.font = '500 ' + (compact ? '11' : '12') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('1 grain de sable', earthX, baseY + sunR + 29);

      // Proxima label
      ctx.font = '700 ' + (compact ? '12.5' : '13.5') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('Proxima', proxX, baseY + sunR + 12);
      ctx.font = '500 ' + (compact ? '11' : '12') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Une autre orange', proxX, baseY + sunR + 29);

      // Bottom takeaway pill
      drawPill(
        ctx,
        'L\'espace entre les étoiles est presque entièrement vide !',
        w * 0.5,
        h - 24,
        {
          fontSize: compact ? 11.5 : 12.5,
          bg: 'rgba(10, 18, 44, 0.88)',
          border: 'rgba(148, 185, 255, 0.32)',
          color: '#e2e8f0',
          canvasW: w,
          canvasH: h
        }
      );
    }

    function render() {
      var sz = stage.getSize();
      var w = sz.w, h = sz.h;
      if (w < 10 || h < 10) return;

      var ctx = stage.ctx;
      ctx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);

      drawSpaceBg(ctx, w, h, STARS_BG, time);

      if (orangeMode) {
        renderOrangeScale(ctx, w, h);
      } else {
        renderRace(ctx, w, h);
      }
    }

    var loop = createLoop(step, render);
    render();

    return {
      start: function () { loop.start(); },
      stop: function () { loop.stop(); },
      destroy: function () {
        loop.markDestroyed();
        stage.cleanup();
      }
    };
  };

  // ===========================================================================
  // Q3 — Étoile vs Étoile filante (Simulateur d'atmosphère)
  // ===========================================================================
  window.ELISE_SIMS.q3 = function (stageEl, controlsEl) {
    var STARS_BG = createStarfield(145, 303);

    // Extra prominent twinkling "real stars" with subtle cross glints
    var BRIGHT_STARS = [
      { nx: 0.14, ny: 0.30, r: 2.3, color: [185, 225, 255], phase: 0.2 },
      { nx: 0.33, ny: 0.24, r: 2.0, color: [255, 232, 185], phase: 1.4 },
      { nx: 0.58, ny: 0.27, r: 2.5, color: [215, 238, 255], phase: 2.7 },
      { nx: 0.84, ny: 0.32, r: 2.1, color: [255, 195, 160], phase: 4.1 },
      { nx: 0.72, ny: 0.44, r: 1.9, color: [195, 225, 255], phase: 5.0 }
    ];

    var meteors = [];
    var sparks = [];
    var darkFragments = [];
    var meteorites = [];
    var callouts = [];
    var launchMode = 'filante'; // 'filante' | 'bolide'
    var perseidsOn = false;
    var perseidTimer = 0.6;
    var introFired = false;
    var time = 0;

    var stage = createStage(stageEl, controlsEl, function () { render(); });
    stage.canvas.style.cursor = 'crosshair';

    function getHorizonGeom(w, h) {
      // Gently curved Earth dome at the bottom
      var earthR = Math.max(w * 1.45, h * 1.85);
      var earthCy = h * 0.88 + earthR;
      var atmoThickness = clamp(h * 0.145, 48, 72);
      return {
        cx: w * 0.5,
        cy: earthCy,
        earthR: earthR,
        atmoR: earthR + atmoThickness,
        atmoThickness: atmoThickness
      };
    }

    function launchMeteor(clickX, clickY, fromPerseids, isBolide) {
      var sz = stage.getSize();
      var w = sz.w || 640;
      var h = sz.h || 420;
      var geom = getHorizonGeom(w, h);

      var sx, sy, ang;
      if (typeof clickX === 'number' && typeof clickY === 'number') {
        sx = clamp(clickX, 24, w - 24);
        sy = clamp(clickY, 64, h * 0.64);
        var goLeft = sx > w * 0.45;
        ang = goLeft
          ? Math.PI * (0.64 + Math.random() * 0.14)
          : Math.PI * (0.22 + Math.random() * 0.14);
      } else if (isBolide) {
        sx = w * (0.20 + Math.random() * 0.22);
        sy = h * (0.16 + Math.random() * 0.08);
        ang = Math.PI * (0.27 + Math.random() * 0.07);
      } else if (fromPerseids) {
        // Radiate gently from upper-right sky
        sx = w * (0.45 + Math.random() * 0.48);
        sy = h * (0.14 + Math.random() * 0.22);
        ang = Math.PI * (0.66 + Math.random() * 0.12);
      } else {
        sx = w * (0.22 + Math.random() * 0.64);
        sy = h * (0.17 + Math.random() * 0.16);
        var leftDir = sx > w * 0.5;
        ang = leftDir
          ? Math.PI * (0.64 + Math.random() * 0.13)
          : Math.PI * (0.23 + Math.random() * 0.13);
      }

      var speed = isBolide ? (250 + Math.random() * 55) : (340 + Math.random() * 140);
      // Shooting stars vaporize high (~100 km); bolides penetrate deeper (~55-65 km) before fragmenting into dark flight!
      var targetAltFrac = isBolide
        ? (0.36 + Math.random() * 0.12)
        : (0.62 + Math.random() * 0.24);
      var vapRadius = geom.earthR + geom.atmoThickness * targetAltFrac;

      meteors.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        age: 0,
        maxAge: isBolide ? 2.4 : 1.55,
        alive: true,
        vaporized: false,
        vapTimer: 0,
        vapRadius: vapRadius,
        trail: [{ x: sx, y: sy, heat: 0.15 }],
        heat: 0.15,
        isBolide: !!isBolide,
        showTag: isBolide || (!fromPerseids && callouts.length < 1)
      });
    }

    // Controls (selectable launch mode for sky clicks + immediate launch)
    function syncModeButtons() {
      launchBtn.classList.toggle('is-active', launchMode === 'filante');
      bolideBtn.classList.toggle('is-active', launchMode === 'bolide');
    }

    var launchBtn = makeBtn('Étoile filante (< 1 mm)', {
      active: true,
      onClick: function () {
        launchMode = 'filante';
        syncModeButtons();
        launchMeteor(undefined, undefined, false, false);
      }
    });
    controlsEl.appendChild(launchBtn);

    var bolideBtn = makeBtn('Bolide 💥 → Météorite', {
      onClick: function () {
        launchMode = 'bolide';
        syncModeButtons();
        launchMeteor(undefined, undefined, false, true);
      }
    });
    controlsEl.appendChild(bolideBtn);

    controlsEl.appendChild(makeSep());

    var perseidBtn = makeBtn('Pluie des Perséides', {
      onClick: function () {
        perseidsOn = !perseidsOn;
        perseidBtn.classList.toggle('is-active', perseidsOn);
        if (perseidsOn) {
          perseidTimer = 0.15;
        }
      }
    });
    controlsEl.appendChild(perseidBtn);

    function onCanvasClick(ev) {
      var rect = stage.canvas.getBoundingClientRect();
      var cx = ev.clientX - rect.left;
      var cy = ev.clientY - rect.top;
      var sz = stage.getSize();
      var asBolide = launchMode === 'bolide';
      if (cy < sz.h * 0.78) {
        launchMeteor(cx, cy, false, asBolide);
      } else {
        launchMeteor(cx, sz.h * 0.24, false, asBolide);
      }
    }
    stage.canvas.addEventListener('pointerdown', onCanvasClick);

    function step(dt) {
      time += dt;

      if (!introFired && time > 0.7) {
        introFired = true;
        launchMeteor();
      }

      if (perseidsOn) {
        perseidTimer -= dt;
        if (perseidTimer <= 0) {
          launchMeteor(undefined, undefined, true);
          perseidTimer = 0.95 + Math.random() * 0.55;
        }
      }

      var sz = stage.getSize();
      var w = sz.w || 640;
      var h = sz.h || 420;
      var geom = getHorizonGeom(w, h);

      for (var i = meteors.length - 1; i >= 0; i--) {
        var m = meteors[i];
        m.age += dt;

        if (!m.vaporized) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;

          var distToEarthCenter = Math.hypot(m.x - geom.cx, m.y - geom.cy);
          // Heat rises intensely as it enters the atmospheric band
          var depthInAtmo = clamp((geom.atmoR + 40 - distToEarthCenter) / (geom.atmoThickness + 40), 0, 1);
          m.heat = Math.max(m.heat, clamp(0.18 + depthInAtmo * 1.15, 0.18, 1));

          m.trail.push({ x: m.x, y: m.y, heat: m.heat });
          if (m.trail.length > 26) m.trail.shift();

          // Spawn glowing sparks when heated in atmosphere
          if (m.heat > 0.35 && Math.random() < dt * 55 * m.heat) {
            var spAng = Math.atan2(-m.vy, -m.vx) + (Math.random() - 0.5) * 0.7;
            var spSpd = 35 + Math.random() * 85;
            sparks.push({
              x: m.x,
              y: m.y,
              vx: Math.cos(spAng) * spSpd,
              vy: Math.sin(spAng) * spSpd + 12,
              life: 0,
              maxLife: 0.35 + Math.random() * 0.45,
              r: 1.1 + Math.random() * 1.6,
              gold: Math.random() > 0.25
            });
          }

          // Vaporize (shooting star) or fragment into dark flight (bolide)!
          if (distToEarthCenter <= m.vapRadius || m.age > (m.isBolide ? 1.8 : 1.15) || m.x < -30 || m.x > w + 30) {
            m.vaporized = true;
            m.vapTimer = 0;

            var burstCount = m.isBolide ? 28 : 14;
            for (var s = 0; s < burstCount; s++) {
              var ba = Math.random() * Math.PI * 2;
              var bs = (m.isBolide ? 32 : 20) + Math.random() * (m.isBolide ? 110 : 75);
              sparks.push({
                x: m.x,
                y: m.y,
                vx: Math.cos(ba) * bs + m.vx * 0.12,
                vy: Math.sin(ba) * bs + m.vy * 0.12,
                life: 0,
                maxLife: (m.isBolide ? 0.55 : 0.4) + Math.random() * 0.45,
                r: (m.isBolide ? 1.8 : 1.3) + Math.random() * 1.8,
                gold: s % 3 !== 0
              });
            }

            if (m.isBolide && m.x > 25 && m.x < w - 25) {
              // Spawn dark-flight fragments falling silently to Earth ("vol obscur") -> Meteorite!
              for (var df = 0; df < 3; df++) {
                darkFragments.push({
                  x: m.x + (df - 1) * 5,
                  y: m.y + df * 2,
                  vx: m.vx * (0.24 + df * 0.05) + (df - 1) * 18,
                  vy: Math.max(45, m.vy * 0.34),
                  isMain: df === 1,
                  r: df === 1 ? 3.4 : 2.1,
                  trail: [{ x: m.x, y: m.y }]
                });
              }
              callouts.push({
                x: clamp(m.x, 90, w - 90),
                y: Math.min(m.y - 22, h * 0.68),
                age: 0,
                maxAge: 2.8,
                text: 'Bolide fragmenté (~60 km) → vol obscur !'
              });
            } else if (m.showTag && m.x > 60 && m.x < w - 60) {
              callouts.push({
                x: m.x,
                y: Math.min(m.y - 16, h * 0.72),
                age: 0,
                maxAge: 2.1,
                text: 'Étoile filante (< 1 mm) vaporisée (~100 km) !'
              });
            }
          }
        } else {
          m.vapTimer += dt;
          if (m.vapTimer > (m.isBolide ? 1.15 : 0.85)) {
            meteors.splice(i, 1);
          }
        }
      }

      // Step dark-flight fragments ("vol obscur") falling to Earth surface
      for (var dIdx = darkFragments.length - 1; dIdx >= 0; dIdx--) {
        var dfObj = darkFragments[dIdx];
        dfObj.vy += 65 * dt; // gravity pull in free fall
        dfObj.vx *= (1 - dt * 0.9);
        dfObj.x += dfObj.vx * dt;
        dfObj.y += dfObj.vy * dt;
        dfObj.trail.push({ x: dfObj.x, y: dfObj.y });
        if (dfObj.trail.length > 18) dfObj.trail.shift();

        var dCenter = Math.hypot(dfObj.x - geom.cx, dfObj.y - geom.cy);
        if (dCenter <= geom.earthR + 2 || dfObj.y > h) {
          if (dfObj.isMain && dfObj.x > 30 && dfObj.x < w - 30) {
            meteorites.push({
              x: dfObj.x,
              y: Math.min(dfObj.y, geom.cy - Math.sqrt(Math.max(1, geom.earthR * geom.earthR - (dfObj.x - geom.cx) * (dfObj.x - geom.cx)))),
              age: 0,
              maxAge: 6.5
            });
            if (meteorites.length > 3) meteorites.shift();
          }
          darkFragments.splice(dIdx, 1);
        }
      }

      for (var mrIdx = meteorites.length - 1; mrIdx >= 0; mrIdx--) {
        meteorites[mrIdx].age += dt;
        if (meteorites[mrIdx].age >= meteorites[mrIdx].maxAge) {
          meteorites.splice(mrIdx, 1);
        }
      }

      for (var k = sparks.length - 1; k >= 0; k--) {
        var sp = sparks[k];
        sp.life += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= (1 - dt * 2.2);
        sp.vy *= (1 - dt * 2.2);
        if (sp.life >= sp.maxLife) sparks.splice(k, 1);
      }

      for (var c = callouts.length - 1; c >= 0; c--) {
        callouts[c].age += dt;
        callouts[c].y -= dt * 10;
        if (callouts[c].age >= callouts[c].maxAge) callouts.splice(c, 1);
      }
    }

    function render() {
      var sz = stage.getSize();
      var w = sz.w, h = sz.h;
      if (w < 10 || h < 10) return;

      var ctx = stage.ctx;
      ctx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);

      drawSpaceBg(ctx, w, h, STARS_BG, time, 0.86);

      var compact = w < 620;
      var geom = getHorizonGeom(w, h);

      // Prominent twinkling distant "real stars" with subtle diffraction glints
      for (var b = 0; b < BRIGHT_STARS.length; b++) {
        var bs = BRIGHT_STARS[b];
        var bx = bs.nx * w;
        var by = bs.ny * h;
        var tw = 0.65 + 0.35 * Math.sin(time * 2.2 + bs.phase);
        var sg = ctx.createRadialGradient(bx, by, 0, bx, by, bs.r * 5.5);
        sg.addColorStop(0, rgba(bs.color, 0.85 * tw));
        sg.addColorStop(1, rgba(bs.color, 0));
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(bx, by, bs.r * 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = rgba(bs.color, 0.55 * tw);
        ctx.lineWidth = 1;
        var arm = bs.r * 3.4 * tw;
        ctx.beginPath();
        ctx.moveTo(bx - arm, by); ctx.lineTo(bx + arm, by);
        ctx.moveTo(bx, by - arm); ctx.lineTo(bx, by + arm);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, bs.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Label for distant real stars in upper sky
      ctx.save();
      ctx.font = '600 ' + (compact ? '11.5' : '12.5') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(186, 214, 255, 0.78)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('✨ Vraies étoiles : gigantesques & à des années-lumière', 14, compact ? 74 : 76, w - 28);
      ctx.restore();

      // Atmospheric glowing curved band
      var atmoGrad = ctx.createRadialGradient(
        geom.cx, geom.cy, geom.earthR,
        geom.cx, geom.cy, geom.atmoR + 28
      );
      atmoGrad.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
      atmoGrad.addColorStop(0.45, 'rgba(59, 130, 246, 0.24)');
      atmoGrad.addColorStop(0.82, 'rgba(96, 165, 250, 0.08)');
      atmoGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = atmoGrad;
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.atmoR + 28, Math.PI, Math.PI * 2);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Subtle dashed upper atmosphere boundary (~100 km)
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.atmoR, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Atmosphere label curving nicely on the right
      var atmoLabelY = geom.cy - geom.atmoR + geom.atmoThickness * 0.32;
      ctx.save();
      ctx.font = '600 ' + (compact ? '11' : '12') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('Atmosphère terrestre (~100 km)', w - 14, clamp(atmoLabelY, h * 0.68, h - 52));
      ctx.restore();

      // Draw meteors & ionized trails
      for (var mIdx = 0; mIdx < meteors.length; mIdx++) {
        var m = meteors[mIdx];
        var fade = m.vaporized ? clamp(1 - m.vapTimer / 0.85, 0, 1) : 1;
        var tr = m.trail;

        if (tr.length > 1) {
          for (var tIdx = 1; tIdx < tr.length; tIdx++) {
            var p0 = tr[tIdx - 1];
            var p1 = tr[tIdx];
            var frac = tIdx / (tr.length - 1);
            var hVal = p1.heat;
            var alpha = frac * frac * fade * (0.35 + 0.65 * hVal);
            // Ionized afterglow shifts from cyan/emerald/amber tail to bright white-gold head
            var col = m.isBolide
              ? (frac > 0.6 ? [255, 252, 220] : frac > 0.28 ? [110, 231, 183] : [56, 189, 248])
              : (frac > 0.65 ? [255, 245, 195] : frac > 0.3 ? [251, 191, 36] : [103, 232, 249]);

            ctx.strokeStyle = rgba(col, alpha);
            ctx.lineWidth = (m.isBolide ? 2.4 + frac * 7.4 : 1.2 + frac * 4.2) * (0.5 + 0.5 * hVal);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }

        if (!m.vaporized) {
          // Compressed-air bow shock & blazing head
          var headR = (m.isBolide ? 8 : 4) + m.heat * (m.isBolide ? 18 : 10);
          var hg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, headR * 2.2);
          hg.addColorStop(0, 'rgba(255, 255, 255, 1)');
          hg.addColorStop(0.35, m.isBolide
            ? 'rgba(167, 243, 208,' + (0.9 * m.heat).toFixed(2) + ')'
            : 'rgba(254, 240, 138,' + (0.85 * m.heat).toFixed(2) + ')');
          hg.addColorStop(0.7, 'rgba(249, 115, 22,' + (0.45 * m.heat).toFixed(2) + ')');
          hg.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(m.x, m.y, headR * 2.2, 0, Math.PI * 2);
          ctx.fill();

          // Bow shock arc in front of grain
          if (m.heat > 0.4) {
            var vAng = Math.atan2(m.vy, m.vx);
            ctx.strokeStyle = 'rgba(255, 251, 235,' + (0.8 * m.heat).toFixed(2) + ')';
            ctx.lineWidth = m.isBolide ? 2.8 : 2;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.isBolide ? 12 : 7.5, vAng - 0.85, vAng + 0.85);
            ctx.stroke();
          }

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.isBolide ? 4.4 : 2.8, 0, Math.PI * 2);
          ctx.fill();

          // Live stage label right next to a bolide!
          if (m.isBolide) {
            var stageTxt = m.heat < 0.35 ? 'Météoroïde (espace)' : 'Bolide ! (très brillant)';
            drawPill(ctx, stageTxt, clamp(m.x + 12, 68, w - 68), clamp(m.y - 20, 68, h - 60), {
              fontSize: 10.5,
              padX: 7,
              padY: 3,
              bg: 'rgba(6, 28, 36, 0.88)',
              border: 'rgba(110, 231, 183, 0.7)',
              color: '#d1fae5',
              canvasW: w,
              canvasH: h
            });
          }
        } else if (m.vapTimer < (m.isBolide ? 0.42 : 0.25)) {
          // Vaporization / fragmentation flash
          var fDur = m.isBolide ? 0.42 : 0.25;
          var vf = 1 - m.vapTimer / fDur;
          var flashR = (m.isBolide ? 48 : 24) * (1.25 - vf * 0.35);
          var fg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, flashR);
          fg.addColorStop(0, 'rgba(255, 252, 220,' + (vf * 0.92).toFixed(2) + ')');
          fg.addColorStop(0.5, m.isBolide ? 'rgba(110, 231, 183,' + (vf * 0.45).toFixed(2) + ')' : 'rgba(251, 146, 60,' + (vf * 0.35).toFixed(2) + ')');
          fg.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(m.x, m.y, flashR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw dark-flight fragments ("vol obscur" — no bright glow, faint smoke trail)
      for (var dfDraw = 0; dfDraw < darkFragments.length; dfDraw++) {
        var dfo = darkFragments[dfDraw];
        if (dfo.trail.length > 1) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = dfo.isMain ? 2 : 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(dfo.trail[0].x, dfo.trail[0].y);
          for (var dtI = 1; dtI < dfo.trail.length; dtI++) {
            ctx.lineTo(dfo.trail[dtI].x, dfo.trail[dtI].y);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(dfo.x, dfo.y, dfo.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Draw sparks
      for (var sIdx = 0; sIdx < sparks.length; sIdx++) {
        var sp = sparks[sIdx];
        var sa = 1 - sp.life / sp.maxLife;
        ctx.fillStyle = sp.gold
          ? 'rgba(254, 215, 102,' + sa.toFixed(2) + ')'
          : 'rgba(125, 211, 252,' + sa.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * sa, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Earth curved horizon at the very bottom
      var earthGrad = ctx.createRadialGradient(
        geom.cx, geom.cy - geom.earthR * 0.02, geom.earthR * 0.94,
        geom.cx, geom.cy, geom.earthR
      );
      earthGrad.addColorStop(0, '#071226');
      earthGrad.addColorStop(0.85, '#0c2244');
      earthGrad.addColorStop(1, '#1d4ed8');
      ctx.fillStyle = earthGrad;
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.earthR, Math.PI, Math.PI * 2);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Bright blue-cyan horizon rim
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.earthR, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Landed meteorites on Earth's surface!
      for (var mtI = 0; mtI < meteorites.length; mtI++) {
        var mt = meteorites[mtI];
        var mAlpha = mt.age > mt.maxAge - 1 ? clamp((mt.maxAge - mt.age), 0, 1) : 1;
        ctx.save();
        ctx.globalAlpha = mAlpha;
        // Subtle landing ripple
        if (mt.age < 0.7) {
          var rp = mt.age / 0.7;
          ctx.strokeStyle = 'rgba(251, 191, 36,' + ((1 - rp) * 0.85).toFixed(2) + ')';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(mt.x, mt.y, 4 + rp * 20, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(mt.x, mt.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawPill(ctx, '🪨 Météorite au sol !', mt.x, mt.y - 20, {
          fontSize: 11,
          padX: 8,
          padY: 3,
          bg: 'rgba(15, 23, 42, 0.92)',
          border: 'rgba(251, 191, 36, 0.75)',
          color: '#fde68a',
          canvasW: w,
          canvasH: h
        });
        ctx.restore();
      }

      // Floating vaporization callout
      for (var cIdx = 0; cIdx < callouts.length; cIdx++) {
        var co = callouts[cIdx];
        var ca = co.age < 0.2 ? co.age / 0.2 : clamp(1 - (co.age - 1.4) / 0.7, 0, 1);
        ctx.save();
        ctx.globalAlpha = ca;
        drawPill(ctx, co.text, co.x, co.y, {
          fontSize: 11.5,
          padX: 9,
          padY: 4,
          bg: 'rgba(30, 18, 12, 0.85)',
          border: 'rgba(251, 191, 36, 0.65)',
          color: '#fef08a',
          canvasW: w,
          canvasH: h
        });
        ctx.restore();
      }

      // Side-by-side comparison cards cleanly at the top (2-line cards never overflow!)
      var gap = 10;
      var cardW = Math.min(290, (w - 28 - gap) * 0.5);
      var cardH = 48;
      var startX = (w - (cardW * 2 + gap)) * 0.5;
      var cardY = 12;

      var cards = [
        {
          x: startX,
          title: '☄️ Météore (filante / bolide)',
          desc: 'météoroïde → lumière (100 km) → météorite',
          border: 'rgba(251, 191, 36, 0.55)',
          titleCol: '#fde047'
        },
        {
          x: startX + cardW + gap,
          title: '⭐ Vraie étoile',
          desc: '1,4M km • années-lumière • milliards d\'ans',
          border: 'rgba(96, 165, 250, 0.55)',
          titleCol: '#93c5fd'
        }
      ];

      for (var cd = 0; cd < cards.length; cd++) {
        var card = cards[cd];
        roundRectPath(ctx, card.x, cardY, cardW, cardH, 10);
        ctx.fillStyle = 'rgba(10, 18, 44, 0.88)';
        ctx.fill();
        ctx.strokeStyle = card.border;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 ' + (compact ? '11.5' : '12.5') + 'px ' + FONT_FAMILY;
        ctx.fillStyle = card.titleCol;
        ctx.fillText(card.title, card.x + cardW * 0.5, cardY + 15, cardW - 14);

        ctx.font = '500 ' + (compact ? '10.5' : '11.5') + 'px ' + FONT_FAMILY;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(card.desc, card.x + cardW * 0.5, cardY + 34, cardW - 14);
      }

      // Subtle interactive hint inside Earth horizon
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 ' + (compact ? '11' : '12') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(191, 219, 254, 0.82)';
      var clickHint = launchMode === 'bolide'
        ? 'Terre — Clique dans le ciel pour lancer un bolide !'
        : 'Terre — Clique dans le ciel pour lancer une étoile filante !';
      ctx.fillText(clickHint, w * 0.5, h - 16);
    }

    var loop = createLoop(step, render);
    render();

    return {
      start: function () { loop.start(); },
      stop: function () { loop.stop(); },
      destroy: function () {
        loop.markDestroyed();
        stage.canvas.removeEventListener('pointerdown', onCanvasClick);
        stage.cleanup();
      }
    };
  };

  // ===========================================================================
  // Q4 — Comment se forment les étoiles ? (Mini-vidéo interactive 4 étapes)
  // ===========================================================================
  window.ELISE_SIMS.q4 = function (stageEl, controlsEl) {
    var STARS_BG = createStarfield(110, 404);

    var STAGES = [
      {
        btn: '1. Nébuleuse',
        title: 'Étape 1/4 — La Nébuleuse',
        caption: 'Un immense nuage de gaz et de poussières flotte dans l\'espace.'
      },
      {
        btn: '2. Effondrement',
        title: 'Étape 2/4 — Effondrement gravitationnel',
        caption: 'La gravité attire la matière : le nuage s\'effondre et tourne en disque !'
      },
      {
        btn: '3. Protoétoile',
        title: 'Étape 3/4 — La Protoétoile',
        caption: 'Le cœur chauffe, le disque tourne vite et deux jets polaires jaillissent !'
      },
      {
        btn: '4. Allumage !',
        title: 'Étape 4/4 — Allumage !',
        caption: 'La fusion démarre ! L\'onde de choc nettoie le gaz et des planètes orbitent.'
      }
    ];

    var STAGE_DURATION = 5.5; // seconds per stage
    var PARTICLE_COUNT = 300;
    var rng = makeRng(4409);

    var nebPalette = [
      [244, 114, 182], // pink
      [167, 139, 250], // violet
      [56, 189, 248],  // cyan
      [251, 191, 36],  // warm dust gold
      [232, 121, 249]  // magenta
    ];

    var particles = [];
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      var a = rng() * Math.PI * 2;
      var cloudDist = Math.pow(rng(), 0.62);
      var diskDist = 0.14 + Math.pow(rng(), 1.35) * 0.86;
      particles.push({
        // Stage 1 cloud coords (normalized -1..1)
        cx: Math.cos(a) * cloudDist * (0.9 + rng() * 0.4),
        cy: Math.sin(a) * cloudDist * (0.7 + rng() * 0.35),
        driftPhase: rng() * Math.PI * 2,
        driftSpeed: 0.4 + rng() * 0.8,
        // Orbit properties for stages 2..4
        angle: a,
        diskR: diskDist,
        omega: (1.05 + (1 - diskDist) * 2.2) * (0.85 + rng() * 0.3),
        zOff: (rng() - 0.5) * 0.35,
        size: 1.1 + Math.pow(rng(), 2) * 2.3,
        color: nebPalette[Math.floor(rng() * nebPalette.length)],
        outerSweep: diskDist > 0.48,
        jetSlot: i < 28 ? (i % 2 === 0 ? 1 : -1) : 0,
        jetPhase: rng()
      });
    }

    var PLANETS = [
      { orbitFrac: 0.44, speed: 1.35, angle: 0.4, r: 4.5, color: [248, 113, 113], ring: false },
      { orbitFrac: 0.68, speed: 0.88, angle: 2.6, r: 5.8, color: [56, 189, 248], ring: false },
      { orbitFrac: 0.94, speed: 0.56, angle: 4.9, r: 7.2, color: [251, 191, 36], ring: true }
    ];

    var playing = true;
    var timeline = 0; // continuous 0..4 (wrapping cleanly)
    var time = 0;

    var stage = createStage(stageEl, controlsEl, function () { render(); });

    // Controls
    var playBtn = makeBtn('Pause', {
      accent: true,
      onClick: function () {
        playing = !playing;
        playBtn.textContent = playing ? 'Pause' : 'Lecture';
      }
    });
    controlsEl.appendChild(playBtn);
    controlsEl.appendChild(makeSep());

    var stageBtns = [];
    STAGES.forEach(function (st, idx) {
      var b = makeBtn(st.btn, {
        active: idx === 0,
        onClick: function () {
          timeline = idx + 0.001;
          syncStageButtons();
        }
      });
      stageBtns.push(b);
      controlsEl.appendChild(b);
    });

    function syncStageButtons() {
      var active = clamp(Math.floor(timeline), 0, 3);
      for (var j = 0; j < stageBtns.length; j++) {
        stageBtns[j].classList.toggle('is-active', j === active);
      }
    }

    function step(dt) {
      time += dt;
      if (playing) {
        timeline += dt / STAGE_DURATION;
        if (timeline >= 4) {
          timeline -= 4;
        }
        syncStageButtons();
      }

      // Spin particle angles smoothly (faster during collapse & protostar!)
      var spinBoost = timeline < 1
        ? 0.15
        : timeline < 2
          ? lerp(0.15, 1.35, timeline - 1)
          : timeline < 3
            ? 1.55
            : 1.0;

      for (var i = 0; i < particles.length; i++) {
        particles[i].angle += dt * particles[i].omega * spinBoost;
      }

      for (var p = 0; p < PLANETS.length; p++) {
        PLANETS[p].angle += dt * PLANETS[p].speed;
      }
    }

    function render() {
      var sz = stage.getSize();
      var w = sz.w, h = sz.h;
      if (w < 10 || h < 10) return;

      var ctx = stage.ctx;
      ctx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);

      drawSpaceBg(ctx, w, h, STARS_BG, time);

      var compact = w < 620;
      var cx = w * 0.5;
      var cy = h * 0.51;
      var scale = Math.min(w * 0.40, h * 0.34);

      var sIdx = clamp(Math.floor(timeline), 0, 3);
      var localT = timeline - sIdx; // 0..1 inside current stage

      // Smooth morph factors across the 4 stages
      var collapseT = timeline < 1 ? 0 : timeline < 2 ? easeInOutCubic(localT) : 1;
      var protoT = timeline < 2 ? 0 : timeline < 3 ? easeInOutCubic(localT) : 1;
      var igniteT = timeline < 3 ? 0 : localT; // 0..1 inside stage 4

      // 1. Colorful drifting nebula blobs (bright in stage 1, contracting in 2, fading in 3-4)
      var nebAlpha = timeline < 1
        ? 1
        : timeline < 2
          ? lerp(1, 0.55, localT)
          : timeline < 3
            ? lerp(0.55, 0.22, localT)
            : clamp(0.22 * (1 - igniteT * 2.4), 0, 0.22);

      if (nebAlpha > 0.01) {
        var nebScale = lerp(1.0, 0.45, collapseT);
        var blobs = [
          { ox: -0.35, oy: -0.14, r: 0.85, col: [236, 72, 153] },
          { ox: 0.34, oy: 0.12, r: 0.82, col: [139, 92, 246] },
          { ox: 0.04, oy: -0.24, r: 0.78, col: [56, 189, 248] },
          { ox: -0.15, oy: 0.22, r: 0.72, col: [168, 85, 247] }
        ];
        for (var b = 0; b < blobs.length; b++) {
          var bl = blobs[b];
          var bx = cx + (bl.ox * nebScale + Math.sin(time * 0.35 + b) * 0.05) * scale;
          var by = cy + (bl.oy * nebScale + Math.cos(time * 0.28 + b) * 0.05) * scale;
          var br = Math.max(4, bl.r * scale * nebScale);
          var bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
          bg.addColorStop(0, rgba(bl.col, 0.30 * nebAlpha));
          bg.addColorStop(0.55, rgba(bl.col, 0.12 * nebAlpha));
          bg.addColorStop(1, rgba(bl.col, 0));
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Twin Bipolar Jets during Stage 3 (fading out quickly at Stage 4 ignition)
      var jetIntensity = timeline < 2
        ? 0
        : timeline < 3
          ? Math.sin(clamp(localT * 1.15, 0, 1) * Math.PI * 0.5)
          : clamp(1 - igniteT * 4.5, 0, 1);

      if (jetIntensity > 0.02) {
        var jetLen = scale * (0.95 + 0.12 * Math.sin(time * 5)) * jetIntensity;
        [-1, 1].forEach(function (dir) {
          var jg = ctx.createLinearGradient(cx, cy, cx, cy + dir * jetLen);
          jg.addColorStop(0, 'rgba(196, 181, 253,' + (0.75 * jetIntensity).toFixed(2) + ')');
          jg.addColorStop(0.45, 'rgba(96, 165, 250,' + (0.42 * jetIntensity).toFixed(2) + ')');
          jg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = jg;
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy);
          ctx.lineTo(cx - 18 * jetIntensity, cy + dir * jetLen);
          ctx.lineTo(cx + 18 * jetIntensity, cy + dir * jetLen);
          ctx.lineTo(cx + 4, cy);
          ctx.closePath();
          ctx.fill();
        });
      }

      // 3. Soft glowing accretion disk ellipse during stages 2-3
      var diskGlowAlpha = timeline < 1.3
        ? 0
        : timeline < 2
          ? (timeline - 1.3) / 0.7 * 0.55
          : timeline < 3
            ? 0.55 + localT * 0.25
            : clamp(0.8 * (1 - igniteT * 2.2), 0, 0.8);

      if (diskGlowAlpha > 0.01) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.36);
        var dg = ctx.createRadialGradient(0, 0, scale * 0.14, 0, 0, scale * 0.92);
        dg.addColorStop(0, rgba([255, 190, 95], 0.55 * diskGlowAlpha));
        dg.addColorStop(0.5, rgba([249, 115, 22], 0.28 * diskGlowAlpha));
        dg.addColorStop(1, rgba([168, 85, 247], 0));
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(0, 0, scale * 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Helper to compute each particle position & draw back/front layers around central star
      var backParticles = [];
      var frontParticles = [];
      var sweepWave = easeOutCubic(clamp(igniteT * 1.35, 0, 1));

      for (var idx = 0; idx < particles.length; idx++) {
        var pt = particles[idx];

        // Jet streaming particles in Stage 3
        if (pt.jetSlot !== 0 && jetIntensity > 0.08) {
          var jt = (time * 1.15 + pt.jetPhase) % 1;
          var jDist = jt * scale * 0.95 * jetIntensity;
          var jSpread = (1 + jt * 10) * Math.sin(pt.driftPhase + time * 3);
          frontParticles.push({
            x: cx + jSpread,
            y: cy + pt.jetSlot * jDist,
            r: pt.size * 0.9,
            col: [186, 230, 253],
            alpha: (1 - jt) * 0.85 * jetIntensity
          });
          continue;
        }

        // Stage 1 drifting cloud position
        var x1 = cx + (pt.cx + Math.sin(time * pt.driftSpeed + pt.driftPhase) * 0.06) * scale * 1.15;
        var y1 = cy + (pt.cy + Math.cos(time * pt.driftSpeed + pt.driftPhase) * 0.06) * scale * 0.92;

        // Stage 2-3 swirling flattened disk position
        var orbitR = pt.diskR * scale * lerp(1.08, 0.86, protoT);
        var tilt = lerp(0.75, 0.34, collapseT);
        var cosA = Math.cos(pt.angle);
        var sinA = Math.sin(pt.angle);
        var x2 = cx + cosA * orbitR;
        var y2 = cy + sinA * orbitR * tilt + pt.zOff * scale * (1 - collapseT) * 0.35;

        var px = lerp(x1, x2, collapseT);
        var py = lerp(y1, y2, collapseT);

        // Stage 4: shockwave sweeps remaining gas haze outward & fades it away
        var alpha = 0.72;
        if (timeline >= 3) {
          var push = pt.outerSweep ? sweepWave * scale * 1.4 : sweepWave * scale * 0.85;
          var outAng = Math.atan2(py - cy, px - cx);
          px += Math.cos(outAng) * push;
          py += Math.sin(outAng) * push;
          alpha *= clamp(1 - igniteT * (pt.outerSweep ? 1.55 : 2.1), 0, 1);
        }

        if (alpha <= 0.02) continue;

        // Heat up inner disk particles to golden-orange in stage 3
        var col = pt.color;
        if (protoT > 0.05 && pt.diskR < 0.65) {
          col = lerpRGB(pt.color, [255, 185, 85], protoT * (1 - pt.diskR));
        }

        var item = { x: px, y: py, r: pt.size, col: col, alpha: alpha };
        if (sinA < 0 && collapseT > 0.3) {
          backParticles.push(item);
        } else {
          frontParticles.push(item);
        }
      }

      // Draw back-half particles
      for (var bp = 0; bp < backParticles.length; bp++) {
        var bItem = backParticles[bp];
        ctx.fillStyle = rgba(bItem.col, bItem.alpha);
        ctx.beginPath();
        ctx.arc(bItem.x, bItem.y, bItem.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stage 4 protoplanet orbital rings & back planets
      var planetAlpha = timeline >= 3 ? clamp((igniteT - 0.16) / 0.35, 0, 1) : 0;
      if (planetAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = planetAlpha;
        for (var pl = 0; pl < PLANETS.length; pl++) {
          var plan = PLANETS[pl];
          var rx = scale * plan.orbitFrac * 1.06;
          var ry = rx * 0.34;
          ctx.strokeStyle = 'rgba(148, 185, 255, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          if (Math.sin(plan.angle) < 0) {
            drawProtoplanet(ctx, cx + Math.cos(plan.angle) * rx, cy + Math.sin(plan.angle) * ry, plan);
          }
        }
        ctx.restore();
      }

      // 4. Central Core: warms from dusty red (stage 2) -> glowing orange protostar (stage 3) -> radiant golden star (stage 4)
      if (timeline > 1.2) {
        var coreBuild = clamp((timeline - 1.2) / 0.8, 0, 1);
        var coreR = timeline < 3
          ? lerp(6, scale * 0.20, coreBuild * 0.5 + protoT * 0.5)
          : scale * (0.22 + 0.01 * Math.sin(time * 4));

        var coreInner = timeline < 3
          ? lerpRGB([255, 130, 65], [255, 224, 150], protoT)
          : [255, 254, 240];
        var coreMid = timeline < 3
          ? lerpRGB([220, 65, 30], [255, 145, 45], protoT)
          : [255, 212, 82];
        var coreHalo = timeline < 3
          ? [249, 115, 22]
          : [253, 224, 71];

        var haloR = coreR * (timeline >= 3 ? 3.2 : 2.3);
        var hg = ctx.createRadialGradient(cx, cy, coreR * 0.2, cx, cy, Math.max(1, haloR));
        hg.addColorStop(0, rgba(coreInner, 0.95));
        hg.addColorStop(0.35, rgba(coreHalo, timeline >= 3 ? 0.52 : 0.36));
        hg.addColorStop(1, rgba(coreHalo, 0));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
        ctx.fill();

        var cg = ctx.createRadialGradient(cx - coreR * 0.25, cy - coreR * 0.25, 1, cx, cy, Math.max(1, coreR));
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.55, rgba(coreInner, 1));
        cg.addColorStop(1, rgba(coreMid, 1));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw front-half particles
      for (var fp = 0; fp < frontParticles.length; fp++) {
        var fItem = frontParticles[fp];
        ctx.fillStyle = rgba(fItem.col, fItem.alpha);
        ctx.beginPath();
        ctx.arc(fItem.x, fItem.y, fItem.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stage 4 front-half protoplanets
      if (planetAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = planetAlpha;
        for (var pf = 0; pf < PLANETS.length; pf++) {
          var planF = PLANETS[pf];
          if (Math.sin(planF.angle) >= 0) {
            var rxF = scale * planF.orbitFrac * 1.06;
            var ryF = rxF * 0.34;
            drawProtoplanet(ctx, cx + Math.cos(planF.angle) * rxF, cy + Math.sin(planF.angle) * ryF, planF);
          }
        }
        ctx.restore();
      }

      // 5. Golden Ignition Flash + Expanding Shockwave Ring at start of Stage 4
      if (timeline >= 3 && igniteT < 0.72) {
        var swNorm = igniteT / 0.72;
        var flashAlpha = clamp(1 - igniteT * 4.2, 0, 1);
        if (flashAlpha > 0.01) {
          var fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
          fg.addColorStop(0, 'rgba(255, 253, 224,' + (flashAlpha * 0.92).toFixed(2) + ')');
          fg.addColorStop(0.35, 'rgba(253, 224, 71,' + (flashAlpha * 0.45).toFixed(2) + ')');
          fg.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = fg;
          ctx.fillRect(0, 0, w, h);
        }

        var ringR = easeOutCubic(swNorm) * Math.max(w, h) * 0.52;
        ctx.strokeStyle = 'rgba(254, 240, 138,' + ((1 - swNorm) * 0.85).toFixed(2) + ')';
        ctx.lineWidth = 3.5 * (1 - swNorm) + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1, ringR), 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. Top stage header + French caption
      var stInfo = STAGES[sIdx];
      drawPill(ctx, stInfo.title, w * 0.5, 22, {
        fontSize: compact ? 12.5 : 13.5,
        bg: 'rgba(12, 20, 48, 0.90)',
        border: sIdx === 3 ? 'rgba(253, 224, 71, 0.65)' : 'rgba(167, 139, 250, 0.50)',
        color: sIdx === 3 ? '#fef08a' : '#f1f5f9',
        canvasW: w,
        canvasH: h
      });

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = '500 ' + (compact ? '11.5' : '12.5') + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(stInfo.caption, w * 0.5, 42, w - 24);

      // 7. Bottom 4-Stage Progress Bar
      var barW = Math.min(w - 40, 440);
      var barX = (w - barW) * 0.5;
      var barY = h - 24;
      var barH = 6;
      var segGap = 6;
      var segW = (barW - segGap * 3) / 4;

      for (var seg = 0; seg < 4; seg++) {
        var sx = barX + seg * (segW + segGap);
        roundRectPath(ctx, sx, barY, segW, barH, 3);
        ctx.fillStyle = 'rgba(148, 185, 255, 0.18)';
        ctx.fill();

        var fillFrac = clamp(timeline - seg, 0, 1);
        if (fillFrac > 0) {
          roundRectPath(ctx, sx, barY, segW * fillFrac, barH, 3);
          ctx.fillStyle = seg === 3 ? '#fde047' : '#818cf8';
          ctx.fill();
        }
      }
    }

    function drawProtoplanet(ctx, x, y, plan) {
      ctx.save();
      if (plan.ring) {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(x, y, plan.r * 1.9, plan.r * 0.6, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }
      var pg = ctx.createRadialGradient(x - plan.r * 0.3, y - plan.r * 0.3, 0.5, x, y, plan.r);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.45, rgba(plan.color, 1));
      pg.addColorStop(1, rgba(lerpRGB(plan.color, [10, 15, 35], 0.55), 1));
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(x, y, plan.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var loop = createLoop(step, render);
    render();

    return {
      start: function () { loop.start(); },
      stop: function () { loop.stop(); },
      destroy: function () {
        loop.markDestroyed();
        stage.cleanup();
      }
    };
  };

  // ===========================================================================
  // Q5 — Pourquoi les étoiles brillent-elles ? (Réacteur de fusion nucléaire)
  // ===========================================================================
  window.ELISE_SIMS.q5 = function (stageEl, controlsEl) {
    var STARS_BG = createStarfield(110, 505);

    var TARGET_PROTONS = 18;
    var tempM = 15; // 1 .. 20 millions °C
    var fusionsCount = 0;
    var photonsCount = 0;
    var time = 0;
    var fusionCooldown = 0.4;

    var protons = [];
    var heliums = [];
    var photons = [];
    var sparks = [];
    var flashes = [];

    var stage = createStage(stageEl, controlsEl, function () { render(); });

    function getCoreGeom(w, h) {
      return {
        cx: w * 0.5,
        cy: h * 0.53,
        R: Math.min(w * 0.32, h * 0.335)
      };
    }

    function spawnProton(nearEdge) {
      var ang = Math.random() * Math.PI * 2;
      var dist = nearEdge ? 0.78 + Math.random() * 0.14 : Math.sqrt(Math.random()) * 0.82;
      var dir = nearEdge ? ang + Math.PI + (Math.random() - 0.5) * 0.9 : Math.random() * Math.PI * 2;
      return {
        nx: Math.cos(ang) * dist, // normalized to core radius R
        ny: Math.sin(ang) * dist,
        vx: Math.cos(dir),
        vy: Math.sin(dir),
        repelCool: 0
      };
    }

    for (var i = 0; i < TARGET_PROTONS; i++) {
      protons.push(spawnProton(false));
    }

    // Controls
    var slider = makeSlider(
      'Température du cœur',
      tempM + ' millions °C',
      1, 20, 1, tempM,
      function (val, valSpan) {
        tempM = val;
        valSpan.textContent = tempM + ' millions °C';
      }
    );
    controlsEl.appendChild(slider.el);
    controlsEl.appendChild(makeSep());

    var fuseBtn = makeBtn('Déclencher une fusion ⚡', {
      accent: true,
      onClick: function () {
        if (tempM < 10) {
          tempM = 15;
          slider.input.value = '15';
          slider.valSpan.textContent = '15 millions °C';
        }
        triggerForcedFusion();
      }
    });
    controlsEl.appendChild(fuseBtn);

    function createFusionAt(nx, ny) {
      fusionsCount += 1;
      photonsCount += 2;

      var driftAng = Math.random() * Math.PI * 2;
      heliums.push({
        nx: nx,
        ny: ny,
        vx: Math.cos(driftAng) * 0.18,
        vy: Math.sin(driftAng) * 0.18,
        rot: Math.random() * Math.PI * 2,
        age: 0,
        maxAge: 3.4
      });

      // Emit 2 wavy golden photons in opposite directions!
      var pAng = Math.random() * Math.PI * 2;
      for (var k = 0; k < 2; k++) {
        var a = pAng + k * Math.PI + (Math.random() - 0.5) * 0.25;
        photons.push({
          nx: nx,
          ny: ny,
          ang: a,
          dist: 0,
          age: 0,
          maxAge: 2.2,
          showWord: k === 0 && photons.length < 4
        });
      }

      flashes.push({
        nx: nx,
        ny: ny,
        age: 0,
        maxAge: 1.25
      });
    }

    function triggerForcedFusion() {
      // Find closest pair of protons (or use center if needed)
      if (protons.length >= 2) {
        var bestI = 0, bestJ = 1, bestD = 999;
        for (var a = 0; a < protons.length; a++) {
          for (var b = a + 1; b < protons.length; b++) {
            var d = Math.hypot(protons[a].nx - protons[b].nx, protons[a].ny - protons[b].ny);
            if (d < bestD) {
              bestD = d;
              bestI = a;
              bestJ = b;
            }
          }
        }
        var mx = (protons[bestI].nx + protons[bestJ].nx) * 0.5;
        var my = (protons[bestI].ny + protons[bestJ].ny) * 0.5;
        // Remove higher index first
        protons.splice(bestJ, 1);
        protons.splice(bestI, 1);
        createFusionAt(mx, my);
        protons.push(spawnProton(true));
        protons.push(spawnProton(true));
      } else {
        createFusionAt(0, 0);
      }
      fusionCooldown = 0.35;
    }

    function step(dt) {
      time += dt;
      fusionCooldown = Math.max(0, fusionCooldown - dt);

      // Speed in normalized core-radii per second
      var speedScale = 0.28 + (tempM / 20) * 1.15;

      // Move protons & bounce cleanly inside circular core
      for (var i = 0; i < protons.length; i++) {
        var p = protons[i];
        p.repelCool = Math.max(0, p.repelCool - dt);

        var mag = Math.hypot(p.vx, p.vy) || 1;
        p.vx /= mag;
        p.vy /= mag;

        p.nx += p.vx * speedScale * dt;
        p.ny += p.vy * speedScale * dt;

        var dCenter = Math.hypot(p.nx, p.ny);
        if (dCenter > 0.89) {
          var inv = 1 / dCenter;
          var rx = p.nx * inv;
          var ry = p.ny * inv;
          p.nx = rx * 0.89;
          p.ny = ry * 0.89;
          var dot = p.vx * rx + p.vy * ry;
          if (dot > 0) {
            p.vx -= 2 * dot * rx;
            p.vy -= 2 * dot * ry;
          }
        }
      }

      // Pairwise interactions: repulsion (<10M °C) vs fusion (>=10M °C)
      var fusedPair = null;
      var minFusionRate = tempM >= 10 ? lerp(1.15, 0.42, (tempM - 10) / 10) : 99;

      for (var a = 0; a < protons.length; a++) {
        for (var b = a + 1; b < protons.length; b++) {
          var pa = protons[a];
          var pb = protons[b];
          var dx = pb.nx - pa.nx;
          var dy = pb.ny - pa.ny;
          var dist = Math.hypot(dx, dy);

          if (tempM < 10) {
            // Electric repulsion zone
            if (dist < 0.24 && dist > 0.001) {
              var nx = dx / dist;
              var ny = dy / dist;
              var push = (0.24 - dist) * 5.2 * dt;
              pa.vx -= nx * push * 4;
              pa.vy -= ny * push * 4;
              pb.vx += nx * push * 4;
              pb.vy += ny * push * 4;

              if (dist < 0.19 && pa.repelCool <= 0 && pb.repelCool <= 0) {
                pa.repelCool = 0.55;
                pb.repelCool = 0.55;
                sparks.push({
                  nx: (pa.nx + pb.nx) * 0.5,
                  ny: (pa.ny + pb.ny) * 0.5,
                  age: 0,
                  maxAge: 0.38
                });
              }
            }
          } else {
            // High temperature: collisions overcome Coulomb barrier -> FUSION!
            if (dist < 0.14 && fusionCooldown <= 0 && !fusedPair) {
              fusedPair = [a, b, (pa.nx + pb.nx) * 0.5, (pa.ny + pb.ny) * 0.5];
            } else if (dist < 0.12 && dist > 0.001) {
              // Soft elastic bounce during cooldown
              var enx = dx / dist;
              var eny = dy / dist;
              pa.vx -= enx * 0.8;
              pa.vy -= eny * 0.8;
              pb.vx += enx * 0.8;
              pb.vy += eny * 0.8;
            }
          }
        }
      }

      if (fusedPair) {
        protons.splice(fusedPair[1], 1);
        protons.splice(fusedPair[0], 1);
        createFusionAt(fusedPair[2], fusedPair[3]);
        fusionCooldown = minFusionRate;
      }

      // Keep reactor replenished smoothly
      while (protons.length < TARGET_PROTONS) {
        protons.push(spawnProton(true));
      }

      // Update helium nuclei
      for (var hIdx = heliums.length - 1; hIdx >= 0; hIdx--) {
        var he = heliums[hIdx];
        he.age += dt;
        he.nx += he.vx * dt;
        he.ny += he.vy * dt;
        he.rot += dt * 1.1;
        if (Math.hypot(he.nx, he.ny) > 0.85) {
          he.vx *= -0.8;
          he.vy *= -0.8;
        }
        if (he.age >= he.maxAge) heliums.splice(hIdx, 1);
      }

      // Update wavy golden photons radiating out of the core
      for (var pIdx = photons.length - 1; pIdx >= 0; pIdx--) {
        var ph = photons[pIdx];
        ph.age += dt;
        ph.dist += dt * 1.35;
        if (ph.age >= ph.maxAge) photons.splice(pIdx, 1);
      }

      // Update repulsion sparks
      for (var sIdx = sparks.length - 1; sIdx >= 0; sIdx--) {
        sparks[sIdx].age += dt;
        if (sparks[sIdx].age >= sparks[sIdx].maxAge) sparks.splice(sIdx, 1);
      }

      // Update fusion bursts
      for (var fIdx = flashes.length - 1; fIdx >= 0; fIdx--) {
        flashes[fIdx].age += dt;
        if (flashes[fIdx].age >= flashes[fIdx].maxAge) flashes.splice(fIdx, 1);
      }
    }

    function drawWavyPhoton(ctx, x, y, ang, alpha, showWord) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.globalAlpha = alpha;

      // Golden glow behind photon wave
      var pg = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      pg.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
      pg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      // Sine wave light packet
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var sx = -18; sx <= 14; sx += 2) {
        var sy = Math.sin((sx + 18) * 0.45) * 4.5;
        if (sx === -18) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(12, -4.5);
      ctx.lineTo(12, 4.5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      if (showWord && alpha > 0.35) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 11px ' + FONT_FAMILY;
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText('lumière !', x, y - 14);
        ctx.restore();
      }
    }

    function render() {
      var sz = stage.getSize();
      var w = sz.w, h = sz.h;
      if (w < 10 || h < 10) return;

      var ctx = stage.ctx;
      ctx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);

      drawSpaceBg(ctx, w, h, STARS_BG, time);

      var compact = w < 620;
      var geom = getCoreGeom(w, h);
      var cx = geom.cx, cy = geom.cy, R = geom.R;
      var heatFrac = clamp((tempM - 1) / 19, 0, 1);
      var isHot = tempM >= 10;

      // 1. Stellar Core Reactor Aura
      var outerColor = isHot
        ? lerpRGB([251, 146, 60], [254, 240, 138], (tempM - 10) / 10)
        : lerpRGB([100, 116, 165], [234, 88, 12], heatFrac * 2);

      var pulse = 1 + 0.03 * Math.sin(time * (2 + heatFrac * 4));
      var auraR = R * 1.55 * pulse;
      var ag = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, Math.max(1, auraR));
      ag.addColorStop(0, rgba(outerColor, 0.34 + heatFrac * 0.16));
      ag.addColorStop(0.6, rgba(outerColor, 0.12));
      ag.addColorStop(1, rgba(outerColor, 0));
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Core interior sphere
      var cg = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, Math.max(1, R));
      if (isHot) {
        cg.addColorStop(0, rgba([255, 220, 120], 0.38));
        cg.addColorStop(0.65, rgba([234, 88, 12], 0.24));
        cg.addColorStop(1, rgba([180, 50, 20], 0.14));
      } else {
        cg.addColorStop(0, 'rgba(56, 86, 160, 0.28)');
        cg.addColorStop(0.7, 'rgba(30, 48, 102, 0.20)');
        cg.addColorStop(1, 'rgba(15, 28, 66, 0.15)');
      }
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Reactor boundary ring
      ctx.strokeStyle = rgba(outerColor, isHot ? 0.72 : 0.45);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // 2. Electric repulsion blue sparks (when < 10M °C)
      for (var sIdx = 0; sIdx < sparks.length; sIdx++) {
        var sp = sparks[sIdx];
        var sf = 1 - sp.age / sp.maxAge;
        var sx = cx + sp.nx * R;
        var sy = cy + sp.ny * R;
        ctx.strokeStyle = 'rgba(125, 211, 252,' + (sf * 0.95).toFixed(2) + ')';
        ctx.lineWidth = 2;
        for (var ray = 0; ray < 5; ray++) {
          var ra = (ray / 5) * Math.PI * 2 + sp.age * 4;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(ra) * 3, sy + Math.sin(ra) * 3);
          ctx.lineTo(sx + Math.cos(ra) * (10 + (1 - sf) * 10), sy + Math.sin(ra) * (10 + (1 - sf) * 10));
          ctx.stroke();
        }
      }

      // 3. Hydrogen Protons (H+)
      var pRad = clamp(R * 0.088, 8.5, 11.5);
      for (var i = 0; i < protons.length; i++) {
        var p = protons[i];
        var px = cx + p.nx * R;
        var py = cy + p.ny * R;

        var glow = ctx.createRadialGradient(px, py, 1, px, py, pRad * 1.9);
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, pRad * 1.9, 0, Math.PI * 2);
        ctx.fill();

        var sg = ctx.createRadialGradient(px - pRad * 0.3, py - pRad * 0.3, 1, px, py, pRad);
        sg.addColorStop(0, '#e0f2fe');
        sg.addColorStop(0.5, '#38bdf8');
        sg.addColorStop(1, '#0369a1');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, pRad, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 ' + (pRad > 9.5 ? '11' : '10') + 'px ' + FONT_FAMILY;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', px, py + 0.5);
      }

      // 4. Helium Nuclei (4 clustered nucleons + "He" label)
      for (var hIdx = 0; hIdx < heliums.length; hIdx++) {
        var he = heliums[hIdx];
        var hx = cx + he.nx * R;
        var hy = cy + he.ny * R;
        var heAlpha = he.age < 0.25 ? he.age / 0.25 : clamp(1 - (he.age - 2.6) / 0.8, 0, 1);
        var nRad = pRad * 0.72;
        var offsets = [
          { a: he.rot, col: '#fb923c' },
          { a: he.rot + Math.PI * 0.5, col: '#cbd5e1' },
          { a: he.rot + Math.PI, col: '#f97316' },
          { a: he.rot + Math.PI * 1.5, col: '#94a3b8' }
        ];

        ctx.save();
        ctx.globalAlpha = heAlpha;

        var hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, nRad * 3.4);
        hg.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
        hg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, nRad * 3.4, 0, Math.PI * 2);
        ctx.fill();

        for (var o = 0; o < offsets.length; o++) {
          var ox = hx + Math.cos(offsets[o].a) * nRad * 0.72;
          var oy = hy + Math.sin(offsets[o].a) * nRad * 0.72;
          ctx.fillStyle = offsets[o].col;
          ctx.beginPath();
          ctx.arc(ox, oy, nRad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.fillStyle = '#fffbeb';
        ctx.font = '800 11px ' + FONT_FAMILY;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('He', hx, hy + 0.5);
        ctx.restore();
      }

      // 5. Fusion Golden Flashes
      for (var fIdx = 0; fIdx < flashes.length; fIdx++) {
        var fl = flashes[fIdx];
        var ft = fl.age / fl.maxAge;
        var fx = cx + fl.nx * R;
        var fy = cy + fl.ny * R;

        if (ft < 0.55) {
          var burst = 1 - ft / 0.55;
          var br = 12 + (1 - burst) * 44;
          var bg = ctx.createRadialGradient(fx, fy, 1, fx, fy, br);
          bg.addColorStop(0, 'rgba(255, 255, 255,' + (burst * 0.95).toFixed(2) + ')');
          bg.addColorStop(0.45, 'rgba(253, 224, 71,' + (burst * 0.75).toFixed(2) + ')');
          bg.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(fx, fy, br, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(254, 240, 138,' + (burst * 0.85).toFixed(2) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(fx, fy, br * 0.85, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 6. Wavy Golden Photons radiating outward into space
      for (var phIdx = 0; phIdx < photons.length; phIdx++) {
        var ph = photons[phIdx];
        var pt = ph.age / ph.maxAge;
        var px2 = cx + ph.nx * R + Math.cos(ph.ang) * ph.dist * R;
        var py2 = cy + ph.ny * R + Math.sin(ph.ang) * ph.dist * R;
        var pAlpha = pt < 0.1 ? pt / 0.1 : clamp(1 - (pt - 0.55) / 0.45, 0, 1);
        drawWavyPhoton(ctx, px2, py2, ph.ang, pAlpha, ph.showWord);
      }

      // 7. Top Live HUD (3 crisp non-overlapping pills)
      var hudGap = compact ? 6 : 12;
      var hudY = 24;
      var pill1 = '🌡️ ' + tempM + ' millions °C';
      var pill2 = '⚛️ Fusions : ' + fusionsCount;
      var pill3 = '✨ Photons : ' + photonsCount;

      var fSize = compact ? 11.5 : 12.5;
      var thirdW = (w - 24 - hudGap * 2) / 3;
      var cx1 = 12 + thirdW * 0.5;
      var cx2 = w * 0.5;
      var cx3 = w - 12 - thirdW * 0.5;

      drawPill(ctx, pill1, cx1, hudY, {
        fontSize: fSize,
        padX: compact ? 8 : 11,
        border: isHot ? 'rgba(251, 146, 60, 0.6)' : 'rgba(96, 165, 250, 0.55)',
        color: isHot ? '#fed7aa' : '#bfdbfe',
        canvasW: w,
        canvasH: h
      });
      drawPill(ctx, pill2, cx2, hudY, {
        fontSize: fSize,
        padX: compact ? 8 : 11,
        border: 'rgba(167, 139, 250, 0.45)',
        color: '#f1f5f9',
        canvasW: w,
        canvasH: h
      });
      drawPill(ctx, pill3, cx3, hudY, {
        fontSize: fSize,
        padX: compact ? 8 : 11,
        border: 'rgba(253, 224, 71, 0.55)',
        color: '#fef08a',
        canvasW: w,
        canvasH: h
      });

      // Side mini-legend (when space allows cleanly outside core)
      var rightSpace = w - (cx + R);
      if (rightSpace > 132) {
        var lx = cx + R + 16;
        var ly = cy - 28;
        var maxLegW = w - lx - 26;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '600 11.5px ' + FONT_FAMILY;

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(lx + 5, ly, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText('Hydrogène (H+)', lx + 16, ly, maxLegW);

        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.arc(lx + 5, ly + 26, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText('Hélium (He)', lx + 16, ly + 26, maxLegW);

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, ly + 52);
        ctx.quadraticCurveTo(lx + 4, ly + 47, lx + 8, ly + 52);
        ctx.quadraticCurveTo(lx + 11, ly + 57, lx + 14, ly + 52);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillText('Lumière (photon)', lx + 18, ly + 52, maxLegW);
      }

      // 8. Bottom status message
      if (!isHot) {
        drawPill(
          ctx,
          '❄️ Trop froid ! Les protons se repoussent. (Il faut ≥ 10 millions °C)',
          w * 0.5,
          h - 24,
          {
            fontSize: compact ? 11.5 : 12.5,
            bg: 'rgba(14, 26, 62, 0.92)',
            border: 'rgba(96, 165, 250, 0.65)',
            color: '#bae6fd',
            canvasW: w,
            canvasH: h
          }
        );
      } else {
        drawPill(
          ctx,
          '🔥 Fusion active : Hydrogène + Hydrogène → Hélium + Lumière !',
          w * 0.5,
          h - 24,
          {
            fontSize: compact ? 11.5 : 12.5,
            bg: 'rgba(36, 20, 14, 0.90)',
            border: 'rgba(253, 224, 71, 0.60)',
            color: '#fef08a',
            canvasW: w,
            canvasH: h
          }
        );
      }
    }

    var loop = createLoop(step, render);
    render();

    return {
      start: function () { loop.start(); },
      stop: function () { loop.stop(); },
      destroy: function () {
        loop.markDestroyed();
        stage.cleanup();
      }
    };
  };
})();
