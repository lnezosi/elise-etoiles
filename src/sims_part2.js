(function () {
  'use strict';

  window.ELISE_SIMS = window.ELISE_SIMS || {};

  var DEG = Math.PI / 180;
  var TAU = Math.PI * 2;
  var FONT_FAMILY = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  // ---------------------------------------------------------------------------
  // Real-Time Tonight Moon Phase & Next Meteor Shower Calculator
  // ---------------------------------------------------------------------------
  var SYNODIC_MONTH = 29.530588853;
  var REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
  var FR_MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var FR_MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var METEOR_SHOWERS = [
    { name: 'Quadrantides', m: 0, d: 3 },
    { name: 'Lyrides', m: 3, d: 22 },
    { name: 'Êta Aquarides', m: 4, d: 6 },
    { name: 'Perséides', m: 7, d: 12 },
    { name: 'Orionides', m: 9, d: 21 },
    { name: 'Léonides', m: 10, d: 17 },
    { name: 'Géminides', m: 11, d: 13 }
  ];

  function getMoonData(date) {
    var d = (date.getTime() - REF_NEW_MOON) / 86400000;
    var age = ((d % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
    var frac = (1 - Math.cos(TAU * age / SYNODIC_MONTH)) / 2;
    var pct = Math.round(frac * 100);
    var waxing = age < SYNODIC_MONTH * 0.5;
    var name = 'Nouvelle Lune';
    if (age < 1.85 || age >= 27.68) name = 'Nouvelle Lune';
    else if (age < 5.54) name = 'Premier croissant';
    else if (age < 9.23) name = 'Premier quartier';
    else if (age < 12.92) name = 'Gibbeuse croissante';
    else if (age < 16.61) name = 'Pleine Lune';
    else if (age < 20.30) name = 'Gibbeuse décroissante';
    else if (age < 23.99) name = 'Dernier quartier';
    else name = 'Dernier croissant';
    return { age: age, frac: frac, pct: pct, waxing: waxing, name: name };
  }

  function getTonightSkyInfo() {
    var now = new Date();
    var moon = getMoonData(now);
    var best = null;
    for (var y = now.getFullYear(); y <= now.getFullYear() + 1 && !best; y++) {
      for (var i = 0; i < METEOR_SHOWERS.length; i++) {
        var sh = METEOR_SHOWERS[i];
        var dt = new Date(y, sh.m, sh.d, 23, 0);
        if (dt.getTime() > now.getTime() - 20 * 3600000) {
          var days = Math.max(0, Math.round((new Date(y, sh.m, sh.d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000));
          var nextDay = new Date(y, sh.m, sh.d + 1);
          var nightStr = nextDay.getMonth() === sh.m
            ? sh.d + '–' + nextDay.getDate() + ' ' + FR_MONTHS_SHORT[sh.m]
            : sh.d + ' ' + FR_MONTHS_SHORT[sh.m] + '–' + nextDay.getDate() + ' ' + FR_MONTHS_SHORT[nextDay.getMonth()];
          best = {
            name: sh.name,
            days: days,
            nightStr: nightStr,
            moonPct: getMoonData(dt).pct
          };
          break;
        }
      }
    }
    var m = now.getMonth();
    var season = (m >= 3 && m <= 8) ? 'summer' : 'winter';
    return {
      dateLabel: now.getDate() + ' ' + FR_MONTHS[m],
      dateShort: now.getDate() + ' ' + FR_MONTHS_SHORT[m],
      moon: moon,
      season: season,
      nextShower: best
    };
  }

  function drawRealMoonDisk(ctx, cx, cy, r, frac, waxing) {
    // Dark earthshine base
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = '#121a30';
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 205, 245, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (frac <= 0.01) return;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();

    // Flip horizontally when waning (left limb lit instead of right limb!)
    if (!waxing) {
      ctx.translate(cx, cy);
      ctx.scale(-1, 1);
      ctx.translate(-cx, -cy);
    }

    var k = Math.cos(frac * Math.PI); // +1 at new, 0 at quarter, -1 at full
    ctx.fillStyle = '#f3f5f8';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
    ctx.ellipse(cx, cy, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    ctx.closePath();
    ctx.fill();

    // Subtle lunar maria clipped to illuminated side
    ctx.clip();
    ctx.fillStyle = 'rgba(130, 144, 172, 0.22)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.2, cy - r * 0.18, r * 0.34, 0, TAU);
    ctx.arc(cx + r * 0.25, cy + r * 0.14, r * 0.28, 0, TAU);
    ctx.arc(cx + r * 0.05, cy - r * 0.35, r * 0.18, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Shared Utilities
  // ---------------------------------------------------------------------------

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    if (e0 === e1) return x < e0 ? 0 : 1;
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, text, opts) {
    opts = opts || {};
    var fontSize = opts.fontSize || 12;
    var fontWeight = opts.weight || 600;
    ctx.save();
    ctx.font = fontWeight + ' ' + fontSize + 'px ' + FONT_FAMILY;
    var padX = opts.padX != null ? opts.padX : 11;
    var padY = opts.padY != null ? opts.padY : 6;
    var dotR = opts.dotColor ? 4 : 0;
    var dotGap = opts.dotColor ? 7 : 0;
    var tw = ctx.measureText(text).width;
    var boxW = tw + padX * 2 + (dotR ? dotR * 2 + dotGap : 0);
    var boxH = fontSize + padY * 2;

    var bx = x;
    if (opts.align === 'right') bx = x - boxW;
    else if (opts.align === 'center') bx = x - boxW * 0.5;
    var by = y;
    if (opts.valign === 'middle') by = y - boxH * 0.5;
    else if (opts.valign === 'bottom') by = y - boxH;

    if (opts.boundsW) bx = clamp(bx, 8, Math.max(8, opts.boundsW - boxW - 8));
    if (opts.boundsH) by = clamp(by, 8, Math.max(8, opts.boundsH - boxH - 8));

    drawRoundRect(ctx, bx, by, boxW, boxH, boxH * 0.5);
    ctx.fillStyle = opts.bg || 'rgba(7, 13, 32, 0.78)';
    ctx.fill();

    if (opts.dashed) ctx.setLineDash([4, 3]);
    ctx.strokeStyle = opts.border || 'rgba(148, 185, 255, 0.34)';
    ctx.lineWidth = opts.lineWidth || 1;
    ctx.stroke();
    ctx.setLineDash([]);

    var textX = bx + padX;
    if (dotR) {
      ctx.beginPath();
      ctx.arc(textX + dotR, by + boxH * 0.5, dotR, 0, TAU);
      ctx.fillStyle = opts.dotColor;
      ctx.fill();
      textX += dotR * 2 + dotGap;
    }

    ctx.fillStyle = opts.color || '#eef4ff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, textX, by + boxH * 0.5 + 0.5);
    ctx.restore();
    return { x: bx, y: by, w: boxW, h: boxH };
  }

  function drawStar(ctx, x, y, r, color, alpha, spikes) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);

    if (r > 1.25) {
      var glowR = r * (spikes ? 4.4 : 3.2);
      var g = ctx.createRadialGradient(x, y, 0, x, y, glowR);
      g.addColorStop(0, color);
      g.addColorStop(0.35, color.replace('rgb(', 'rgba(').replace(')', ',0.32)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, TAU);
      ctx.fill();
    }

    if (spikes === 4 || spikes === 6) {
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      var len = r * (spikes === 6 ? 6.0 : 4.2);
      ctx.lineWidth = Math.max(0.75, r * 0.36);
      ctx.globalAlpha = clamp(alpha * 0.85, 0, 1);
      for (var i = 0; i < spikes / 2; i++) {
        var ang = spikes === 6 ? (i * Math.PI) / 3 + Math.PI / 6 : (i * Math.PI) / 2;
        var dx = Math.cos(ang) * len;
        var dy = Math.sin(ang) * len;
        var sg = ctx.createLinearGradient(x - dx, y - dy, x + dx, y + dy);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, color);
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = sg;
        ctx.beginPath();
        ctx.moveTo(x - dx, y - dy);
        ctx.lineTo(x + dx, y + dy);
        ctx.stroke();
      }
      if (spikes === 6) {
        // Iconic JWST faint horizontal secondary spike
        var hLen = len * 0.42;
        ctx.lineWidth = Math.max(0.5, r * 0.22);
        ctx.globalAlpha = clamp(alpha * 0.45, 0, 1);
        ctx.beginPath();
        ctx.moveTo(x - hLen, y);
        ctx.lineTo(x + hLen, y);
        ctx.stroke();
      }
      ctx.globalAlpha = clamp(alpha, 0, 1);
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.55, r * 0.72), 0, TAU);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.globalAlpha = clamp(alpha * 0.65, 0, 1);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.7, r), 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function createStage(stageEl, onResize) {
    stageEl.innerHTML = '';
    var canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    stageEl.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var width = 0;
    var height = 0;
    var dpr = 1;

    function syncSize() {
      var rect = stageEl.getBoundingClientRect();
      var nw = Math.max(1, Math.round(rect.width || stageEl.clientWidth || 640));
      var nh = Math.max(1, Math.round(rect.height || stageEl.clientHeight || 420));
      var ndpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (nw !== width || nh !== height || ndpr !== dpr) {
        width = nw;
        height = nh;
        dpr = ndpr;
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        if (onResize) onResize(width, height, dpr);
      }
    }

    syncSize();

    var ro = null;
    var winResizeHandler = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(function () {
        syncSize();
      });
      ro.observe(stageEl);
    } else {
      winResizeHandler = function () {
        syncSize();
      };
      window.addEventListener('resize', winResizeHandler);
    }

    return {
      canvas: canvas,
      ctx: ctx,
      syncSize: syncSize,
      getSize: function () {
        return { w: width, h: height, dpr: dpr };
      },
      destroy: function () {
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        if (winResizeHandler) {
          window.removeEventListener('resize', winResizeHandler);
          winResizeHandler = null;
        }
      },
    };
  }

  function makeBtn(label, opts) {
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sim-btn';
    if (opts.accent) btn.classList.add('sim-btn--accent');
    if (opts.active) btn.classList.add('is-active');
    btn.textContent = label;
    return btn;
  }

  function makeSep() {
    var s = document.createElement('span');
    s.className = 'sim-sep';
    return s;
  }

  function makeSlider(labelText, min, max, step, value, formatFn) {
    var wrap = document.createElement('div');
    wrap.className = 'sim-slider-group';

    var lbl = document.createElement('label');
    lbl.className = 'sim-label';
    lbl.appendChild(document.createTextNode(labelText + ' '));

    var valSpan = document.createElement('span');
    valSpan.className = 'sim-val';
    valSpan.textContent = formatFn ? formatFn(value) : String(value);
    lbl.appendChild(valSpan);

    var input = document.createElement('input');
    input.type = 'range';
    input.className = 'sim-range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);

    wrap.appendChild(lbl);
    wrap.appendChild(input);

    return {
      el: wrap,
      input: input,
      valEl: valSpan,
      setValue: function (v) {
        input.value = String(v);
        valSpan.textContent = formatFn ? formatFn(v) : String(v);
      },
    };
  }

  function formatHour(h) {
    var clamped = clamp(h, 0, 24);
    var hrs = Math.floor(clamped);
    var mins = Math.round((clamped - hrs) * 60);
    if (mins === 60) {
      hrs += 1;
      mins = 0;
    }
    var hs = (hrs < 10 ? '0' : '') + hrs;
    var ms = (mins < 10 ? '0' : '') + mins;
    return hs + 'h' + ms;
  }

  function rgbMix(c1, c2, t) {
    var r = Math.round(lerp(c1[0], c2[0], t));
    var g = Math.round(lerp(c1[1], c2[1], t));
    var b = Math.round(lerp(c1[2], c2[2], t));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // ===========================================================================
  // Q6 — Est-ce que les étoiles brillent le jour et la nuit ?
  // ===========================================================================

  window.ELISE_SIMS.q6 = function (stageEl, controlsEl) {
    controlsEl.innerHTML = '';

    var stage = createStage(stageEl);
    var canvas = stage.canvas;
    var ctx = stage.ctx;

    var state = {
      hour: 12.5,
      playing: false,
      xray: false,
      onMoon: false,
      eclipseActive: false,
      eclipseT: 0, // 0..1
      pointerX: 0.5,
      pointerY: 0.38,
      pointerInside: false,
      smoothPX: 0.5,
      smoothPY: 0.38,
    };

    // Deterministic stars
    var rng = mulberry32(60612);
    var bgStars = [];
    var starColors = ['rgb(220,235,255)', 'rgb(255,250,240)', 'rgb(255,228,185)', 'rgb(190,218,255)'];
    for (var i = 0; i < 250; i++) {
      bgStars.push({
        nx: rng(),
        ny: rng() * 0.78,
        r: 0.55 + Math.pow(rng(), 2.4) * 1.9,
        alpha: 0.45 + rng() * 0.55,
        phase: rng() * TAU,
        speed: 0.9 + rng() * 2.2,
        color: starColors[Math.floor(rng() * starColors.length)],
      });
    }

    // Grande Ourse (Big Dipper) normalized sky coordinates (left-upper)
    var grandeOurse = [
      { nx: 0.12, ny: 0.27, r: 2.3 }, // Alkaid
      { nx: 0.175, ny: 0.255, r: 2.4 }, // Mizar
      { nx: 0.22, ny: 0.285, r: 2.5 }, // Alioth
      { nx: 0.265, ny: 0.315, r: 2.0 }, // Megrez
      { nx: 0.275, ny: 0.385, r: 2.2 }, // Phecda
      { nx: 0.345, ny: 0.375, r: 2.3 }, // Merak
      { nx: 0.35, ny: 0.295, r: 2.7 }, // Dubhe
    ];
    var grandeOurseLinks = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ];

    // Cassiopée (W-shape, right-upper)
    var cassiopee = [
      { nx: 0.67, ny: 0.24, r: 2.3 },
      { nx: 0.72, ny: 0.315, r: 2.5 },
      { nx: 0.775, ny: 0.275, r: 2.6 },
      { nx: 0.825, ny: 0.34, r: 2.3 },
      { nx: 0.88, ny: 0.275, r: 2.2 },
    ];
    var cassiopeeLinks = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ];

    // Lunar craters deterministic
    var craters = [];
    for (var c = 0; c < 18; c++) {
      craters.push({
        nx: 0.05 + rng() * 0.9,
        ny: 0.79 + rng() * 0.19,
        rx: 0.018 + rng() * 0.042,
        ry: 0.007 + rng() * 0.015,
      });
    }

    // Controls
    var playBtn = makeBtn('▶ Lecture');
    var hourSlider = makeSlider('Heure', 0, 24, 0.25, state.hour, formatHour);
    var xrayBtn = makeBtn('Rayon X : voir derrière le ciel bleu');
    var moonBtn = makeBtn('Sur la Lune (sans atmosphère)');
    var eclipseBtn = makeBtn('Éclipse totale !', { accent: true });

    controlsEl.appendChild(playBtn);
    controlsEl.appendChild(hourSlider.el);
    controlsEl.appendChild(makeSep());
    controlsEl.appendChild(xrayBtn);
    controlsEl.appendChild(moonBtn);
    controlsEl.appendChild(eclipseBtn);

    function syncButtons() {
      playBtn.classList.toggle('is-active', state.playing);
      playBtn.textContent = state.playing ? '⏸ Pause' : '▶ Lecture';
      xrayBtn.classList.toggle('is-active', state.xray);
      moonBtn.classList.toggle('is-active', state.onMoon);
      eclipseBtn.classList.toggle('is-active', state.eclipseActive);
    }

    playBtn.addEventListener('click', function () {
      state.playing = !state.playing;
      if (state.playing && state.eclipseActive) {
        state.eclipseActive = false;
        state.eclipseT = 0;
      }
      syncButtons();
    });

    hourSlider.input.addEventListener('input', function () {
      state.hour = parseFloat(hourSlider.input.value);
      hourSlider.valEl.textContent = formatHour(state.hour);
      if (state.playing) {
        state.playing = false;
        syncButtons();
      }
      if (state.eclipseActive) {
        state.eclipseActive = false;
        state.eclipseT = 0;
        syncButtons();
      }
    });

    xrayBtn.addEventListener('click', function () {
      state.xray = !state.xray;
      if (state.xray && state.onMoon) {
        state.onMoon = false;
      }
      syncButtons();
    });

    moonBtn.addEventListener('click', function () {
      state.onMoon = !state.onMoon;
      if (state.onMoon) {
        state.eclipseActive = false;
        state.eclipseT = 0;
        state.xray = false;
      }
      syncButtons();
    });

    eclipseBtn.addEventListener('click', function () {
      state.playing = false;
      state.onMoon = false;
      state.xray = false;
      state.hour = 12.5;
      hourSlider.setValue(12.5);
      state.eclipseActive = true;
      state.eclipseT = 0.001;
      syncButtons();
    });

    function onPointerMove(e) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      state.pointerX = clamp((e.clientX - rect.left) / rect.width, 0.05, 0.95);
      state.pointerY = clamp((e.clientY - rect.top) / rect.height, 0.08, 0.72);
      state.pointerInside = true;
    }

    function onPointerLeave() {
      state.pointerInside = false;
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);

    function drawConstellation(stars, links, label, w, h, vis, t) {
      if (vis <= 0.02) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(145, 200, 255, ' + (vis * 0.42).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var i = 0; i < links.length; i++) {
        var a = stars[links[i][0]];
        var b = stars[links[i][1]];
        ctx.moveTo(a.nx * w, a.ny * h);
        ctx.lineTo(b.nx * w, b.ny * h);
      }
      ctx.stroke();

      var minY = 1;
      var sumX = 0;
      for (var j = 0; j < stars.length; j++) {
        var s = stars[j];
        var tw = 0.85 + 0.15 * Math.sin(t * 2.1 + j * 1.3);
        drawStar(ctx, s.nx * w, s.ny * h, s.r, 'rgb(215,236,255)', vis * tw, s.r > 2.45 ? 4 : 0);
        if (s.ny < minY) minY = s.ny;
        sumX += s.nx;
      }

      var lx = (sumX / stars.length) * w;
      var ly = Math.max(48, minY * h - 14);
      var fs = clamp(Math.round(Math.min(w, h) * 0.029), 11, 13);
      ctx.font = '600 ' + fs + 'px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(186, 222, 255, ' + (vis * 0.92).toFixed(3) + ')';
      ctx.fillText(label, clamp(lx, 56, w - 56), ly);
      ctx.restore();
    }

    function drawEarthHills(w, h, dayVis, twilightVis, isTotality) {
      var baseY = h * 0.78;
      // Distant hill
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w; x += Math.max(8, w / 48)) {
        var u = x / w;
        var y =
          baseY -
          h * 0.045 * Math.sin(u * Math.PI * 1.45 + 0.4) -
          h * 0.025 * Math.cos(u * Math.PI * 3.1);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      var farDay = [32, 66, 98];
      var farNight = [11, 19, 42];
      var farCol = rgbMix(farNight, farDay, dayVis * (1 - isTotality * 0.85));
      ctx.fillStyle = farCol;
      ctx.fill();

      // Near rolling hill
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x2 = 0; x2 <= w; x2 += Math.max(8, w / 48)) {
        var u2 = x2 / w;
        var y2 =
          baseY +
          h * 0.035 +
          h * 0.042 * Math.sin(u2 * Math.PI * 1.9 + 2.3) +
          h * 0.015 * Math.sin(u2 * Math.PI * 4.2);
        ctx.lineTo(x2, y2);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      var nearDay = [20, 46, 62];
      var nearNight = [7, 12, 26];
      ctx.fillStyle = rgbMix(nearNight, nearDay, dayVis * (1 - isTotality * 0.85));
      ctx.fill();

      // Subtle rim glow at twilight
      if (twilightVis > 0.05) {
        ctx.save();
        ctx.globalAlpha = twilightVis * 0.35;
        ctx.fillStyle = 'rgba(255, 148, 86, 0.25)';
        ctx.fillRect(0, baseY - h * 0.06, w, h * 0.08);
        ctx.restore();
      }

      // Cozy pine trees + tiny house silhouette on right hill
      var houseX = w * 0.74;
      var hu = 0.74;
      var houseY =
        baseY +
        h * 0.035 +
        h * 0.042 * Math.sin(hu * Math.PI * 1.9 + 2.3) +
        h * 0.015 * Math.sin(hu * Math.PI * 4.2);
      var sc = clamp(Math.min(w, h) / 460, 0.75, 1.2);

      ctx.save();
      ctx.fillStyle = rgbMix([5, 9, 20], [14, 34, 48], dayVis * (1 - isTotality * 0.85));
      // House body
      ctx.fillRect(houseX - 10 * sc, houseY - 12 * sc, 20 * sc, 14 * sc);
      ctx.beginPath();
      ctx.moveTo(houseX - 13 * sc, houseY - 11 * sc);
      ctx.lineTo(houseX, houseY - 22 * sc);
      ctx.lineTo(houseX + 13 * sc, houseY - 11 * sc);
      ctx.closePath();
      ctx.fill();

      // Warm window lights up when dark
      var lampAlpha = clamp(1 - dayVis * (1 - isTotality * 0.9), 0, 1);
      if (lampAlpha > 0.15) {
        ctx.fillStyle = 'rgba(255, 222, 120, ' + (lampAlpha * 0.95).toFixed(3) + ')';
        ctx.fillRect(houseX - 6 * sc, houseY - 8 * sc, 4.2 * sc, 4.5 * sc);
        ctx.fillRect(houseX + 2 * sc, houseY - 8 * sc, 4.2 * sc, 4.5 * sc);
      }

      // A few pine silhouettes on left hill
      var treePositions = [0.14, 0.18, 0.215, 0.84, 0.88];
      for (var tIdx = 0; tIdx < treePositions.length; tIdx++) {
        var tu = treePositions[tIdx];
        var tx = tu * w;
        var ty =
          baseY +
          h * 0.035 +
          h * 0.042 * Math.sin(tu * Math.PI * 1.9 + 2.3) +
          h * 0.015 * Math.sin(tu * Math.PI * 4.2) +
          2;
        var th = (14 + (tIdx % 3) * 5) * sc;
        var tw = th * 0.42;
        ctx.fillStyle = rgbMix([5, 9, 20], [14, 34, 48], dayVis * (1 - isTotality * 0.85));
        ctx.beginPath();
        ctx.moveTo(tx, ty - th);
        ctx.lineTo(tx - tw, ty);
        ctx.lineTo(tx + tw, ty);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawLunarSurface(w, h) {
      var baseY = h * 0.77;
      var grad = ctx.createLinearGradient(0, baseY - 10, 0, h);
      grad.addColorStop(0, '#7c8294');
      grad.addColorStop(0.25, '#595f70');
      grad.addColorStop(1, '#313644');

      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w; x += Math.max(8, w / 48)) {
        var u = x / w;
        var y = baseY + Math.sin(u * Math.PI * 1.2 + 0.5) * h * 0.025 + Math.cos(u * Math.PI * 3.5) * h * 0.008;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Crisp sunlit horizon rim
      ctx.strokeStyle = 'rgba(215, 224, 245, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Craters
      for (var i = 0; i < craters.length; i++) {
        var cr = craters[i];
        var cx = cr.nx * w;
        var cy = cr.ny * h;
        var rx = cr.rx * w;
        var ry = cr.ry * h;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
        ctx.fillStyle = 'rgba(28, 32, 44, 0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(205, 214, 232, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Tiny glowing blue Earth in upper-left lunar sky!
      var ex = w * 0.14;
      var ey = h * 0.19;
      var er = clamp(Math.min(w, h) * 0.032, 11, 17);
      ctx.save();
      var eg = ctx.createRadialGradient(ex - er * 0.3, ey - er * 0.3, 1, ex, ey, er * 1.6);
      eg.addColorStop(0, '#72c9ff');
      eg.addColorStop(0.6, '#1f6fd4');
      eg.addColorStop(1, 'rgba(31,111,212,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, er * 1.6, 0, TAU);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, TAU);
      ctx.fillStyle = '#2579e0';
      ctx.fill();
      ctx.fillStyle = 'rgba(90, 210, 145, 0.65)';
      ctx.beginPath();
      ctx.arc(ex - er * 0.22, ey - er * 0.1, er * 0.42, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(ex + er * 0.2, ey + er * 0.2, er * 0.45, er * 0.16, -0.3, 0, TAU);
      ctx.fill();
      ctx.font = '600 11px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(180, 224, 255, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText('Terre', ex, ey + er + 14);
      ctx.restore();
    }

    function render(now, dt) {
      stage.syncSize();
      var sz = stage.getSize();
      var w = sz.w;
      var h = sz.h;
      var dpr = sz.dpr;
      if (w < 2 || h < 2) return;

      var t = now * 0.001;

      // Smooth 24h day/night playback when Lecture is toggled on
      if (state.playing && !state.eclipseActive) {
        state.hour = (state.hour + dt * 2.1) % 24;
        hourSlider.setValue(state.hour);
      }

      // Update eclipse animation (total duration ~8.5s)
      var eclipseDarkness = 0;
      var eclipseOffset = 2.0; // in sun radii
      var totalityFactor = 0;
      if (state.eclipseActive) {
        state.eclipseT += dt / 8.8;
        if (state.eclipseT >= 1) {
          state.eclipseActive = false;
          state.eclipseT = 0;
          syncButtons();
        } else {
          // Smooth pause near totality (0.38..0.62)
          var p = state.eclipseT;
          if (p < 0.36) {
            var u = smoothstep(0, 0.36, p);
            eclipseOffset = lerp(-3.1, -0.06, u);
          } else if (p < 0.64) {
            var u2 = (p - 0.36) / 0.28;
            eclipseOffset = lerp(-0.06, 0.06, u2);
          } else {
            var u3 = smoothstep(0.64, 1.0, p);
            eclipseOffset = lerp(0.06, 3.1, u3);
          }
          var dist = Math.abs(eclipseOffset);
          eclipseDarkness = clamp(1 - smoothstep(0.12, 1.9, dist), 0, 1);
          totalityFactor = clamp(1 - smoothstep(0.05, 0.24, dist), 0, 1);
        }
      }

      // Smooth pointer for X-ray lens
      var targetPX = state.pointerInside ? state.pointerX : 0.5 + Math.cos(t * 0.55) * 0.24;
      var targetPY = state.pointerInside ? state.pointerY : 0.34 + Math.sin(t * 0.72) * 0.1;
      state.smoothPX = lerp(state.smoothPX, targetPX, Math.min(1, dt * 8));
      state.smoothPY = lerp(state.smoothPY, targetPY, Math.min(1, dt * 8));

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Deep space background (always there!)
      var spaceGrad = ctx.createLinearGradient(0, 0, 0, h);
      spaceGrad.addColorStop(0, '#040817');
      spaceGrad.addColorStop(0.65, '#091129');
      spaceGrad.addColorStop(1, '#0e1938');
      ctx.fillStyle = spaceGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Always draw the full starry sky (stars NEVER turn off!)
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var tw = 0.72 + 0.28 * Math.sin(t * st.speed + st.phase);
        drawStar(ctx, st.nx * w, st.ny * h, st.r, st.color, st.alpha * tw, 0);
      }

      // Sun trajectory based on hour (sunrise 6h, zenith 12.5h, sunset 19h)
      var sunAngle = ((state.hour - 12.5) / 13) * Math.PI; // 0 at 12.5h, +-PI/2 at 6h/19h
      var sunElev = Math.cos(sunAngle); // 1 at noon, 0 at 6h/19h, -1 at midnight
      var sunX = w * (0.5 + Math.sin(sunAngle) * 0.42);
      var sunY = h * (0.81 - sunElev * 0.58);
      var sunR = clamp(Math.min(w, h) * 0.052, 16, 26);

      // Day & twilight factors
      var rawDay = smoothstep(-0.14, 0.24, sunElev);
      var twilight = smoothstep(-0.22, 0.03, sunElev) * (1 - smoothstep(0.06, 0.34, sunElev));
      var effectiveAtmo = state.onMoon ? 0 : rawDay * (1 - eclipseDarkness * 0.92);

      // Determine constellation visibility (visible at night, on Moon, during eclipse, or with X-ray!)
      var starReveal = clamp(1 - effectiveAtmo * (state.xray ? 0.25 : 0.98), 0, 1);
      drawConstellation(grandeOurse, grandeOurseLinks, 'Grande Ourse', w, h, Math.max(starReveal, state.xray ? 0.85 : 0), t);
      drawConstellation(cassiopee, cassiopeeLinks, 'Cassiopée', w, h, Math.max(starReveal, state.xray ? 0.85 : 0), t);

      // Night moon when sun is down (real tonight's moon phase!)
      if (!state.onMoon && !state.eclipseActive && rawDay < 0.45) {
        var tonightQ6 = getTonightSkyInfo();
        var moonVis = 1 - smoothstep(0.05, 0.45, rawDay);
        var mx = w * 0.52;
        var my = h * 0.22;
        var mr = clamp(Math.min(w, h) * 0.038, 12, 19);
        ctx.save();
        ctx.globalAlpha = moonVis;
        var glowBoost = 0.25 + tonightQ6.moon.frac * 0.45;
        var mg = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 2.8);
        mg.addColorStop(0, 'rgba(220, 234, 255, ' + glowBoost.toFixed(2) + ')');
        mg.addColorStop(1, 'rgba(220, 234, 255, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, mr * 2.8, 0, TAU);
        ctx.fill();
        drawRealMoonDisk(ctx, mx, my, mr, tonightQ6.moon.frac, tonightQ6.moon.waxing);
        ctx.font = '600 10.5px ' + FONT_FAMILY;
        ctx.fillStyle = 'rgba(205, 224, 255, 0.84)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('Lune de ce soir (' + tonightQ6.moon.pct + ' %)', mx, my + mr + 7);
        ctx.restore();
      }

      // 3. Blue Atmospheric Sky Veil (only on Earth!)
      if (!state.onMoon && (rawDay > 0.005 || twilight > 0.005)) {
        var veilAlpha = effectiveAtmo * (state.xray ? 0.26 : 0.97);
        var skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.82);
        if (eclipseDarkness > 0.1) {
          skyGrad.addColorStop(0, 'rgba(10, 22, 58, ' + (rawDay * lerp(0.97, 0.24, eclipseDarkness)).toFixed(3) + ')');
          skyGrad.addColorStop(0.68, 'rgba(20, 48, 104, ' + (rawDay * lerp(0.95, 0.20, eclipseDarkness)).toFixed(3) + ')');
          skyGrad.addColorStop(1, 'rgba(224, 128, 72, ' + (eclipseDarkness * 0.42).toFixed(3) + ')');
        } else {
          skyGrad.addColorStop(0, 'rgba(34, 118, 224, ' + veilAlpha.toFixed(3) + ')');
          skyGrad.addColorStop(0.62, 'rgba(78, 166, 245, ' + veilAlpha.toFixed(3) + ')');
          skyGrad.addColorStop(1, 'rgba(150, 210, 252, ' + (veilAlpha * 0.96).toFixed(3) + ')');
        }

        // If X-ray is active during daytime, punch out a soft circular X-ray spotlight!
        if (state.xray && rawDay > 0.15) {
          var lx = state.smoothPX * w;
          var ly = state.smoothPY * h;
          var lr = clamp(Math.min(w, h) * 0.21, 58, 108);

          ctx.save();
          // Draw atmospheric veil with circular hole punched via even-odd clip
          ctx.beginPath();
          ctx.rect(0, 0, w, h);
          ctx.arc(lx, ly, lr, 0, TAU, true);
          ctx.clip('evenodd');
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, w, h * 0.85);
          ctx.restore();

          // Subtle tinted X-ray ring glow
          ctx.save();
          var xGlow = ctx.createRadialGradient(lx, ly, lr * 0.72, lx, ly, lr * 1.12);
          xGlow.addColorStop(0, 'rgba(72, 232, 255, 0)');
          xGlow.addColorStop(0.75, 'rgba(72, 232, 255, 0.12)');
          xGlow.addColorStop(1, 'rgba(72, 232, 255, 0)');
          ctx.fillStyle = xGlow;
          ctx.beginPath();
          ctx.arc(lx, ly, lr * 1.12, 0, TAU);
          ctx.fill();

          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = 'rgba(108, 236, 255, 0.78)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, TAU);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.font = '600 11px ' + FONT_FAMILY;
          ctx.fillStyle = 'rgba(148, 242, 255, 0.92)';
          ctx.textAlign = 'center';
          ctx.fillText('Rayon X', lx, clamp(ly + lr + 14, 24, h * 0.75));
          ctx.restore();
        } else {
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, w, h * 0.85);
        }

        // Sunrise / sunset warm horizon glow
        if (twilight > 0.02 && !state.xray) {
          var twG = ctx.createRadialGradient(sunX, h * 0.8, 10, sunX, h * 0.8, w * 0.55);
          twG.addColorStop(0, 'rgba(255, 148, 72, ' + (twilight * 0.75).toFixed(3) + ')');
          twG.addColorStop(0.45, 'rgba(218, 92, 108, ' + (twilight * 0.42).toFixed(3) + ')');
          twG.addColorStop(1, 'rgba(60, 40, 110, 0)');
          ctx.fillStyle = twG;
          ctx.fillRect(0, 0, w, h * 0.85);
        }
      }

      // 4. Sun & Total Solar Eclipse Corona
      if (sunElev > -0.18) {
        ctx.save();
        var sunAlpha = smoothstep(-0.18, 0.02, sunElev);
        ctx.globalAlpha = sunAlpha;

        // Outer solar halo (dimmed during totality)
        var haloScale = state.onMoon ? 2.8 : 4.6;
        var haloAlpha = (1 - totalityFactor * 0.88) * (state.xray ? 0.5 : 1);
        if (haloAlpha > 0.02) {
          var sg = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * haloScale);
          sg.addColorStop(0, 'rgba(255, 250, 224, ' + (0.9 * haloAlpha).toFixed(3) + ')');
          sg.addColorStop(0.28, 'rgba(255, 214, 118, ' + (0.45 * haloAlpha).toFixed(3) + ')');
          sg.addColorStop(1, 'rgba(255, 195, 80, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sunX, sunY, sunR * haloScale, 0, TAU);
          ctx.fill();
        }

        // Solar Corona during Eclipse totality!
        if (totalityFactor > 0.02) {
          ctx.save();
          ctx.globalAlpha = totalityFactor;
          // Pearly asymmetric coronal streamers
          for (var sIdx = 0; sIdx < 12; sIdx++) {
            var ang = (sIdx / 12) * TAU + Math.sin(sIdx * 2.1) * 0.14;
            var stretch = sIdx % 3 === 0 ? 3.5 : sIdx % 2 === 0 ? 2.7 : 2.15;
            ctx.save();
            ctx.translate(sunX, sunY);
            ctx.rotate(ang);
            var cg = ctx.createRadialGradient(0, 0, sunR * 0.9, 0, 0, sunR * stretch);
            cg.addColorStop(0, 'rgba(245, 250, 255, 0.85)');
            cg.addColorStop(0.32, 'rgba(195, 224, 255, 0.32)');
            cg.addColorStop(1, 'rgba(140, 190, 255, 0)');
            ctx.fillStyle = cg;
            ctx.scale(1, 0.36);
            ctx.beginPath();
            ctx.arc(0, 0, sunR * stretch, 0, TAU);
            ctx.fill();
            ctx.restore();
          }
          // Soft inner pearly corona halo
          var innerC = ctx.createRadialGradient(sunX, sunY, sunR * 0.95, sunX, sunY, sunR * 2.4);
          innerC.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          innerC.addColorStop(0.25, 'rgba(215, 236, 255, 0.55)');
          innerC.addColorStop(1, 'rgba(160, 200, 255, 0)');
          ctx.fillStyle = innerC;
          ctx.beginPath();
          ctx.arc(sunX, sunY, sunR * 2.4, 0, TAU);
          ctx.fill();
          ctx.restore();
        }

        // Sun disk
        ctx.fillStyle = '#fff9e3';
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, TAU);
        ctx.fill();

        // Eclipsing dark Moon disk
        if (state.eclipseActive) {
          var moonEX = sunX + eclipseOffset * sunR;
          var moonEY = sunY - eclipseOffset * sunR * 0.12;
          ctx.fillStyle = '#050814';
          ctx.beginPath();
          ctx.arc(moonEX, moonEY, sunR * 1.03, 0, TAU);
          ctx.fill();

          // Diamond ring flash just entering/exiting totality!
          var distE = Math.abs(eclipseOffset);
          if (distE > 0.08 && distE < 0.34) {
            var ringPower = 1 - Math.abs(distE - 0.18) / 0.16;
            ringPower = clamp(ringPower, 0, 1);
            var side = eclipseOffset < 0 ? 1 : -1;
            drawStar(ctx, sunX + side * sunR * 0.95, sunY, 5.5 * ringPower, 'rgb(255,250,235)', ringPower, 4);
          }
        }
        ctx.restore();
      }

      // 5. Landscape
      if (state.onMoon) {
        drawLunarSurface(w, h);
      } else {
        drawEarthHills(w, h, rawDay, twilight, totalityFactor);
      }

      // 6. Clean non-overlapping HUD badges
      var fs = clamp(Math.round(Math.min(w, h) * 0.028), 11, 13);
      var statusText;
      var statusDot = '#6ec8ff';
      if (state.onMoon) {
        statusText = 'Sur la Lune (' + formatHour(state.hour) + ') — Aucune atmosphère';
        statusDot = '#c9d4e8';
      } else if (state.eclipseActive) {
        statusText = totalityFactor > 0.35 ? 'Éclipse totale ! (12h30)' : 'Éclipse solaire en cours…';
        statusDot = '#ffd97a';
      } else if (rawDay > 0.65) {
        statusText = 'Jour (' + formatHour(state.hour) + ') — Ciel bleu';
        statusDot = '#ffd35a';
      } else if (twilight > 0.18) {
        statusText = (state.hour < 12 ? 'Aube' : 'Crépuscule') + ' (' + formatHour(state.hour) + ')';
        statusDot = '#ff985a';
      } else {
        statusText = 'Nuit (' + formatHour(state.hour) + ') — Étoiles visibles';
        statusDot = '#8ab8ff';
      }

      var leftPill = drawPill(ctx, 12, 12, statusText, {
        fontSize: fs,
        dotColor: statusDot,
        boundsW: w,
        boundsH: h,
      });

      var rightMsg = null;
      var rightOpts = { fontSize: fs, align: 'right', boundsW: w, boundsH: h };
      if (state.xray && !state.onMoon) {
        rightMsg = 'Les étoiles sont toujours là !';
        rightOpts.border = 'rgba(108, 236, 255, 0.85)';
        rightOpts.color = '#bff8ff';
        rightOpts.dashed = true;
      } else if (state.onMoon) {
        rightMsg = 'Sans air, le ciel reste noir même en plein jour !';
        rightOpts.border = 'rgba(205, 220, 250, 0.55)';
      } else if (state.eclipseActive && totalityFactor > 0.35) {
        rightMsg = 'Soleil caché → les étoiles réapparaissent !';
        rightOpts.border = 'rgba(255, 215, 118, 0.72)';
        rightOpts.color = '#fff2cb';
      }

      if (rightMsg) {
        ctx.font = '600 ' + fs + 'px ' + FONT_FAMILY;
        var estW = ctx.measureText(rightMsg).width + 26;
        if (leftPill.x + leftPill.w + 10 + estW > w - 12) {
          // Stack neatly underneath left pill on narrow screens
          rightOpts.align = 'left';
          drawPill(ctx, 12, leftPill.y + leftPill.h + 8, rightMsg, rightOpts);
        } else {
          drawPill(ctx, w - 12, 12, rightMsg, rightOpts);
        }
      } else if (!state.onMoon && rawDay > 0.7 && !state.eclipseActive) {
        var dayHint = w < 460
          ? 'Les étoiles brillent : teste Rayon X, Lune ou Éclipse !'
          : 'Les étoiles brillent derrière ce bleu : teste Rayon X, la Lune ou l’Éclipse !';
        drawPill(ctx, w * 0.5, h - 12, dayHint, {
          fontSize: clamp(fs - 1, 10.5, 12),
          align: 'center',
          valign: 'bottom',
          bg: 'rgba(6, 14, 34, 0.76)',
          border: 'rgba(130, 195, 255, 0.35)',
          boundsW: w,
          boundsH: h,
        });
      }

      ctx.restore();
    }

    var rafId = null;
    var lastTime = 0;
    var destroyed = false;

    function loop(now) {
      if (destroyed) return;
      var dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016;
      lastTime = now;
      render(now, dt);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (destroyed || rafId !== null) return;
      lastTime = 0;
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function destroy() {
      destroyed = true;
      stop();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      stage.destroy();
    }

    return { start: start, stop: stop, destroy: destroy };
  };

  // ===========================================================================
  // Q7 — Peut-on encore découvrir de nouvelles étoiles ?
  // ===========================================================================

  window.ELISE_SIMS.q7 = function (stageEl, controlsEl) {
    controlsEl.innerHTML = "";

    var stage = createStage(stageEl);
    var canvas = stage.canvas;
    var ctx = stage.ctx;
    canvas.style.cursor = "pointer";

    var LEVELS = [
      { name: "👀 Œil nu, en ville", lim: 3, txt: "En ville, à l’œil nu : seulement quelques dizaines à quelques centaines d’étoiles." },
      { name: "👀 Œil nu, campagne", lim: 6, txt: "Loin des villes : environ 3 000 étoiles visibles à la fois… et la Voie lactée !" },
      { name: "🔭 Jumelles", lim: 9, txt: "Avec des jumelles : plus de 100 000 étoiles dans tout le ciel !" },
      { name: "🔭 Télescope amateur", lim: 12.5, txt: "Avec un télescope d’amateur : des millions d’étoiles !" },
      { name: "🛰️ Satellite Gaia", lim: 16, txt: "Le satellite Gaia a cartographié ~2 milliards d’étoiles… moins de 2 % de la Voie lactée !" },
      { name: "🛰️ Télescope James Webb", lim: 21, txt: "James Webb perce la poussière en infrarouge et révèle des étoiles et galaxies très lointaines !" }
    ];

    function tempToRGB(k) {
      var t = k / 100;
      var r, g, b;
      if (t <= 66) {
        r = 255;
        g = clamp(99.47 * Math.log(Math.max(1, t)) - 161.12, 0, 255);
        b = t <= 19 ? 0 : clamp(138.52 * Math.log(Math.max(1, t - 10)) - 305.04, 0, 255);
      } else {
        r = clamp(329.7 * Math.pow(t - 60, -0.1332), 0, 255);
        g = clamp(288.12 * Math.pow(t - 60, -0.0755), 0, 255);
        b = 255;
      }
      return [Math.round(r), Math.round(g), Math.round(b)];
    }

    function gauss(rngFn) {
      var u = Math.max(1e-6, rngFn());
      var v = rngFn();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
    }

    var rng = mulberry32(772026);
    var fieldStars = [];
    var galaxies = [];
    var alphaExp = 0.12;
    var mMin = -1;
    var mMax = 21;
    var span = Math.pow(10, alphaExp * (mMax - mMin)) - 1;
    for (var i = 0; i < 2600; i++) {
      var sx = rng();
      var sy = rng() < 0.55 ? clamp(0.5 + (sx - 0.5) * 0.55 + gauss(rng) * 0.11, 0.02, 0.98) : rng();
      var mag = mMin + Math.log10(1 + rng() * span) / alphaExp;
      fieldStars.push({ x: sx, y: sy, m: mag, c: tempToRGB(2800 + Math.pow(rng(), 1.5) * 12000) });
    }
    for (var gi = 0; gi < 16; gi++) {
      galaxies.push({
        x: 0.06 + rng() * 0.88,
        y: 0.10 + rng() * 0.80,
        s: 2.5 + rng() * 5.2,
        e: 0.32 + rng() * 0.48,
        a: rng() * Math.PI,
        c: rng() < 0.5 ? [255, 210, 170] : [190, 205, 255]
      });
    }

    var mode = "inst"; // "inst" | "game"
    var lev = 2; // Start at Jumelles so the slider immediately feels inviting!
    var limCur = LEVELS[lev].lim;

    var game = { base: [], intruder: null, found: false, score: 0, miss: null, nextAt: 0 };
    var nowSec = 0;

    // Live dates for blink comparator photos A (yesterday) & B (today)
    var todayD = new Date();
    var yestD = new Date(todayD.getTime() - 86400000);
    var labelA = "📷 Photo A · " + yestD.getDate() + " " + FR_MONTHS[yestD.getMonth()];
    var labelB = "📷 Photo B · " + todayD.getDate() + " " + FR_MONTHS[todayD.getMonth()];

    // Controls: Mode Tabs + Instrument Slider + Info Banner
    var tabInst = makeBtn("🔭 Instruments", { active: true });
    var tabGame = makeBtn("🎮 Jeu de l’intrus");
    var instSlider = makeSlider("Instrument", 0, 5, 1, lev, function (v) {
      return LEVELS[clamp(Math.round(v), 0, 5)].name;
    });
    var captionBar = document.createElement("div");
    captionBar.className = "sim-tonight-bar";

    controlsEl.appendChild(tabInst);
    controlsEl.appendChild(tabGame);
    controlsEl.appendChild(makeSep());
    controlsEl.appendChild(instSlider.el);
    controlsEl.appendChild(captionBar);

    function newRound() {
      var r2 = Math.random;
      game.base = [];
      for (var k = 0; k < 78; k++) {
        game.base.push({ x: 0.05 + r2() * 0.9, y: 0.12 + r2() * 0.82, s: Math.pow(r2(), 2.1) });
      }
      var ok = false;
      var ex = null;
      while (!ok) {
        ex = { x: 0.12 + r2() * 0.76, y: 0.18 + r2() * 0.68, s: 0.42 + r2() * 0.3 };
        ok = game.base.every(function (b) { return Math.hypot(b.x - ex.x, b.y - ex.y) > 0.075; });
      }
      game.intruder = ex;
      game.found = false;
      game.miss = null;
      if (mode === "game") {
        captionBar.textContent = game.score
          ? "⭐ Découvertes : " + game.score + " — trouve la nouvelle étoile qui clignote !"
          : "👀 Compare les 2 nuits : une nouvelle étoile clignote… trouve-la et touche-la !";
      }
    }
    newRound();

    function setLev(v) {
      lev = clamp(Math.round(v), 0, 5);
      instSlider.setValue(lev);
      if (mode === "inst") {
        captionBar.textContent = LEVELS[lev].txt;
      }
    }

    function setMode(m) {
      mode = m;
      tabInst.classList.toggle("is-active", m === "inst");
      tabGame.classList.toggle("is-active", m === "game");
      instSlider.el.style.display = m === "inst" ? "" : "none";
      if (m === "inst") {
        captionBar.textContent = LEVELS[lev].txt;
      } else {
        captionBar.textContent = game.score
          ? "⭐ Découvertes : " + game.score + " — trouve la nouvelle étoile qui clignote !"
          : "👀 Compare les 2 nuits : une nouvelle étoile clignote… trouve-la et touche-la !";
      }
    }

    setLev(lev);
    setMode("inst");

    tabInst.addEventListener("click", function () { setMode("inst"); });
    tabGame.addEventListener("click", function () { setMode("game"); });
    instSlider.input.addEventListener("input", function () { setLev(parseFloat(instSlider.input.value)); });

    function onPointerDown(e) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = e.clientX - rect.left;
      var py = e.clientY - rect.top;
      if (mode === "inst") {
        setLev((lev + 1) % LEVELS.length);
        return;
      }
      if (game.found) return;
      var exx = game.intruder.x * rect.width;
      var eyy = game.intruder.y * rect.height;
      var hitR = Math.max(26, Math.min(rect.width, rect.height) * 0.075);
      if (Math.hypot(px - exx, py - eyy) < hitR) {
        game.found = true;
        game.score += 1;
        game.nextAt = nowSec + 2.3;
        captionBar.textContent = "🎉 Bravo ! Tu as découvert une « nouvelle » étoile (supernova ou étoile variable) ! Découvertes : " + game.score;
      } else {
        game.miss = { x: px, y: py, t: nowSec };
        captionBar.textContent = "🤔 Pas là… regarde bien le point qui apparaît et disparaît !";
      }
    }
    canvas.addEventListener("pointerdown", onPointerDown);

    function drawSoftGlow(x, y, rad, rgb, alpha) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + alpha.toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, TAU);
      ctx.fill();
    }

    function render(now, dt) {
      stage.syncSize();
      var sz = stage.getSize();
      var w = sz.w;
      var h = sz.h;
      var dpr = sz.dpr;
      if (w < 2 || h < 2) return;

      var t = now * 0.001;
      nowSec = t;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#030510";
      ctx.fillRect(0, 0, w, h);

      var fs = clamp(Math.round(Math.min(w, h) * 0.03), 11, 13.5);

      if (mode === "inst") {
        var target = LEVELS[lev].lim;
        limCur = lerp(limCur, target, 1 - Math.pow(0.02, dt));

        // City light pollution haze on level 0
        if (lev === 0) {
          var cg = ctx.createLinearGradient(0, h, 0, 0);
          cg.addColorStop(0, "rgba(255, 150, 70, 0.34)");
          cg.addColorStop(1, "rgba(255, 150, 70, 0)");
          ctx.fillStyle = cg;
          ctx.fillRect(0, 0, w, h);
        }

        // Diagonal Milky Way glow
        var haze = smoothstep(4.5, 8, limCur) * (1 - smoothstep(12, 18, limCur) * 0.55);
        if (haze > 0.01) {
          ctx.save();
          ctx.translate(w * 0.5, h * 0.5);
          ctx.rotate(Math.atan2(0.55 * h, w));
          var hg = ctx.createLinearGradient(0, -h * 0.25, 0, h * 0.25);
          hg.addColorStop(0, "rgba(180, 175, 255, 0)");
          hg.addColorStop(0.5, "rgba(200, 195, 255, " + (0.20 * haze).toFixed(3) + ")");
          hg.addColorStop(1, "rgba(180, 175, 255, 0)");
          ctx.fillStyle = hg;
          ctx.fillRect(-w, -h * 0.25, w * 2, h * 0.5);
          ctx.restore();
        }

        // Deep distant galaxies revealed at JWST level
        var gA = smoothstep(17.5, 21, limCur);
        if (gA > 0.01) {
          for (var gIdx = 0; gIdx < galaxies.length; gIdx++) {
            var gal = galaxies[gIdx];
            ctx.save();
            ctx.translate(gal.x * w, gal.y * h);
            ctx.rotate(gal.a);
            ctx.scale(1, gal.e);
            drawSoftGlow(0, 0, gal.s * 2.4, gal.c, 0.85 * gA);
            ctx.restore();
          }
        }

        // Render stars below limiting magnitude
        var shown = 0;
        for (var si = 0; si < fieldStars.length; si++) {
          var s = fieldStars[si];
          if (s.m > limCur) continue;
          shown++;
          var b = clamp((limCur - s.m) / 6, 0, 1);
          var rad = 0.5 + 2.4 * Math.pow(b, 1.55);
          var al = 0.32 + 0.68 * b;
          var px = s.x * w;
          var py = s.y * h;
          ctx.fillStyle = "rgba(" + s.c[0] + "," + s.c[1] + "," + s.c[2] + "," + al.toFixed(3) + ")";
          if (rad < 1.1) {
            ctx.fillRect(px, py, rad * 1.6, rad * 1.6);
          } else {
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, TAU);
            ctx.fill();
            if (b > 0.72) {
              drawSoftGlow(px, py, rad * 3.8, s.c, 0.26);
            }
          }
        }

        // Clean HUD pills
        var pTop = drawPill(ctx, 12, 12, LEVELS[lev].name + " • " + shown.toLocaleString("fr-FR") + " étoiles sur cette image", {
          fontSize: fs,
          dotColor: lev >= 4 ? "#ffd166" : "#64dfdf",
          border: lev >= 4 ? "rgba(255, 209, 102, 0.55)" : "rgba(100, 223, 223, 0.4)",
          boundsW: w,
          boundsH: h
        });
        drawPill(ctx, w - 12, h - 12, "Touche l’image ou glisse le curseur", {
          fontSize: clamp(fs - 1.5, 10.5, 12),
          align: "right",
          valign: "bottom",
          bg: "rgba(6, 12, 28, 0.76)",
          border: "rgba(160, 195, 255, 0.28)",
          boundsW: w,
          boundsH: h
        });
      } else {
        // Blink comparator game: Photo A vs Photo B
        var blinkB = Math.floor(t * 1.65) % 2 === 1;
        for (var bi = 0; bi < game.base.length; bi++) {
          var bs = game.base[bi];
          var br = 0.7 + 2.2 * bs.s;
          ctx.fillStyle = "rgba(235, 244, 255, " + (0.45 + 0.55 * bs.s).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(bs.x * w, bs.y * h, br, 0, TAU);
          ctx.fill();
        }
        if (blinkB || game.found) {
          var ex = game.intruder;
          var er = 0.9 + 2.3 * ex.s;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex.x * w, ex.y * h, er, 0, TAU);
          ctx.fill();
          if (game.found) {
            drawSoftGlow(ex.x * w, ex.y * h, 16, [255, 240, 175], 0.85);
          }
        }
        if (game.found) {
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(game.intruder.x * w, game.intruder.y * h, 18 + 3 * Math.sin(t * 6), 0, TAU);
          ctx.stroke();
          if (t > game.nextAt) newRound();
        }
        if (game.miss && t - game.miss.t < 0.6) {
          var mp = (t - game.miss.t) / 0.6;
          ctx.strokeStyle = "rgba(255, 107, 107, " + (1 - mp).toFixed(2) + ")";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(game.miss.x, game.miss.y, 12 + mp * 26, 0, TAU);
          ctx.stroke();
        }

        drawPill(ctx, 12, 12, blinkB ? labelB : labelA, {
          fontSize: fs,
          dotColor: blinkB ? "#ffd166" : "#64dfdf",
          color: blinkB ? "#fff3c4" : "#d8f5ff",
          border: blinkB ? "rgba(255, 209, 102, 0.55)" : "rgba(100, 223, 223, 0.45)",
          boundsW: w,
          boundsH: h
        });
        drawPill(ctx, w - 12, 12, "⭐ " + game.score, {
          fontSize: fs,
          align: "right",
          border: "rgba(255, 209, 102, 0.5)",
          color: "#ffd166",
          boundsW: w,
          boundsH: h
        });
      }

      ctx.restore();
    }

    var rafId = null;
    var lastTime = 0;
    var destroyed = false;

    function loop(now) {
      if (destroyed) return;
      var dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016;
      lastTime = now;
      render(now, dt);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (destroyed || rafId !== null) return;
      lastTime = 0;
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function destroy() {
      destroyed = true;
      stop();
      canvas.removeEventListener("pointerdown", onPointerDown);
      stage.destroy();
    }

    return { start: start, stop: stop, destroy: destroy };
  };

  // ===========================================================================
  // Q8 — Quelle est la meilleure période pour regarder les étoiles ?
  // ===========================================================================

  window.ELISE_SIMS.q8 = function (stageEl, controlsEl) {
    controlsEl.innerHTML = '';

    var stage = createStage(stageEl);
    var canvas = stage.canvas;
    var ctx = stage.ctx;

    var tonight = getTonightSkyInfo();
    var state = {
      season: tonight.season, // 'summer' | 'winter' (matches tonight's real season!)
      moonPhase: tonight.moon.pct, // 0..100 (matches tonight's real moon!)
      waxing: tonight.moon.waxing,
      location: 'campagne', // 'ville' | 'campagne' | 'montagne'
    };

    var rng = mulberry32(8082026);
    var stars = [];
    var sCols = ['rgb(220,235,255)', 'rgb(255,248,236)', 'rgb(255,222,175)', 'rgb(188,218,255)'];
    for (var i = 0; i < 360; i++) {
      // mag: 0 (brightest) .. 1 (faintest)
      var mag = Math.pow(rng(), 0.72);
      stars.push({
        nx: rng(),
        ny: 0.03 + rng() * 0.74,
        mag: mag,
        r: lerp(2.1, 0.55, mag),
        phase: rng() * TAU,
        speed: 1.0 + rng() * 2.2,
        color: sCols[Math.floor(rng() * sCols.length)],
      });
    }

    // Milky way micro-stars along diagonal band (bottom-left to top-right)
    var mwStars = [];
    for (var m = 0; m < 190; m++) {
      var u = rng();
      var spread = (rng() + rng() - 1) * 0.12;
      mwStars.push({
        nx: clamp(lerp(0.06, 0.88, u) + spread * 0.8, 0.01, 0.99),
        ny: clamp(lerp(0.76, 0.06, u) + spread * 0.9, 0.02, 0.78),
        r: 0.45 + rng() * 0.95,
        alpha: 0.35 + rng() * 0.55,
      });
    }

    // City buildings deterministic
    var buildings = [];
    var bx = 0;
    while (bx < 1.02) {
      var bw = 0.032 + rng() * 0.045;
      var bh = 0.08 + rng() * 0.14;
      var wins = [];
      var cols = Math.max(2, Math.floor(bw * 80));
      var rows = Math.max(3, Math.floor(bh * 45));
      for (var wy = 0; wy < rows; wy++) {
        for (var wx = 0; wx < cols; wx++) {
          if (rng() > 0.45) {
            wins.push({
              u: (wx + 0.5) / cols,
              v: (wy + 0.5) / rows,
              warm: rng() > 0.25,
            });
          }
        }
      }
      buildings.push({ x: bx, w: bw, h: bh, wins: wins });
      bx += bw * (0.88 + rng() * 0.16);
    }

    // Perseid shooting stars state
    var meteors = [];
    var nextMeteorIn = 1.2;

    // Controls
    var tonightBar = document.createElement('div');
    tonightBar.className = 'sim-tonight-bar';
    var ns = tonight.nextShower;
    var whenTxt = ns
      ? (ns.days === 0 ? 'ce soir !' : ns.days === 1 ? 'demain !' : 'dans ' + ns.days + ' jours')
      : '';
    var showerHtml = ns
      ? ' • 🌠 <strong>' + ns.name + '</strong> (' + ns.nightStr + ', ' + whenTxt + ' — Lune ' + ns.moonPct + ' %' + (ns.moonPct <= 35 ? ' 👍' : '') + ')'
      : '';
    tonightBar.innerHTML =
      '<span>🌙 <strong>Ce soir (' + tonight.dateShort + ') :</strong> ' + tonight.moon.name + ' (' + tonight.moon.pct + ' %)' + showerHtml + '</span>';
    controlsEl.appendChild(tonightBar);

    var btnTonight = makeBtn('🌙 Ce soir (' + tonight.moon.pct + ' %)', { accent: true });
    var btnSummer = makeBtn('Été (Août)', { active: state.season === 'summer' });
    var btnWinter = makeBtn('Hiver (Janvier)', { active: state.season === 'winter' });
    var moonSlider = makeSlider('Phase de la Lune', 0, 100, 1, state.moonPhase, function (v) {
      return Math.round(v) + '%';
    });
    var btnCity = makeBtn('Ville');
    var btnCountry = makeBtn('Campagne', { active: true });
    var btnMountain = makeBtn('Montagne');

    controlsEl.appendChild(btnTonight);
    controlsEl.appendChild(btnSummer);
    controlsEl.appendChild(btnWinter);
    controlsEl.appendChild(makeSep());
    controlsEl.appendChild(moonSlider.el);
    controlsEl.appendChild(makeSep());
    controlsEl.appendChild(btnCity);
    controlsEl.appendChild(btnCountry);
    controlsEl.appendChild(btnMountain);

    function syncButtons() {
      btnSummer.classList.toggle('is-active', state.season === 'summer');
      btnWinter.classList.toggle('is-active', state.season === 'winter');
      btnCity.classList.toggle('is-active', state.location === 'ville');
      btnCountry.classList.toggle('is-active', state.location === 'campagne');
      btnMountain.classList.toggle('is-active', state.location === 'montagne');
    }

    btnTonight.addEventListener('click', function () {
      state.season = tonight.season;
      state.moonPhase = tonight.moon.pct;
      state.waxing = tonight.moon.waxing;
      moonSlider.setValue(state.moonPhase);
      syncButtons();
    });

    btnSummer.addEventListener('click', function () {
      state.season = 'summer';
      syncButtons();
    });
    btnWinter.addEventListener('click', function () {
      state.season = 'winter';
      syncButtons();
    });
    moonSlider.input.addEventListener('input', function () {
      state.moonPhase = parseFloat(moonSlider.input.value);
      moonSlider.valEl.textContent = Math.round(state.moonPhase) + '%';
    });
    btnCity.addEventListener('click', function () {
      state.location = 'ville';
      syncButtons();
    });
    btnCountry.addEventListener('click', function () {
      state.location = 'campagne';
      syncButtons();
    });
    btnMountain.addEventListener('click', function () {
      state.location = 'montagne';
      syncButtons();
    });

    function computeSkyQuality() {
      var locBase = state.location === 'montagne' ? 10.0 : state.location === 'campagne' ? 8.8 : 3.4;
      var moonPenalty = Math.pow(state.moonPhase / 100, 1.35) * (state.location === 'ville' ? 1.8 : 3.8);
      var raw = clamp(locBase - moonPenalty, 1, 10);
      var score = Math.round(raw * 10) / 10;
      var displayScore = Math.round(raw);
      var verdict;
      if (raw >= 8.6) {
        verdict =
          state.season === 'summer'
            ? 'Ciel extraordinaire ! Voie lactée visible ✨'
            : 'Ciel extraordinaire ! Orion et Sirius éblouissants ✨';
      } else if (raw >= 6.8) {
        verdict = 'Très beau ciel ! Parfait pour observer';
      } else if (state.location === 'ville' && state.moonPhase >= 65) {
        verdict = 'Ville + Pleine Lune : presque tout est effacé !';
      } else if (state.location === 'ville') {
        verdict = 'Trop de lumières de la ville !';
      } else if (state.moonPhase >= 62) {
        verdict = 'La Pleine Lune éclaire trop le ciel';
      } else {
        verdict = 'Ciel moyen : on voit surtout les étoiles brillantes';
      }
      return { raw: raw, score: score, displayScore: displayScore, verdict: verdict };
    }

    function drawMoonPhase(cx, cy, r, phasePct) {
      var p = clamp(phasePct / 100, 0, 1);
      ctx.save();

      // Atmospheric silvery moon glare
      if (p > 0.05) {
        var glareR = r * (3.5 + p * 8.5);
        var gg = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, glareR);
        gg.addColorStop(0, 'rgba(210, 228, 255, ' + (p * 0.42).toFixed(3) + ')');
        gg.addColorStop(0.35, 'rgba(155, 190, 245, ' + (p * 0.18).toFixed(3) + ')');
        gg.addColorStop(1, 'rgba(120, 160, 230, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(cx, cy, glareR, 0, TAU);
        ctx.fill();
      }

      drawRealMoonDisk(ctx, cx, cy, r, p, state.waxing);

      // Concise lunar phase name below Moon
      var phaseName =
        p < 0.08
          ? 'Nouvelle Lune'
          : p < 0.38
            ? 'Croissant'
            : p < 0.62
              ? 'Quartier'
              : p < 0.9
                ? 'Gibbeuse'
                : 'Pleine Lune';
      ctx.font = '600 11px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(205, 224, 255, 0.82)';
      ctx.textAlign = 'center';
      ctx.fillText(phaseName, cx, cy + r + 14);
      ctx.restore();
    }

    function drawSummerHighlights(w, h, clarity, t) {
      // 1. Milky Way band (strongly dependent on sky clarity!)
      var mwVis = smoothstep(0.35, 0.92, clarity);
      if (mwVis > 0.02) {
        ctx.save();
        ctx.translate(w * 0.47, h * 0.41);
        ctx.rotate(-0.62);
        var mwW = Math.hypot(w, h) * 0.55;
        var mwH = Math.min(w, h) * 0.22;
        var g = ctx.createRadialGradient(0, 0, mwH * 0.1, 0, 0, mwW);
        g.addColorStop(0, 'rgba(182, 206, 255, ' + (mwVis * 0.22).toFixed(3) + ')');
        g.addColorStop(0.45, 'rgba(142, 174, 240, ' + (mwVis * 0.13).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(60, 88, 160, 0)');
        ctx.scale(1, mwH / mwW);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, mwW, 0, TAU);
        ctx.fill();

        // Dark cosmic rift down the center of the Milky Way
        ctx.fillStyle = 'rgba(6, 11, 28, ' + (mwVis * 0.34).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(0, 0, mwW * 0.62, mwW * 0.12, 0.05, 0, TAU);
        ctx.fill();
        ctx.restore();

        // Shimmering Milky Way micro-stars
        ctx.fillStyle = 'rgba(220, 234, 255, ' + (mwVis * 0.72).toFixed(3) + ')';
        for (var i = 0; i < mwStars.length; i++) {
          var ms = mwStars[i];
          ctx.beginPath();
          ctx.arc(ms.nx * w, ms.ny * h, ms.r, 0, TAU);
          ctx.fill();
        }
      }

      // 2. Summer Triangle: Véga, Deneb, Altaïr
      var tri = [
        { name: 'Véga', nx: 0.41, ny: 0.27, r: 2.9, col: 'rgb(210,234,255)', dx: -10, dy: -12, align: 'right' },
        { name: 'Deneb', nx: 0.61, ny: 0.29, r: 2.5, col: 'rgb(235,244,255)', dx: 10, dy: -10, align: 'left' },
        { name: 'Altaïr', nx: 0.52, ny: 0.56, r: 2.6, col: 'rgb(245,248,255)', dx: 12, dy: 4, align: 'left' },
      ];
      var triVis = clamp(0.35 + clarity * 0.65, 0.35, 1);

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(138, 198, 255, ' + (triVis * 0.42).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tri[0].nx * w, tri[0].ny * h);
      ctx.lineTo(tri[1].nx * w, tri[1].ny * h);
      ctx.lineTo(tri[2].nx * w, tri[2].ny * h);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      var fs = clamp(Math.round(Math.min(w, h) * 0.028), 11, 13);
      ctx.font = '600 ' + fs + 'px ' + FONT_FAMILY;
      for (var k = 0; k < tri.length; k++) {
        var st = tri[k];
        var sx = st.nx * w;
        var sy = st.ny * h;
        var tw = 0.85 + 0.15 * Math.sin(t * 2.3 + k * 2.1);
        drawStar(ctx, sx, sy, st.r, st.col, triVis * tw, 4);
        ctx.fillStyle = 'rgba(204, 232, 255, ' + (triVis * 0.92).toFixed(3) + ')';
        ctx.textAlign = st.align;
        ctx.textBaseline = 'middle';
        ctx.fillText(st.name, sx + st.dx, sy + st.dy);
      }

      // Subtle label for Milky Way if clearly visible
      if (mwVis > 0.35) {
        ctx.font = 'italic 600 ' + clamp(fs - 1, 11, 12) + 'px ' + FONT_FAMILY;
        ctx.fillStyle = 'rgba(186, 214, 255, ' + (mwVis * 0.82).toFixed(3) + ')';
        ctx.textAlign = 'center';
        ctx.fillText('Voie lactée', w * 0.25, h * 0.56);
      }
      ctx.restore();

      // 3. Perseid shooting stars!
      for (var mi = 0; mi < meteors.length; mi++) {
        var mt = meteors[mi];
        var alpha = Math.sin(mt.p * Math.PI) * clamp(0.45 + clarity * 0.55, 0.3, 1);
        var xHead = lerp(mt.x0, mt.x1, mt.p) * w;
        var yHead = lerp(mt.y0, mt.y1, mt.p) * h;
        var tailP = Math.max(0, mt.p - 0.26);
        var xTail = lerp(mt.x0, mt.x1, tailP) * w;
        var yTail = lerp(mt.y0, mt.y1, tailP) * h;
        ctx.save();
        var mg = ctx.createLinearGradient(xTail, yTail, xHead, yHead);
        mg.addColorStop(0, 'rgba(180, 230, 255, 0)');
        mg.addColorStop(0.7, 'rgba(205, 240, 255, ' + (alpha * 0.7).toFixed(3) + ')');
        mg.addColorStop(1, 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')');
        ctx.strokeStyle = mg;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xTail, yTail);
        ctx.lineTo(xHead, yHead);
        ctx.stroke();
        drawStar(ctx, xHead, yHead, 2.2, 'rgb(225,248,255)', alpha, 0);
        ctx.restore();
      }
    }

    function drawWinterHighlights(w, h, clarity, t) {
      var vis = clamp(0.42 + clarity * 0.58, 0.42, 1);
      // Iconic Orion centered-left + dazzling Sirius lower-right!
      var orion = [
        { nx: 0.31, ny: 0.30, r: 3.1, col: 'rgb(255,156,98)', label: 'Bételgeuse', dx: -12, dy: -8, align: 'right' }, // 0 Betelgeuse
        { nx: 0.44, ny: 0.32, r: 2.3, col: 'rgb(206,232,255)' }, // 1 Bellatrix
        { nx: 0.355, ny: 0.45, r: 2.2, col: 'rgb(218,238,255)' }, // 2 Mintaka/belt
        { nx: 0.38, ny: 0.44, r: 2.3, col: 'rgb(218,238,255)' }, // 3 Alnilam
        { nx: 0.405, ny: 0.43, r: 2.2, col: 'rgb(218,238,255)' }, // 4 Alnitak
        { nx: 0.33, ny: 0.60, r: 2.1, col: 'rgb(206,230,255)' }, // 5 Saiph
        { nx: 0.46, ny: 0.58, r: 3.2, col: 'rgb(176,220,255)', label: 'Rigel', dx: 12, dy: 4, align: 'left' }, // 6 Rigel
      ];
      var links = [
        [0, 1],
        [0, 2],
        [1, 4],
        [2, 3],
        [3, 4],
        [2, 5],
        [4, 6],
        [5, 6],
      ];

      ctx.save();
      ctx.strokeStyle = 'rgba(148, 206, 255, ' + (vis * 0.46).toFixed(3) + ')';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (var i = 0; i < links.length; i++) {
        var a = orion[links[i][0]];
        var b = orion[links[i][1]];
        ctx.moveTo(a.nx * w, a.ny * h);
        ctx.lineTo(b.nx * w, b.ny * h);
      }
      ctx.stroke();

      // Subtle Orion Nebula M42 below the belt when sky is clear!
      if (clarity > 0.35) {
        var nebX = 0.39 * w;
        var nebY = 0.50 * h;
        var ng = ctx.createRadialGradient(nebX, nebY, 1, nebX, nebY, 15);
        ng.addColorStop(0, 'rgba(255, 165, 224, ' + (clarity * 0.65).toFixed(3) + ')');
        ng.addColorStop(1, 'rgba(160, 120, 240, 0)');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(nebX, nebY, 15, 0, TAU);
        ctx.fill();
      }

      var fs = clamp(Math.round(Math.min(w, h) * 0.028), 11, 13);
      ctx.font = '600 ' + fs + 'px ' + FONT_FAMILY;
      for (var j = 0; j < orion.length; j++) {
        var s = orion[j];
        var sx = s.nx * w;
        var sy = s.ny * h;
        var tw = 0.86 + 0.14 * Math.sin(t * 2.4 + j * 1.7);
        drawStar(ctx, sx, sy, s.r, s.col, vis * tw, s.r > 2.8 ? 4 : 0);
        if (s.label) {
          ctx.fillStyle = j === 0 ? 'rgba(255, 202, 164, 0.95)' : 'rgba(196, 232, 255, 0.95)';
          ctx.textAlign = s.align;
          ctx.textBaseline = 'middle';
          ctx.fillText(s.label, sx + s.dx, sy + s.dy);
        }
      }

      // Orion title
      ctx.fillStyle = 'rgba(182, 218, 255, ' + (vis * 0.85).toFixed(3) + ')';
      ctx.textAlign = 'center';
      ctx.fillText('Orion', w * 0.385, h * 0.24);

      // Dazzling Sirius!
      var sirX = w * 0.64;
      var sirY = h * 0.58;
      var sirTw = 0.88 + 0.12 * Math.sin(t * 3.8);
      drawStar(ctx, sirX, sirY, 3.8, 'rgb(198,234,255)', clamp(0.65 + clarity * 0.35, 0.65, 1) * sirTw, 4);
      ctx.fillStyle = 'rgba(222, 244, 255, 0.96)';
      ctx.textAlign = 'left';
      ctx.fillText('Sirius (la plus brillante !)', clamp(sirX + 14, 16, w - 150), sirY);
      ctx.restore();
    }

    function drawHorizon(w, h) {
      var baseY = h * 0.80;
      if (state.location === 'ville') {
        // City skyline with warm lit windows & streetlights
        ctx.fillStyle = '#0e1120';
        ctx.fillRect(0, baseY + h * 0.08, w, h);
        for (var i = 0; i < buildings.length; i++) {
          var b = buildings[i];
          var x = b.x * w;
          var bw = b.w * w;
          var bh = b.h * h;
          var y = h - bh;
          ctx.fillStyle = '#141729';
          ctx.fillRect(x, y, bw, bh);
          ctx.strokeStyle = 'rgba(255, 175, 92, 0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, bw, bh);
          for (var wi = 0; wi < b.wins.length; wi++) {
            var wn = b.wins[wi];
            ctx.fillStyle = wn.warm ? 'rgba(255, 206, 114, 0.72)' : 'rgba(200, 232, 255, 0.45)';
            ctx.fillRect(x + wn.u * bw - 1.5, y + wn.v * bh - 1.5, 3, 3.5);
          }
        }
        // Streetlamp glows along bottom
        for (var s = 0; s < 9; s++) {
          var sx = ((s + 0.5) / 9) * w;
          var sy = h - 10;
          var lg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 26);
          lg.addColorStop(0, 'rgba(255, 185, 78, 0.82)');
          lg.addColorStop(1, 'rgba(255, 150, 50, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(sx, sy, 26, 0, TAU);
          ctx.fill();
        }
      } else if (state.location === 'campagne') {
        // Quiet countryside trees & hills
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (var x2 = 0; x2 <= w; x2 += Math.max(8, w / 48)) {
          var u = x2 / w;
          var y2 = baseY + h * 0.03 + Math.sin(u * Math.PI * 2.1 + 1.1) * h * 0.035;
          ctx.lineTo(x2, y2);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = '#09101f';
        ctx.fill();

        // Scattered tree silhouettes
        var trees = [0.06, 0.11, 0.16, 0.24, 0.72, 0.79, 0.85, 0.92];
        ctx.fillStyle = '#070c18';
        for (var ti = 0; ti < trees.length; ti++) {
          var tu = trees[ti];
          var tx = tu * w;
          var ty = baseY + h * 0.03 + Math.sin(tu * Math.PI * 2.1 + 1.1) * h * 0.035 + 4;
          var r = 10 + (ti % 3) * 5;
          ctx.beginPath();
          ctx.arc(tx, ty - r * 0.9, r, 0, TAU);
          ctx.fill();
          ctx.fillRect(tx - 2, ty - r * 0.4, 4, r);
        }
      } else {
        // Crisp mountain peaks + tiny observatory dome!
        ctx.beginPath();
        ctx.moveTo(0, h);
        var peaks = [
          [0.0, 0.84],
          [0.14, 0.72],
          [0.26, 0.82],
          [0.42, 0.69],
          [0.57, 0.81],
          [0.73, 0.71],
          [0.86, 0.79],
          [1.0, 0.73],
        ];
        for (var pi = 0; pi < peaks.length; pi++) {
          ctx.lineTo(peaks[pi][0] * w, peaks[pi][1] * h);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = '#0a1226';
        ctx.fill();

        // Crisp starlit snow ridges
        ctx.strokeStyle = 'rgba(175, 206, 255, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (var pj = 0; pj < peaks.length; pj++) {
          if (pj === 0) ctx.moveTo(peaks[pj][0] * w, peaks[pj][1] * h);
          else ctx.lineTo(peaks[pj][0] * w, peaks[pj][1] * h);
        }
        ctx.stroke();

        // Tiny observatory dome on peak 5 (0.73, 0.71)
        var ox = 0.73 * w;
        var oy = 0.71 * h;
        ctx.fillStyle = '#152242';
        ctx.beginPath();
        ctx.arc(ox, oy, 9, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(170, 210, 255, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function render(now, dt) {
      stage.syncSize();
      var sz = stage.getSize();
      var w = sz.w;
      var h = sz.h;
      var dpr = sz.dpr;
      if (w < 2 || h < 2) return;

      var t = now * 0.001;

      // Update Perseid meteors in summer
      if (state.season === 'summer') {
        nextMeteorIn -= dt;
        if (nextMeteorIn <= 0) {
          nextMeteorIn = 1.9 + Math.random() * 2.3;
          var x0 = 0.25 + Math.random() * 0.55;
          var y0 = 0.08 + Math.random() * 0.22;
          meteors.push({
            x0: x0,
            y0: y0,
            x1: x0 - (0.16 + Math.random() * 0.14),
            y1: y0 + (0.14 + Math.random() * 0.14),
            p: 0,
            speed: 1.15 + Math.random() * 0.45,
          });
        }
      } else {
        meteors.length = 0;
      }

      for (var mi = meteors.length - 1; mi >= 0; mi--) {
        meteors[mi].p += dt * meteors[mi].speed;
        if (meteors[mi].p >= 1) meteors.splice(mi, 1);
      }

      var quality = computeSkyQuality();
      var clarity = clamp((quality.raw - 1) / 9, 0, 1); // 0 = washed out, 1 = pristine
      var moonWash = Math.pow(state.moonPhase / 100, 1.35);
      var cityWash = state.location === 'ville' ? 1 : state.location === 'campagne' ? 0.16 : 0;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Sky backdrop
      var skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.85);
      var topCol = rgbMix([4, 8, 22], [22, 34, 64], clamp(moonWash * 0.55 + cityWash * 0.35, 0, 1));
      var botCol = rgbMix([9, 17, 42], [44, 52, 82], clamp(moonWash * 0.65 + cityWash * 0.45, 0, 1));
      skyGrad.addColorStop(0, topCol);
      skyGrad.addColorStop(1, botCol);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Orange light-pollution dome rising from horizon
      if (cityWash > 0.01) {
        var domeR = Math.max(w, h) * (state.location === 'ville' ? 0.82 : 0.45);
        var lg = ctx.createRadialGradient(w * 0.5, h * 0.94, 15, w * 0.5, h * 0.94, domeR);
        lg.addColorStop(0, 'rgba(255, 146, 56, ' + (cityWash * 0.58).toFixed(3) + ')');
        lg.addColorStop(0.45, 'rgba(218, 108, 46, ' + (cityWash * 0.30).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(120, 60, 40, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, w, h);
      }

      // 3. Background starfield filtered by sky clarity (limiting magnitude!)
      var magCutoff = lerp(0.16, 1.0, clarity);
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        if (st.mag > magCutoff) continue;
        // Fade stars near horizon in city
        var horFade = state.location === 'ville' ? smoothstep(0.76, 0.32, st.ny) : 1;
        var vis = clamp((magCutoff - st.mag) / 0.35, 0, 1) * horFade;
        var tw = 0.72 + 0.28 * Math.sin(t * st.speed + st.phase);
        drawStar(ctx, st.nx * w, st.ny * h, st.r, st.color, vis * tw, 0);
      }

      // 4. Seasonal highlights (Milky Way + Summer Triangle + Perseids OR Orion + Sirius)
      if (state.season === 'summer') {
        drawSummerHighlights(w, h, clarity, t);
      } else {
        drawWinterHighlights(w, h, clarity, t);
      }

      // 5. Realistic Moon phase in upper-right sky
      var moonR = clamp(Math.min(w, h) * 0.048, 15, 24);
      drawMoonPhase(w * 0.85, Math.max(76, h * 0.25), moonR, state.moonPhase);

      // 6. Adaptive horizon
      drawHorizon(w, h);

      // 7. HUD: Top-left Sky Quality Card + Top-right Season Badge
      var fs = clamp(Math.round(Math.min(w, h) * 0.027), 11, 13);
      var cardW = clamp(w * 0.38, 195, 255);
      var cardH = 66;
      var cx = 12;
      var cy = 12;

      ctx.save();
      drawRoundRect(ctx, cx, cy, cardW, cardH, 12);
      ctx.fillStyle = 'rgba(7, 13, 32, 0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 188, 255, 0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();

      var barCol = quality.raw >= 7.5 ? '#52e3a8' : quality.raw >= 5.0 ? '#ffc759' : '#ff6b6b';

      ctx.font = '700 ' + fs + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#eef4ff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Qualité du ciel : ' + quality.displayScore + ' / 10', cx + 11, cy + 9);

      // Progress bar
      var barX = cx + 11;
      var barY = cy + 28;
      var barW = cardW - 22;
      var barH = 8;
      drawRoundRect(ctx, barX, barY, barW, barH, 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fill();

      drawRoundRect(ctx, barX, barY, Math.max(8, barW * (quality.raw / 10)), barH, 4);
      ctx.fillStyle = barCol;
      ctx.fill();

      // Verdict text
      var vfs = clamp(fs - 1.5, 10, 11.5);
      ctx.font = '500 ' + vfs + 'px ' + FONT_FAMILY;
      ctx.fillStyle = '#cfe0ff';
      ctx.fillText(quality.verdict, cx + 11, cy + 43, cardW - 22);
      ctx.restore();

      // Season badge (top-right on desktop, clean bottom-center over horizon on narrow phones so Véga stays unobstructed)
      var seasonTxt =
        state.season === 'summer'
          ? 'Nuits douces + Perséides !'
          : (w < 460 ? 'Nuit tôt + Orion & Sirius !' : 'Nuit dès 18h30 + étoiles très brillantes !');
      ctx.font = '600 ' + fs + 'px ' + FONT_FAMILY;
      var estSeasonW = ctx.measureText(seasonTxt).width + 32;
      if (cx + cardW + 10 + estSeasonW <= w - 12) {
        drawPill(ctx, w - 12, 12, seasonTxt, {
          fontSize: fs,
          align: 'right',
          dotColor: state.season === 'summer' ? '#ffcf6b' : '#85d6ff',
          boundsW: w,
          boundsH: h,
        });
      } else {
        drawPill(ctx, w * 0.5, h - 10, seasonTxt, {
          fontSize: clamp(fs - 1, 10.5, 12),
          align: 'center',
          valign: 'bottom',
          dotColor: state.season === 'summer' ? '#ffcf6b' : '#85d6ff',
          boundsW: w,
          boundsH: h,
        });
      }

      ctx.restore();
    }

    var rafId = null;
    var lastTime = 0;
    var destroyed = false;

    function loop(now) {
      if (destroyed) return;
      var dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016;
      lastTime = now;
      render(now, dt);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (destroyed || rafId !== null) return;
      lastTime = 0;
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function destroy() {
      destroyed = true;
      stop();
      stage.destroy();
    }

    return { start: start, stop: stop, destroy: destroy };
  };

  // ===========================================================================
  // Q9 — Voit-on les mêmes étoiles partout sur Terre ?
  // ===========================================================================

  window.ELISE_SIMS.q9 = function (stageEl, controlsEl) {
    controlsEl.innerHTML = '';

    var stage = createStage(stageEl);
    var canvas = stage.canvas;
    var ctx = stage.ctx;

    var state = {
      lat: 50, // -80..+80 (default +50 Belgique)
      smoothLat: 50,
      rotating: true,
      sidereal: 0.4,
    };

    var rng = mulberry32(9092026);
    var domeStars = [];
    for (var i = 0; i < 150; i++) {
      domeStars.push({
        dec: -85 + rng() * 170,
        azBias: -1 + rng() * 2,
        phase: rng() * TAU,
        r: 0.55 + Math.pow(rng(), 2.2) * 1.4,
        alpha: 0.35 + rng() * 0.55,
      });
    }

    // Grande Ourse stars in polar offsets around NCP (dist in degrees, angle in rad)
    var dipperPolar = [
      { dist: 38, ang: 0.25, r: 2.0 },
      { dist: 33, ang: 0.44, r: 2.1 },
      { dist: 30, ang: 0.64, r: 2.2 },
      { dist: 29, ang: 0.85, r: 1.8 },
      { dist: 34, ang: 0.96, r: 2.0 },
      { dist: 31, ang: 1.18, r: 2.1 },
      { dist: 25, ang: 1.12, r: 2.4 },
    ];
    var dipperLinks = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ];

    // Croix du Sud stars around SCP (dist in degrees, angle in rad)
    var cruxPolar = [
      { dist: 27, ang: 0.85, r: 2.5, col: 'rgb(192,226,255)' }, // Acrux (bottom of cross)
      { dist: 33, ang: 0.85, r: 2.4, col: 'rgb(255,196,142)' }, // Gacrux (top, warm orange)
      { dist: 30, ang: 0.72, r: 2.3, col: 'rgb(200,230,255)' }, // Mimosa (left)
      { dist: 30, ang: 0.96, r: 1.9, col: 'rgb(218,236,255)' }, // Imai (right)
    ];
    var cruxLinks = [
      [0, 1],
      [2, 3],
    ];

    // Orion local coordinates (centered at belt, upright: -y is UP/shoulders, +y is DOWN/feet)
    var orionLocal = [
      { x: -16, y: -23, r: 2.8, col: 'rgb(255,152,94)', name: 'Bételgeuse' }, // 0 Betelgeuse (left shoulder)
      { x: 15, y: -20, r: 2.2, col: 'rgb(206,232,255)' }, // 1 Bellatrix (right shoulder)
      { x: -7, y: 1, r: 2.0, col: 'rgb(220,238,255)' }, // 2 belt
      { x: 0, y: 0, r: 2.1, col: 'rgb(220,238,255)' }, // 3 belt
      { x: 7, y: -1, r: 2.0, col: 'rgb(220,238,255)' }, // 4 belt
      { x: -12, y: 24, r: 2.0, col: 'rgb(208,230,255)' }, // 5 Saiph (left foot)
      { x: 16, y: 22, r: 2.9, col: 'rgb(174,220,255)', name: 'Rigel' }, // 6 Rigel (right foot)
    ];
    var orionLinks = [
      [0, 1],
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
      [5, 6],
    ];

    function formatLat(v) {
      var r = Math.round(v);
      if (r > 0) return r + '° N';
      if (r < 0) return Math.abs(r) + '° S';
      return '0° (Éq.)';
    }

    function placeLabel(lat) {
      var r = Math.round(lat);
      if (Math.abs(r - 50) <= 2) return 'Belgique (50°N)';
      if (Math.abs(r) <= 2) return 'Équateur (0°)';
      if (Math.abs(r + 35) <= 2) return 'Australie (35°S)';
      if (r >= 66) return 'Cercle Arctique (' + r + '°N)';
      if (r <= -66) return 'Antarctique (' + Math.abs(r) + '°S)';
      return r > 0 ? 'Hémisphère Nord (' + r + '°N)' : 'Hémisphère Sud (' + Math.abs(r) + '°S)';
    }

    // Controls
    var btnBe = makeBtn('Belgique (50°N)', { active: true });
    var btnEq = makeBtn('Équateur (0°)');
    var btnAu = makeBtn('Australie (35°S)');
    var latSlider = makeSlider('Latitude', -80, 80, 1, state.lat, formatLat);
    var btnRot = makeBtn('⏸ Rotation', { active: true });

    controlsEl.appendChild(btnBe);
    controlsEl.appendChild(btnEq);
    controlsEl.appendChild(btnAu);
    controlsEl.appendChild(makeSep());
    controlsEl.appendChild(latSlider.el);
    controlsEl.appendChild(makeSep());
    controlsEl.appendChild(btnRot);

    function syncControls() {
      var r = Math.round(state.lat);
      btnBe.classList.toggle('is-active', r === 50);
      btnEq.classList.toggle('is-active', r === 0);
      btnAu.classList.toggle('is-active', r === -35);
      btnRot.classList.toggle('is-active', state.rotating);
      btnRot.textContent = state.rotating ? '⏸ Rotation' : '▶ Rotation';
    }

    function setLat(val) {
      state.lat = clamp(val, -80, 80);
      latSlider.setValue(state.lat);
      syncControls();
    }

    btnBe.addEventListener('click', function () {
      setLat(50);
    });
    btnEq.addEventListener('click', function () {
      setLat(0);
    });
    btnAu.addEventListener('click', function () {
      setLat(-35);
    });
    latSlider.input.addEventListener('input', function () {
      state.lat = parseFloat(latSlider.input.value);
      latSlider.valEl.textContent = formatLat(state.lat);
      syncControls();
    });
    btnRot.addEventListener('click', function () {
      state.rotating = !state.rotating;
      syncControls();
    });

    function drawLeftGlobe(boxX, boxY, boxW, boxH, lat, t) {
      var cx = boxX + boxW * 0.5;
      var cy = boxY + boxH * 0.56;
      var rSky = Math.min(boxW * 0.36, boxH * 0.34);
      var rEarth = rSky * 0.40;
      var latRad = lat * DEG;

      // Observer position on right meridian of Earth: +90 is TOP (-PI/2), 0 is RIGHT (0), -90 is BOTTOM (+PI/2)
      var obsAngle = -latRad;
      var nx = Math.cos(obsAngle);
      var ny = Math.sin(obsAngle);
      // Tangent vector along horizon
      var tx = -ny;
      var ty = nx;

      // Celestial sphere fill split into Visible vs Blocked by Earth
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rSky, 0, TAU);
      ctx.clip();

      // Visible hemisphere (in direction of normal nx, ny)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(obsAngle);
      ctx.fillStyle = 'rgba(72, 198, 255, 0.10)';
      ctx.fillRect(0, -rSky - 4, rSky + 4, rSky * 2 + 8);
      ctx.fillStyle = 'rgba(204, 68, 92, 0.18)';
      ctx.fillRect(-rSky - 4, -rSky - 4, rSky + 4, rSky * 2 + 8);
      ctx.restore();
      ctx.restore();

      // Outer celestial sphere dashed ring
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(148, 194, 255, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, rSky, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Tangent horizon line through observer's feet (parallel to Earth-center horizon)
      var obsX = cx + nx * rEarth;
      var obsY = cy + ny * rEarth;
      ctx.save();
      ctx.strokeStyle = 'rgba(104, 232, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - tx * rSky * 1.06, cy - ty * rSky * 1.06);
      ctx.lineTo(cx + tx * rSky * 1.06, cy + ty * rSky * 1.06);
      ctx.stroke();
      ctx.restore();

      // Labels for Visible vs Hidden hemispheres (along normal, neatly inside celestial sphere)
      var fsSmall = clamp(Math.round(Math.min(boxW, boxH) * 0.042), 10, 12);
      ctx.save();
      ctx.font = '600 ' + fsSmall + 'px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      var visAngle = obsAngle + (Math.abs(lat) < 20 ? -0.45 : 0);
      var visX = cx + Math.cos(visAngle) * rSky * 0.72;
      var visY = cy + Math.sin(visAngle) * rSky * 0.72;
      ctx.fillStyle = 'rgba(138, 236, 255, 0.92)';
      ctx.fillText('Ciel visible', clamp(visX, boxX + 42, boxX + boxW - 42), clamp(visY, boxY + 42, boxY + boxH - 18));

      var hidX = cx - nx * rSky * 0.72;
      var hidY = cy - ny * rSky * 0.72;
      ctx.fillStyle = 'rgba(246, 152, 168, 0.88)';
      ctx.fillText('Caché', clamp(hidX, boxX + 34, boxX + boxW - 34), clamp(hidY, boxY + 42, boxY + boxH - 18));
      ctx.restore();

      // Earth sphere
      ctx.save();
      var eg = ctx.createRadialGradient(cx - rEarth * 0.3, cy - rEarth * 0.3, rEarth * 0.1, cx, cy, rEarth);
      eg.addColorStop(0, '#3da0f5');
      eg.addColorStop(0.65, '#1954a6');
      eg.addColorStop(1, '#0c2658');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(cx, cy, rEarth, 0, TAU);
      ctx.fill();

      // Hinted continents clipped to Earth
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rEarth, 0, TAU);
      ctx.clip();

      ctx.fillStyle = 'rgba(78, 198, 134, 0.62)';
      // Europe / Africa hint
      ctx.beginPath();
      ctx.ellipse(cx + rEarth * 0.18, cy - rEarth * 0.36, rEarth * 0.3, rEarth * 0.18, -0.2, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + rEarth * 0.25, cy + rEarth * 0.08, rEarth * 0.26, rEarth * 0.36, 0.12, 0, TAU);
      ctx.fill();
      // Americas hint on left
      ctx.beginPath();
      ctx.ellipse(cx - rEarth * 0.46, cy - rEarth * 0.22, rEarth * 0.24, rEarth * 0.28, 0.3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - rEarth * 0.35, cy + rEarth * 0.34, rEarth * 0.2, rEarth * 0.28, -0.2, 0, TAU);
      ctx.fill();
      // Australia hint bottom-right
      ctx.beginPath();
      ctx.ellipse(cx + rEarth * 0.62, cy + rEarth * 0.45, rEarth * 0.18, rEarth * 0.13, 0.2, 0, TAU);
      ctx.fill();

      // Equator dashed line
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - rEarth, cy);
      ctx.lineTo(cx + rEarth, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Subtle atmospheric rim around Earth
      ctx.strokeStyle = 'rgba(130, 212, 255, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rEarth, 0, TAU);
      ctx.stroke();

      // North / South axis ticks
      ctx.font = '700 10px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(210, 232, 255, 0.85)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, cy - rEarth - 8);
      ctx.fillText('S', cx, cy + rEarth + 9);
      ctx.restore();

      // Cute glowing observer standing radially on Earth's surface!
      ctx.save();
      ctx.translate(obsX, obsY);
      ctx.rotate(obsAngle + Math.PI / 2);
      var og = ctx.createRadialGradient(0, -8, 1, 0, -8, 14);
      og.addColorStop(0, 'rgba(255, 224, 110, 0.72)');
      og.addColorStop(1, 'rgba(255, 224, 110, 0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(0, -8, 14, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffe57f';
      ctx.fillStyle = '#ffe57f';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(0, -5);
      ctx.lineTo(3, 0);
      ctx.moveTo(0, -5);
      ctx.lineTo(0, -11);
      ctx.moveTo(-4, -8.5);
      ctx.lineTo(4, -8.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -14, 2.6, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Celestial sphere constellation markers (sync visibility with dot product > 0)
      var markers = [
        { dec: 84, label: 'Polaire / G. Ourse', col: 'rgb(165,222,255)', lxOff: 0, lyOff: -12, align: 'center' },
        { dec: 0, label: 'Orion', col: 'rgb(255,204,132)', lxOff: 8, lyOff: 0, align: 'left' },
        { dec: -78, label: 'Croix du Sud', col: 'rgb(255,176,220)', lxOff: 0, lyOff: 13, align: 'center' },
      ];

      ctx.save();
      ctx.font = '600 ' + fsSmall + 'px ' + FONT_FAMILY;
      for (var mi = 0; mi < markers.length; mi++) {
        var mk = markers[mi];
        var mAng = -mk.dec * DEG;
        var mx = cx + Math.cos(mAng) * rSky;
        var my = cy + Math.sin(mAng) * rSky;
        var dot = Math.cos(mAng) * nx + Math.sin(mAng) * ny;
        var isVis = dot > -0.05;
        var tw = 0.85 + 0.15 * Math.sin(t * 2.5 + mi * 1.9);

        drawStar(ctx, mx, my, isVis ? 3.0 : 1.6, isVis ? mk.col : 'rgb(140,120,135)', isVis ? tw : 0.45, isVis ? 4 : 0);

        ctx.fillStyle = isVis ? '#edf5ff' : 'rgba(176, 152, 166, 0.52)';
        ctx.textAlign = mk.align;
        ctx.textBaseline = 'middle';
        var txPos = mx + mk.lxOff;
        var tyPos = my + mk.lyOff;
        if (mk.align === 'left') {
          var twText = ctx.measureText(mk.label).width;
          if (txPos + twText > boxX + boxW - 6) {
            ctx.textAlign = 'right';
            txPos = mx - 9;
          }
        }
        ctx.fillText(mk.label, clamp(txPos, boxX + 10, boxX + boxW - 10), clamp(tyPos, boxY + 38, boxY + boxH - 10));
      }
      ctx.restore();

      // Header pill
      var fsHud = clamp(Math.round(Math.min(boxW, boxH) * 0.046), 11, 13);
      drawPill(ctx, cx, boxY + 8, placeLabel(lat), {
        fontSize: fsHud,
        align: 'center',
        dotColor: '#ffe57f',
        boundsW: boxX + boxW,
        boundsH: boxY + boxH,
      });
    }

    function drawRightSkyDome(boxX, boxY, boxW, boxH, lat, sidereal, t) {
      var cx = boxX + boxW * 0.5;
      var cy = boxY + boxH * 0.56;
      var rDome = Math.min(boxW * 0.43, boxH * 0.37);

      // Dome coordinates: horizon sits cleanly inside the lower portion of the circle
      var horY = cy + rDome * 0.52;
      var skySpan = rDome * 1.42;

      function altToY(altDeg) {
        return horY - (altDeg / 90) * skySpan;
      }

      // 1. Clipped Circular Sky Portal
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rDome, 0, TAU);
      ctx.clip();

      var sg = ctx.createRadialGradient(cx, cy - rDome * 0.3, rDome * 0.1, cx, cy, rDome * 1.1);
      sg.addColorStop(0, '#091433');
      sg.addColorStop(0.75, '#050b1f');
      sg.addColorStop(1, '#040816');
      ctx.fillStyle = sg;
      ctx.fillRect(cx - rDome, cy - rDome, rDome * 2, rDome * 2);

      // Subtle altitude arcs
      ctx.strokeStyle = 'rgba(128, 174, 240, 0.10)';
      ctx.lineWidth = 1;
      for (var al = 30; al <= 60; al += 30) {
        ctx.beginPath();
        ctx.moveTo(cx - rDome, altToY(al));
        ctx.lineTo(cx + rDome, altToY(al));
        ctx.stroke();
      }

      // Background stars
      for (var i = 0; i < domeStars.length; i++) {
        var ds = domeStars[i];
        var approxAlt = 90 - Math.abs(lat - ds.dec) - Math.abs(ds.azBias) * 28;
        if (approxAlt < -5) continue;
        var sx = cx + ds.azBias * rDome * 0.88 + Math.sin(sidereal * 0.5 + ds.phase) * rDome * 0.08;
        var sy = altToY(approxAlt);
        if (sy > horY + 2) continue;
        var tw = 0.7 + 0.3 * Math.sin(t * 1.8 + ds.phase);
        drawStar(ctx, sx, sy, ds.r, 'rgb(218,234,255)', ds.alpha * tw * smoothstep(horY + 2, horY - 12, sy), 0);
      }

      var degPx = skySpan / 90;
      var fsLbl = clamp(Math.round(rDome * 0.095), 10, 12.5);

      // 2. NORTH SECTOR: Étoile Polaire + Grande Ourse
      var ncpX = cx - rDome * 0.44;
      var ncpAlt = lat;
      var ncpY = altToY(ncpAlt);

      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - rDome, cy - rDome, rDome * 2, horY - (cy - rDome));
      ctx.clip();

      if (ncpAlt > -40) {
        if (ncpAlt > -2) {
          var polVis = smoothstep(-2, 6, ncpAlt);
          drawStar(ctx, ncpX, ncpY, 2.7, 'rgb(255,244,196)', polVis, 4);
          ctx.font = '600 ' + fsLbl + 'px ' + FONT_FAMILY;
          ctx.fillStyle = 'rgba(255, 242, 186, ' + (polVis * 0.92).toFixed(3) + ')';
          ctx.textAlign = 'center';
          ctx.fillText('Polaire', ncpX, ncpY - 11);
        }

        var dPts = [];
        var anyDipperAbove = false;
        for (var di = 0; di < dipperPolar.length; di++) {
          var dp = dipperPolar[di];
          var a = dp.ang - sidereal;
          var px = ncpX + Math.cos(a) * dp.dist * degPx * 0.54;
          var py = ncpY + Math.sin(a) * dp.dist * degPx * 0.54;
          dPts.push({ x: px, y: py, r: dp.r });
          if (py < horY - 4) anyDipperAbove = true;
        }
        if (anyDipperAbove) {
          ctx.strokeStyle = 'rgba(142, 206, 255, 0.48)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (var dl = 0; dl < dipperLinks.length; dl++) {
            var pa = dPts[dipperLinks[dl][0]];
            var pb = dPts[dipperLinks[dl][1]];
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
          }
          ctx.stroke();
          var avgDx = 0;
          var maxDy = -Infinity;
          var minDy = horY;
          for (var dj = 0; dj < dPts.length; dj++) {
            drawStar(ctx, dPts[dj].x, dPts[dj].y, dPts[dj].r, 'rgb(200,232,255)', 0.95, 0);
            avgDx += dPts[dj].x;
            if (dPts[dj].y < minDy) minDy = dPts[dj].y;
            if (dPts[dj].y > maxDy) maxDy = dPts[dj].y;
          }
          if (minDy < horY - 12) {
            ctx.font = '600 ' + fsLbl + 'px ' + FONT_FAMILY;
            ctx.fillStyle = 'rgba(176, 222, 255, 0.92)';
            ctx.textAlign = 'center';
            var dipLabelY = minDy < ncpY + 14 ? Math.min(horY - 10, maxDy + 13) : Math.max(cy - rDome + 18, minDy - 10);
            ctx.fillText('Grande Ourse', clamp(avgDx / dPts.length, cx - rDome + 48, cx - 8), dipLabelY);
          }
        }
      }

      // 3. SOUTH SECTOR: Croix du Sud
      var scpX = cx + rDome * 0.44;
      var scpAlt = -lat;
      var scpY = altToY(scpAlt);
      if (scpAlt > -38) {
        var cPts = [];
        var anyCruxAbove = false;
        for (var ci = 0; ci < cruxPolar.length; ci++) {
          var cp = cruxPolar[ci];
          var ca = cp.ang + sidereal;
          var px2 = scpX + Math.cos(ca) * cp.dist * degPx * 0.62;
          var py2 = scpY + Math.sin(ca) * cp.dist * degPx * 0.62;
          cPts.push({ x: px2, y: py2, r: cp.r, col: cp.col });
          if (py2 < horY - 4) anyCruxAbove = true;
        }
        if (anyCruxAbove) {
          ctx.strokeStyle = 'rgba(255, 178, 224, 0.56)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (var cl = 0; cl < cruxLinks.length; cl++) {
            var ca2 = cPts[cruxLinks[cl][0]];
            var cb2 = cPts[cruxLinks[cl][1]];
            ctx.moveTo(ca2.x, ca2.y);
            ctx.lineTo(cb2.x, cb2.y);
          }
          ctx.stroke();
          var avgCx = 0;
          var minCy = horY;
          for (var cj = 0; cj < cPts.length; cj++) {
            drawStar(ctx, cPts[cj].x, cPts[cj].y, cPts[cj].r, cPts[cj].col, 0.96, cPts[cj].r > 2.3 ? 4 : 0);
            avgCx += cPts[cj].x;
            if (cPts[cj].y < minCy) minCy = cPts[cj].y;
          }
          if (minCy < horY - 12) {
            ctx.font = '600 ' + fsLbl + 'px ' + FONT_FAMILY;
            ctx.fillStyle = 'rgba(255, 198, 232, 0.94)';
            ctx.textAlign = 'center';
            ctx.fillText('Croix du Sud', clamp(avgCx / cPts.length, cx + 14, cx + rDome - 46), Math.max(cy - rDome + 18, minCy - 10));
          }
        }
      }

      // 4. EQUATORIAL SECTOR: ORION
      var orionAlt = clamp(76 - Math.abs(lat) * 0.72, 16, 70);
      var orionX = cx + Math.tanh(lat / 22) * rDome * 0.30 + Math.sin(sidereal * 0.4) * rDome * 0.04;
      var orionY = altToY(orionAlt);
      var orionScale = clamp(rDome / 126, 0.62, 1.15);

      var flipAngle = (0.5 - 0.5 * Math.tanh(lat / 16)) * Math.PI;
      var oPts = [];
      for (var oi = 0; oi < orionLocal.length; oi++) {
        var ol = orionLocal[oi];
        var rx = (ol.x * Math.cos(flipAngle) - ol.y * Math.sin(flipAngle)) * orionScale;
        var ry = (ol.x * Math.sin(flipAngle) + ol.y * Math.cos(flipAngle)) * orionScale;
        oPts.push({ x: orionX + rx, y: orionY + ry, r: ol.r, col: ol.col, name: ol.name });
      }

      ctx.strokeStyle = 'rgba(255, 212, 146, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var olk = 0; olk < orionLinks.length; olk++) {
        var oa = oPts[orionLinks[olk][0]];
        var ob = oPts[orionLinks[olk][1]];
        ctx.moveTo(oa.x, oa.y);
        ctx.lineTo(ob.x, ob.y);
      }
      ctx.stroke();

      for (var oj = 0; oj < oPts.length; oj++) {
        var op = oPts[oj];
        drawStar(ctx, op.x, op.y, op.r, op.col, 0.98, op.r > 2.6 ? 4 : 0);
      }

      ctx.font = '600 ' + clamp(fsLbl - 1, 9, 11) + 'px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 198, 152, 0.92)';
      var betOff = lat < 0 ? 11 : -10;
      ctx.fillText('Bételgeuse', oPts[0].x, oPts[0].y + betOff);

      ctx.fillStyle = 'rgba(182, 226, 255, 0.92)';
      var rigOff = lat < 0 ? -10 : 11;
      ctx.fillText('Rigel', oPts[6].x, oPts[6].y + rigOff);

      ctx.font = '700 ' + fsLbl + 'px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(255, 224, 168, 0.96)';
      ctx.fillText('Orion', orionX, Math.max(cy - rDome + 18, Math.min(oPts[0].y, oPts[6].y) - 20));

      ctx.restore(); // end above-horizon clip

      // 5. Curved dark ground horizon inside bottom of sky portal
      ctx.beginPath();
      ctx.moveTo(cx - rDome - 2, horY + 4);
      ctx.quadraticCurveTo(cx, horY - 10, cx + rDome + 2, horY + 4);
      ctx.lineTo(cx + rDome + 2, cy + rDome + 2);
      ctx.lineTo(cx - rDome - 2, cy + rDome + 2);
      ctx.closePath();
      var hg = ctx.createLinearGradient(0, horY - 8, 0, cy + rDome);
      hg.addColorStop(0, '#111d38');
      hg.addColorStop(1, '#070d1d');
      ctx.fillStyle = hg;
      ctx.fill();

      ctx.strokeStyle = 'rgba(104, 232, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - rDome, horY + 4);
      ctx.quadraticCurveTo(cx, horY - 10, cx + rDome, horY + 4);
      ctx.stroke();

      ctx.font = '700 10px ' + FONT_FAMILY;
      ctx.fillStyle = 'rgba(170, 214, 255, 0.82)';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('NORD', cx - rDome * 0.72, horY + 6);
      ctx.textAlign = 'center';
      ctx.fillText('HORIZON', cx, horY + 2);
      ctx.textAlign = 'right';
      ctx.fillText('SUD', cx + rDome * 0.72, horY + 6);

      ctx.restore(); // end circular sky portal clip

      ctx.save();
      ctx.strokeStyle = 'rgba(136, 198, 255, 0.52)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rDome, 0, TAU);
      ctx.stroke();
      ctx.restore();

      var fsHud = clamp(Math.round(Math.min(boxW, boxH) * 0.046), 11, 13);
      drawPill(ctx, cx, boxY + 8, 'Ce que tu vois dans le ciel', {
        fontSize: fsHud,
        align: 'center',
        dotColor: '#76dcff',
        boundsW: boxX + boxW,
        boundsH: boxY + boxH,
      });

      if (lat <= -12) {
        drawPill(ctx, cx, boxY + boxH - 8, 'Orion a la tête en bas !', {
          fontSize: clamp(fsHud - 0.5, 10.5, 12.5),
          align: 'center',
          valign: 'bottom',
          dotColor: '#ffaa64',
          border: 'rgba(255, 186, 108, 0.75)',
          color: '#ffebd0',
          boundsW: boxX + boxW,
          boundsH: boxY + boxH,
        });
      } else if (Math.abs(lat) < 12) {
        drawPill(ctx, cx, boxY + boxH - 8, 'À l’Équateur, on voit presque tout le ciel !', {
          fontSize: clamp(fsHud - 0.5, 10.5, 12.5),
          align: 'center',
          valign: 'bottom',
          dotColor: '#74e8c4',
          border: 'rgba(116, 232, 196, 0.55)',
          boundsW: boxX + boxW,
          boundsH: boxY + boxH,
        });
      }
    }

    function render(now, dt) {
      stage.syncSize();
      var sz = stage.getSize();
      var w = sz.w;
      var h = sz.h;
      var dpr = sz.dpr;
      if (w < 2 || h < 2) return;

      var t = now * 0.001;
      state.smoothLat = lerp(state.smoothLat, state.lat, Math.min(1, dt * 8));
      if (state.rotating) {
        state.sidereal += dt * 0.28;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#050918');
      bg.addColorStop(1, '#0b142e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      var stacked = w < 480;
      if (stacked) {
        var splitY = Math.round(h * 0.47);
        ctx.strokeStyle = 'rgba(130, 174, 240, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(14, splitY + 0.5);
        ctx.lineTo(w - 14, splitY + 0.5);
        ctx.stroke();

        drawLeftGlobe(0, 0, w, splitY, state.smoothLat, t);
        drawRightSkyDome(0, splitY, w, h - splitY, state.smoothLat, state.sidereal, t);
      } else {
        var splitX = Math.round(w * 0.47);
        ctx.strokeStyle = 'rgba(130, 174, 240, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(splitX + 0.5, 14);
        ctx.lineTo(splitX + 0.5, h - 14);
        ctx.stroke();

        drawLeftGlobe(0, 0, splitX, h, state.smoothLat, t);
        drawRightSkyDome(splitX, 0, w - splitX, h, state.smoothLat, state.sidereal, t);
      }

      ctx.restore();
    }

    var rafId = null;
    var lastTime = 0;
    var destroyed = false;

    function loop(now) {
      if (destroyed) return;
      var dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016;
      lastTime = now;
      render(now, dt);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (destroyed || rafId !== null) return;
      lastTime = 0;
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function destroy() {
      destroyed = true;
      stop();
      stage.destroy();
    }

    return { start: start, stop: stop, destroy: destroy };
  };
})();
