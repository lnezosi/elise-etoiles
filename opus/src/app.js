'use strict';
(function () {
  /* =====================================================================
     Outils
     ===================================================================== */
  var TAU = Math.PI * 2, D2R = Math.PI / 180;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

  function rng(seed) {
    var s = (seed >>> 0) || 0x9e3779b9;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function gauss(r) { var u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }

  function fit(c) {
    var w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }
  function kToRGB(k) {
    var t = k / 100, r, g, b;
    if (t <= 66) {
      r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661;
      b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    } else {
      r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
      g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); b = 255;
    }
    return [clamp(r, 0, 255) | 0, clamp(g, 0, 255) | 0, clamp(b, 0, 255) | 0];
  }
  // couleur plus saturée, pour que l'œil voie bien rouge / jaune / bleu
  function vivid(c) {
    var g = (c[0] + c[1] + c[2]) / 3;
    return [clamp(g + (c[0] - g) * 3, 0, 255) | 0, clamp(g + (c[1] - g) * 3, 0, 255) | 0, clamp(g + (c[2] - g) * 3, 0, 255) | 0];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mixc(a, b, t) { return [lerp(a[0], b[0], t) | 0, lerp(a[1], b[1], t) | 0, lerp(a[2], b[2], t) | 0]; }
  function font(ctx, px, wgt) { ctx.font = (wgt || 600) + ' ' + px + 'px ' + FONT; }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function label(ctx, txt, x, y, px, opt) {
    opt = opt || {};
    font(ctx, px, opt.weight || 700);
    var w = ctx.measureText(txt).width, pad = px * 0.45, h = px * 1.5;
    var x0 = opt.align === 'right' ? x - w - 2 * pad : opt.align === 'center' ? x - w / 2 - pad : x;
    ctx.fillStyle = opt.bg || 'rgba(5,8,22,.72)';
    rr(ctx, x0, y - h / 2, w + 2 * pad, h, h / 2.6); ctx.fill();
    ctx.fillStyle = opt.color || '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(txt, x0 + pad, y + 0.5);
    return w + 2 * pad;
  }
  function arrow(ctx, x1, y1, x2, y2, col, lw) {
    var a = Math.atan2(y2 - y1, x2 - x1), hl = lw * 3.2;
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * hl * 0.6, y2 - Math.sin(a) * hl * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(a - 0.45) * hl, y2 - Math.sin(a - 0.45) * hl);
    ctx.lineTo(x2 - Math.cos(a + 0.45) * hl, y2 - Math.sin(a + 0.45) * hl); ctx.closePath(); ctx.fill();
  }
  function glow(ctx, x, y, r, col, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function setFill(inp) {
    var mn = +inp.min || 0, mx = +inp.max || 100;
    inp.style.setProperty('--p', ((+inp.value - mn) / (mx - mn) * 100) + '%');
  }
  function fsz(w, h) { return clamp(Math.min(w, h) * 0.038, 10.5, 14); }

  /* ---------- nombres en français ---------- */
  var NFC = {};
  function nf(n, d) { d = d || 0; if (!NFC[d]) NFC[d] = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d }); return NFC[d].format(n); }
  function sig(n, p) { return Number(Number(n).toPrecision(p || 2)); }
  function unit(v, sing, plur) { return nf(v, v < 10 ? 1 : 0) + ' ' + (v < 2 ? sing : plur); }
  function bigFr(n) {
    if (n < 1e6) return nf(sig(n, 3));
    if (n < 1e9) return unit(sig(n / 1e6), 'million', 'millions');
    if (n < 1e15) return unit(sig(n / 1e9), 'milliard', 'milliards');
    if (n < 1e18) return unit(sig(n / 1e15), 'million de milliards', 'millions de milliards');
    return unit(sig(n / 1e18), 'milliard de milliards', 'milliards de milliards');
  }
  function kmFr(km) { return km < 1e6 ? nf(sig(km, 3)) + ' km' : bigFr(km) + ' de km'; }
  function yearsFr(y) {
    if (y < 1e6) return nf(sig(y)) + ' ans';
    if (y < 1e9) return unit(sig(y / 1e6), "million d'années", "millions d'années");
    return unit(sig(y / 1e9), "milliard d'années", "milliards d'années");
  }
  function durFr(s) {
    if (s < 60) { var v = sig(s); return nf(v, 1) + (v < 2 ? ' seconde' : ' secondes'); }
    if (s < 3600) {
      var m = Math.floor(s / 60), r = Math.round(s - m * 60); if (r === 60) { m++; r = 0; }
      return m + ' min' + (r ? ' ' + r + ' s' : '');
    }
    if (s < 172800) {
      var hh = Math.floor(s / 3600), mm = Math.round((s - hh * 3600) / 60); if (mm === 60) { hh++; mm = 0; }
      return hh + ' h' + (mm ? ' ' + String(mm).padStart(2, '0') : '');
    }
    var d = s / 86400;
    if (d < 60) return Math.round(d) + ' jours';
    var y = d / 365.25;
    if (y < 1) return Math.round(d / 30.44) + ' mois';
    if (y < 10) {
      var Y = Math.floor(y), M = Math.round((y - Y) * 12); if (M === 12) { Y++; M = 0; }
      return Y + (Y > 1 ? ' ans' : ' an') + (M ? ' et ' + M + ' mois' : '');
    }
    return yearsFr(y);
  }
  function hourFr(h) {
    h = ((h % 24) + 24) % 24;
    var H = Math.floor(h), m = Math.round((h - H) * 60); if (m === 60) { H = (H + 1) % 24; m = 0; }
    return H + ' h ' + String(m).padStart(2, '0');
  }

  /* ---------- la Lune ---------- */
  var SYN = 29.530588853, NEW0 = Date.UTC(2000, 0, 6, 18, 14);
  function moonAge(date) { var d = (date.getTime() - NEW0) / 864e5; return ((d % SYN) + SYN) % SYN; }
  function moonIllum(age) { return (1 - Math.cos(TAU * age / SYN)) / 2; }
  function moonName(a) {
    var n = [[1.85, 'nouvelle lune'], [5.54, 'premier croissant'], [9.23, 'premier quartier'], [12.92, 'lune gibbeuse croissante'],
      [16.61, 'pleine lune'], [20.3, 'lune gibbeuse décroissante'], [23.99, 'dernier quartier'], [27.68, 'dernier croissant'], [99, 'nouvelle lune']];
    for (var i = 0; i < n.length; i++) if (a < n[i][0]) return n[i][1];
    return '';
  }
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var SHOWERS = [
    ['Quadrantides', 0, 3], ['Lyrides', 3, 22], ['Êta Aquarides', 4, 6], ['Perséides', 7, 12],
    ['Orionides', 9, 21], ['Léonides', 10, 17], ['Géminides', 11, 13]
  ];
  function nightTxt(m, d) {
    var next = new Date(2001, m, d + 1);
    if (next.getMonth() === m) return 'nuit du ' + d + ' au ' + next.getDate() + ' ' + MOIS[m];
    return 'nuit du ' + d + ' ' + MOIS[m] + ' au ' + next.getDate() + ' ' + MOIS[next.getMonth()];
  }
  function nextShower(now) {
    var best = null;
    for (var y = now.getFullYear(); y <= now.getFullYear() + 1 && !best; y++) {
      for (var i = 0; i < SHOWERS.length; i++) {
        var s = SHOWERS[i], dt = new Date(y, s[1], s[2], 23, 0);
        if (dt.getTime() > now.getTime() - 20 * 3600e3) { best = { name: s[0], m: s[1], d: s[2], date: dt, idx: i }; break; }
      }
    }
    var days = Math.max(0, Math.round((new Date(best.date.getFullYear(), best.m, best.d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5));
    best.days = days;
    best.illum = moonIllum(moonAge(best.date));
    return best;
  }

  /* =====================================================================
     Moteur de diapositives
     ===================================================================== */
  var slides = $$('.slide');
  var deck = $('#deck');
  var cur = -1, activeId = null;
  var VIZ = [];
  function addViz(id, v) { v.slide = id; VIZ.push(v); }
  var seen = {};

  var dotsBox = $('#dots'), menuList = $('#menuList');
  slides.forEach(function (s, i) {
    var d = document.createElement('button');
    d.className = 'dot'; d.type = 'button';
    d.setAttribute('aria-label', 'Aller à : ' + s.dataset.title);
    d.addEventListener('click', function () { go(i); });
    dotsBox.appendChild(d);
    var li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button';
    var mi = document.createElement('span'); mi.className = 'mi';
    mi.textContent = /^q\d$/.test(s.id) ? s.id.slice(1) : (s.id === 'accueil' ? '⌂' : s.id === 'questions' ? '?' : s.id === 'quiz' ? '★' : '♥');
    var tx = document.createElement('span'); tx.textContent = s.dataset.title.replace(/^\d · /, '');
    b.appendChild(mi); b.appendChild(tx);
    b.addEventListener('click', function () { closeMenu(); go(i); });
    li.appendChild(b); menuList.appendChild(li);
  });
  var dots = $$('.dot', dotsBox), menuBtns = $$('button', menuList);

  function go(i) {
    i = clamp(i, 0, slides.length - 1);
    if (i === cur) return;
    if (cur >= 0) slides[cur].classList.remove('active');
    cur = i;
    var s = slides[i];
    s.classList.add('active');
    s.scrollTop = 0;
    activeId = s.id;
    seen[s.id] = true;
    $('#topTitle').textContent = s.dataset.title;
    $('#counter').textContent = (i + 1) + ' / ' + slides.length;
    $('#prevBtn').disabled = i === 0;
    $('#nextBtn').disabled = i === slides.length - 1;
    dots.forEach(function (d, k) { d.classList.toggle('on', k === i); d.classList.toggle('seen', !!seen[slides[k].id]); });
    menuBtns.forEach(function (b, k) { b.classList.toggle('on', k === i); });
    try { history.replaceState(null, '', '#' + s.id); } catch (e) { /* file:// sur certains navigateurs */ }
    try { s.focus({ preventScroll: true }); } catch (e) { s.focus(); }
    VIZ.forEach(function (v) { if (v.slide === s.id && v.enter) v.enter(); });
  }
  function goId(id) { for (var i = 0; i < slides.length; i++) if (slides[i].id === id) { go(i); return; } }

  $('#prevBtn').addEventListener('click', function () { go(cur - 1); });
  $('#nextBtn').addEventListener('click', function () { go(cur + 1); });
  $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { goId(b.dataset.go); }); });

  document.addEventListener('keydown', function (e) {
    if (!$('#menu').hidden) { if (e.key === 'Escape') closeMenu(); return; }
    var t = e.target;
    if (t && t.matches && t.matches('input, select, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
  });

  // balayage tactile
  var sx = 0, sy = 0, st = 0, track = false;
  deck.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { track = false; return; }
    var tg = e.target;
    if (tg.closest && tg.closest('canvas, input, select, textarea, .tablewrap')) { track = false; return; }
    track = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (!track) return; track = false;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 1.8 * Math.abs(dy) && Date.now() - st < 700) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // menu
  var lastFocus = null;
  function openMenu() { lastFocus = document.activeElement; $('#menu').hidden = false; var b = menuBtns[cur] || menuBtns[0]; b.focus(); }
  function closeMenu() { $('#menu').hidden = true; if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { } }
  $('#menuBtn').addEventListener('click', openMenu);
  $('#menuClose').addEventListener('click', closeMenu);
  $('#menu').addEventListener('click', function (e) { if (e.target === this) closeMenu(); });

  // plein écran (absent sur iPhone : le bouton reste caché)
  var de = document.documentElement;
  if (de.requestFullscreen || de.webkitRequestFullscreen) {
    var fsb = $('#fsBtn'); fsb.hidden = false;
    fsb.addEventListener('click', function () {
      var isFs = document.fullscreenElement || document.webkitFullscreenElement;
      if (isFs) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
      else { var p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de); if (p && p.catch) p.catch(function () { }); }
    });
  }

  // remplissage des curseurs
  $$('input[type=range]').forEach(function (r) { setFill(r); r.addEventListener('input', function () { setFill(r); }); });

  // typographie française : espaces insécables avant ? ! : ; et après «
  (function typo() {
    var w = document.createTreeWalker($('#deck'), NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      var v = t.nodeValue, nv = v.replace(/ ([?!;:»])/g, ' $1').replace(/« /g, '« ');
      if (nv !== v) t.nodeValue = nv;
    });
  })();

  /* =====================================================================
     Fiche de questions (cases à cocher mémorisées)
     ===================================================================== */
  (function () {
    var boxes = $$('#questions .check input'), KEY = 'elise-etoiles-checks';
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { saved = []; }
    boxes.forEach(function (b, i) {
      b.checked = !!saved[i];
      b.addEventListener('change', save);
    });
    function save() { try { localStorage.setItem(KEY, JSON.stringify(boxes.map(function (b) { return b.checked ? 1 : 0; }))); } catch (e) { } }
    var resetBtn = $('#resetChecks');
    if (resetBtn) resetBtn.addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); save(); });
  })();

  /* =====================================================================
     Fond étoilé
     ===================================================================== */
  var bg = $('#bg'), bgStars = [], bgMet = null, bgNext = 2.5;
  (function () {
    var r = rng(7);
    for (var i = 0; i < 240; i++) {
      var u = r();
      bgStars.push({ x: r(), y: r(), s: Math.pow(r(), 3) * 1.5 + 0.35, p: r() * TAU, f: 0.6 + r() * 2.2, c: u < 0.15 ? [255, 214, 170] : u < 0.32 ? [185, 210, 255] : [255, 255, 255] });
    }
  })();
  function drawBg(t, dt) {
    var F = fit(bg); if (!F) return;
    var ctx = F.ctx, w = F.w, h = F.h;
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#050816'); g.addColorStop(0.6, '#0a1033'); g.addColorStop(1, '#16113a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    glow(ctx, w * 0.82, h * 0.18, Math.max(w, h) * 0.45, [120, 60, 180], 0.13);
    glow(ctx, w * 0.12, h * 0.85, Math.max(w, h) * 0.4, [30, 110, 170], 0.12);
    for (var i = 0; i < bgStars.length; i++) {
      var s = bgStars[i];
      var a = REDUCED ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.f + s.p);
      ctx.fillStyle = rgba(s.c, a.toFixed(3));
      ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.s, 0, TAU); ctx.fill();
    }
    if (activeId === 'accueil' && !REDUCED) {
      bgNext -= dt;
      if (bgNext <= 0 && !bgMet) {
        bgMet = { x: w * (0.3 + Math.random() * 0.6), y: h * Math.random() * 0.35, a: Math.PI * (0.72 + Math.random() * 0.12), v: Math.max(w, h) * 0.9, age: 0, life: 0.9 };
        bgNext = 3 + Math.random() * 4;
      }
      if (bgMet) {
        var m = bgMet; m.age += dt;
        var k = m.age / m.life;
        if (k >= 1) bgMet = null;
        else {
          var hx = m.x + Math.cos(m.a) * m.v * m.age, hy = m.y + Math.sin(m.a) * m.v * m.age, L = Math.min(160, m.v * m.age);
          var tx = hx - Math.cos(m.a) * L, ty = hy - Math.sin(m.a) * L, al = Math.sin(Math.PI * k);
          var lg = ctx.createLinearGradient(hx, hy, tx, ty);
          lg.addColorStop(0, 'rgba(255,255,255,' + al + ')'); lg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = lg; ctx.lineWidth = 2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
        }
      }
    }
  }

  /* =====================================================================
     Q1 — Fabrique ton étoile
     ===================================================================== */
  (function () {
    var c = $('#c1'), sl = $('#m1'), out = $('#r1'), mv = $('#m1v'), forces = $('#f1');
    var LMIN = -1, LMAX = Math.log10(50);
    function toV(m) { return Math.round((Math.log10(m) - LMIN) / (LMAX - LMIN) * 1000); }
    function fromV(v) { return Math.pow(10, LMIN + v / 1000 * (LMAX - LMIN)); }
    function phys(M) {
      var L = M < 0.43 ? 0.23 * Math.pow(M, 2.3) : M < 2 ? Math.pow(M, 4) : 1.4 * Math.pow(M, 3.5);
      var R = M < 1 ? Math.pow(M, 0.8) : Math.pow(M, 0.7);
      var T = 5772 * Math.pow(L / (R * R), 0.25);
      return { L: L, R: R, T: T, life: Math.max(3e6, 1e10 * M / L) };
    }
    function typeName(T, M) {
      if (T < 3900) return 'Naine rouge';
      if (T < 5300) return 'Naine orange';
      if (T < 6000) return 'Naine jaune (comme le Soleil)';
      if (T < 7500) return 'Étoile jaune-blanc';
      if (T < 10500) return 'Étoile blanche (comme Sirius)';
      if (M < 10) return 'Étoile bleu-blanc';
      return 'Étoile bleue géante';
    }
    var r = rng(11), bs = [], gran = [];
    for (var i = 0; i < 80; i++) bs.push([r(), r(), r()]);
    for (i = 0; i < 46; i++) gran.push({ a: r() * TAU, d: Math.sqrt(r()) * 0.82, s: 0.07 + r() * 0.1, v: (r() - 0.5) * 0.25, k: r() });
    var M = 1, P = phys(1);
    function update() {
      M = fromV(+sl.value); P = phys(M);
      if (Math.abs(M - 1) < 0.03) M = 1, P = phys(1);
      mv.textContent = nf(M, M < 1 ? 2 : M < 10 ? 1 : 0) + ' × Soleil';
      var tc = Math.round((P.T - 273) / 100) * 100;
      var lum = P.L >= 0.95 ? nf(sig(P.L)) + ' × le Soleil' : nf(sig(1 / P.L)) + ' × moins que le Soleil';
      if (Math.abs(P.L - 1) < 0.05) lum = 'comme le Soleil';
      var life = yearsFr(sig(P.life)) + (P.life > 1.38e10 ? ' (plus que l\'âge de l\'Univers !)' : '');
      out.innerHTML = '';
      [['Type', typeName(P.T, M)], ['Surface', '≈ ' + nf(tc) + ' °C'], ['Largeur', nf(P.R, P.R < 1 ? 2 : 1) + ' × le Soleil'],
        ['Éclat', lum], ['Durée de vie', life]].forEach(function (it, k) {
        var d = document.createElement('div'); if (k === 4) d.className = 'wide';
        var dt = document.createElement('dt'); dt.textContent = it[0];
        var dd = document.createElement('dd'); dd.textContent = it[1];
        d.appendChild(dt); d.appendChild(dd); out.appendChild(d);
      });
      $$('#m1chips .chip').forEach(function (b) { b.classList.toggle('on', Math.abs(Math.log10(+b.dataset.m) - Math.log10(M)) < 0.02); });
    }
    sl.addEventListener('input', update);
    $$('#m1chips .chip').forEach(function (b) {
      b.addEventListener('click', function () { sl.value = toV(+b.dataset.m); setFill(sl); update(); });
    });
    update();

    addViz('q1', {
      tick: function (t) {
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, md = Math.min(w, h), fs = fsz(w, h);
        ctx.fillStyle = '#03040c'; ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < bs.length; i++) {
          ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + 0.5 * bs[i][2]) + ')';
          ctx.fillRect(bs[i][0] * w, bs[i][1] * h, 1.2, 1.2);
        }
        var col = vivid(kToRGB(P.T)), cx = w / 2, cy = h * 0.46;
        var lr = clamp((Math.log10(P.R) + 0.8) / 2, 0, 1);
        var rd = md * (0.07 + 0.19 * lr), rs = md * (0.07 + 0.19 * 0.4);
        glow(ctx, cx, cy, rd * 2.5, col, 0.5);
        var g = ctx.createRadialGradient(cx - rd * 0.25, cy - rd * 0.25, rd * 0.05, cx, cy, rd);
        g.addColorStop(0, rgba(mixc(col, [255, 255, 255], 0.75), 1));
        g.addColorStop(0.65, rgba(col, 1));
        g.addColorStop(1, rgba(mixc(col, [60, 20, 0], 0.35), 1));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rd, 0, TAU); ctx.fill();
        // granulation
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rd, 0, TAU); ctx.clip();
        for (i = 0; i < gran.length; i++) {
          var q = gran[i], a = q.a + t * q.v;
          ctx.fillStyle = q.k < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(80,30,0,0.08)';
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * q.d * rd, cy + Math.sin(a) * q.d * rd, q.s * rd * (1 + 0.15 * Math.sin(t * 1.3 + i)), 0, TAU); ctx.fill();
        }
        ctx.restore();
        // repère : taille du Soleil
        if (Math.abs(Math.log10(P.R)) > 0.04) {
          ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,230,150,.75)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(cx, cy, rs, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
          label(ctx, 'taille du Soleil', cx, cy - rs - fs * 0.9, fs * 0.85, { align: 'center', color: '#ffe8a0' });
        }
        // la Terre à la même échelle
        var re = Math.max(1.3, rs / 109);
        var ex = w - md * 0.1, ey = h - fs * 4.2;
        ctx.fillStyle = '#6fb6ff'; ctx.beginPath(); ctx.arc(ex, ey, re, 0, TAU); ctx.fill();
        label(ctx, 'la Terre ↑', ex, ey + fs * 1.25, fs * 0.8, { align: 'center', color: '#bfe0ff' });
        // forces
        if (forces.checked) {
          var n = 8, pulse = REDUCED ? 0 : Math.sin(t * 2.2) * 0.05, lw = clamp(md * 0.008, 2, 3.5);
          for (i = 0; i < n; i++) {
            var an = i / n * TAU + Math.PI / 8, ca = Math.cos(an), sa = Math.sin(an);
            arrow(ctx, cx + ca * rd * (1.7 + pulse), cy + sa * rd * (1.7 + pulse), cx + ca * rd * 1.12, cy + sa * rd * 1.12, '#8ec5ff', lw);
            ctx.globalAlpha = 0.9;
            arrow(ctx, cx + ca * rd * 0.28, cy + sa * rd * 0.28, cx + ca * rd * (0.8 - pulse), cy + sa * rd * (0.8 - pulse), 'rgba(40,10,0,.55)', lw + 2);
            arrow(ctx, cx + ca * rd * 0.28, cy + sa * rd * 0.28, cx + ca * rd * (0.8 - pulse), cy + sa * rd * (0.8 - pulse), '#fff3c4', lw);
            ctx.globalAlpha = 1;
          }
          var ly = h - fs * 2.6;
          label(ctx, '→ Gravité : tire vers le centre', 8, ly, fs * 0.85, { color: '#8ec5ff' });
          label(ctx, '← Pression : pousse vers l\'extérieur', 8, ly + fs * 1.45, fs * 0.85, { color: '#fff3c4' });
        }
        label(ctx, '≈ ' + nf(Math.round((P.T - 273) / 100) * 100) + ' °C', 8, fs * 1.2, fs, { color: rgba(mixc(col, [255, 255, 255], 0.3), 1) });
      }
    });
  })();

  /* =====================================================================
     Q2 — Distances
     ===================================================================== */
  (function () {
    var LY = 9.4607e12, C = 299792.458, SCALE = 4.811e-8;
    var D = [
      { name: 'La Lune', short: 'Lune', km: 384400, col: [220, 220, 230], info: "Ce n'est pas une étoile : elle renvoie la lumière du Soleil.", scale: 'la Terre serait une miette de 0,6 mm… et la Lune serait à moins de 2 cm d\'elle.' },
      { name: 'Le Soleil', short: 'Soleil', km: 1.496e8, col: [255, 214, 102], info: "L'étoile la plus proche de nous !", scale: 'la Terre serait un grain de sable à 7 m de la balle : la longueur d\'une salle de classe.' },
      { name: 'Neptune', short: 'Neptune', km: 4.5e9, col: [110, 160, 255], info: 'La planète la plus lointaine du Système solaire.', scale: 'Neptune serait à environ 200 m : deux terrains de foot.' },
      { name: 'Proxima du Centaure', short: 'Proxima', ly: 4.24, col: [255, 120, 90], info: "L'étoile la plus proche après le Soleil. Trop faible pour l'œil nu, elle est dans le ciel de l'hémisphère Sud.", scale: 'Proxima serait à presque 2 000 km : à peu près la distance Paris – Athènes !' },
      { name: 'Sirius', short: 'Sirius', ly: 8.6, col: [200, 220, 255], info: "L'étoile la plus brillante de la nuit, sous Orion, les soirs d'hiver.", scale: 'Sirius serait à 3 900 km : comme Lisbonne – Moscou.' },
      { name: "L'étoile Polaire", short: 'Polaire', ly: 430, col: [255, 245, 220], info: "Elle indique le nord. La lumière que tu vois ce soir est partie à l'époque du roi Henri IV.", scale: "l'étoile Polaire serait à 200 000 km : la moitié du chemin jusqu'à la vraie Lune !" },
      { name: 'Bételgeuse', short: 'Bételgeuse', ly: 550, col: [255, 150, 90], info: "La géante rouge de l'épaule d'Orion. Sa lumière est partie à l'époque de Christophe Colomb.", scale: 'Bételgeuse serait à 250 000 km : les deux tiers du chemin jusqu\'à la vraie Lune.' },
      { name: 'Centre de la Voie lactée', short: 'Centre galaxie', ly: 26000, col: [255, 200, 150], info: 'Il cache un trou noir géant. Sa lumière est partie à la préhistoire, au temps des mammouths.', scale: 'le centre de la Voie lactée serait à 12 millions de km : 30 fois la distance Terre – Lune.' },
      { name: "Galaxie d'Andromède", short: 'Andromède', ly: 2.5e6, col: [190, 170, 255], info: "L'objet le plus lointain visible à l'œil nu ! Sa lumière est partie au temps des tout premiers ancêtres des humains.", scale: 'Andromède serait à plus d\'un milliard de km : presque aussi loin que la vraie planète Saturne !' }
    ];
    D.forEach(function (d) {
      if (d.ly) { d.km = d.ly * LY; d.light = d.ly * 365.25 * 86400; } else d.light = d.km / C;
    });
    var c = $('#c2'), chips = $('#d2chips'), out = $('#r2');
    var sel = 3, t0 = 0, now = 0;
    D.forEach(function (d, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = d.short;
      b.addEventListener('click', function () { choose(i); });
      chips.appendChild(b);
    });
    function choose(i) {
      sel = i; t0 = now;
      $$('.chip', chips).forEach(function (b, k) { b.classList.toggle('on', k === i); });
      var d = D[i];
      var rows = [
        ['Distance', kmFr(d.km)],
        ['💡 La lumière met', durFr(d.light)],
        ['🚗 En voiture (130 km/h)', durFr(d.km / 130 * 3600)],
        ['🚀 Sonde Voyager 1 (61 000 km/h)', durFr(d.km / 61200 * 3600)],
        ['🎾 Si le Soleil était une balle de tennis…', d.scale, 1],
        ['ℹ️ ' + d.name, d.info, 1]
      ];
      if (d.ly) rows[0][1] += ' (' + nf(d.ly, 2) + (d.ly < 2 ? ' année-lumière)' : ' années-lumière)');
      out.innerHTML = '';
      rows.forEach(function (r) {
        var dv = document.createElement('div'); if (r[2] || r[0] === 'Distance') dv.className = 'wide';
        var dt = document.createElement('dt'); dt.textContent = r[0];
        var dd = document.createElement('dd'); dd.textContent = r[1]; if (r[2]) dd.className = 'small';
        dv.appendChild(dt); dv.appendChild(dd); out.appendChild(dv);
      });
    }
    choose(3);
    var hits = [];
    c.addEventListener('pointerdown', function (e) {
      var rect = c.getBoundingClientRect(), y = e.clientY - rect.top, best = -1, bd = 1e9;
      hits.forEach(function (hh) { var dd = Math.abs(hh.y - y); if (dd < bd) { bd = dd; best = hh.i; } });
      if (best >= 0 && bd < 24) choose(best);
    });
    addViz('q2', {
      enter: function () { t0 = now; },
      tick: function (t) {
        now = t;
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h);
        ctx.fillStyle = '#03040c'; ctx.fillRect(0, 0, w, h);
        var top = fs * 2.4, bot = h - fs * 2.2, x0 = Math.max(fs * 3.2, w * 0.13);
        var LMIN = 4.6, LMAX = 19.6;
        function Y(km) { return top + (Math.log10(km) - LMIN) / (LMAX - LMIN) * (bot - top); }
        // graduations : x10 à chaque cran
        ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1;
        for (var k = 5; k <= 19; k++) { var yy = Y(Math.pow(10, k)); ctx.beginPath(); ctx.moveTo(x0 - 6, yy); ctx.lineTo(x0 + 6, yy); ctx.stroke(); }
        // ligne « 1 année-lumière »
        var yl = Y(LY);
        ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(122,215,255,.45)';
        ctx.beginPath(); ctx.moveTo(x0 - fs * 2.6, yl); ctx.lineTo(w - 6, yl); ctx.stroke(); ctx.setLineDash([]);
        font(ctx, fs * 0.72, 700); ctx.fillStyle = 'rgba(122,215,255,.85)'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        ctx.fillText('1 année-lumière', w - 6, yl - 2);
        ctx.textAlign = 'left';
        // tracé
        var tg = ctx.createLinearGradient(0, top, 0, bot);
        tg.addColorStop(0, 'rgba(122,215,255,.8)'); tg.addColorStop(1, 'rgba(182,156,255,.5)');
        ctx.strokeStyle = tg; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0, bot); ctx.stroke();
        // Terre
        ctx.fillStyle = '#4ea3ff'; ctx.beginPath(); ctx.arc(x0, top, 7, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5bd18b'; ctx.beginPath(); ctx.arc(x0 - 2, top - 2, 3, 0, TAU); ctx.fill();
        label(ctx, 'Terre (toi !)', x0 + 14, top - 2, fs * 0.9, { color: '#bfe0ff' });
        // étiquettes sans chevauchement
        var gap = fs * 1.75, items = D.map(function (d, i) { return { i: i, y: Y(d.km), ly: 0 }; });
        var prev = top + gap * 0.9;
        items.forEach(function (it) { it.ly = Math.max(it.y, prev + gap); prev = it.ly; });
        var over = items[items.length - 1].ly - bot;
        if (over > 0) {
          items[items.length - 1].ly -= over;
          for (k = items.length - 2; k >= 0; k--) items[k].ly = Math.min(items[k].ly, items[k + 1].ly - gap);
        }
        hits = items;
        items.forEach(function (it) {
          var d = D[it.i], on = it.i === sel;
          ctx.strokeStyle = on ? 'rgba(255,209,102,.9)' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x0, it.y); ctx.lineTo(x0 + fs * 1.1, it.ly); ctx.stroke();
          ctx.fillStyle = rgba(d.col, 1); ctx.beginPath(); ctx.arc(x0, it.y, on ? 6 : 4, 0, TAU); ctx.fill();
          label(ctx, d.name, x0 + fs * 1.3, it.ly, fs * (on ? 0.95 : 0.85), { color: on ? '#1b1230' : '#e6e9ff', bg: on ? '#ffd166' : 'rgba(255,255,255,.08)' });
        });
        // impulsion de lumière
        var d = D[sel], yd = Y(d.km), p = ease((t - t0) / 2.2), yp = lerp(top, yd, p);
        var lg = ctx.createLinearGradient(0, top, 0, yp);
        lg.addColorStop(0, 'rgba(255,240,170,0)'); lg.addColorStop(1, 'rgba(255,240,170,.9)');
        ctx.strokeStyle = lg; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0, yp); ctx.stroke();
        glow(ctx, x0, yp, 16, [255, 240, 170], 0.9);
        if (p >= 1) {
          var ph = ((t - t0 - 2.2) % 1.6) / 1.6;
          ctx.strokeStyle = 'rgba(255,209,102,' + (1 - ph) + ')'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x0, yd, 6 + ph * 22, 0, TAU); ctx.stroke();
        }
        font(ctx, fs * 0.72, 600); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('↕ chaque cran = 10 × plus loin', 6, h - 8);
      }
    });
  })();

  /* =====================================================================
     Q3 — Étoiles filantes
     ===================================================================== */
  (function () {
    var ca = $('#c3a'), cb = $('#c3b');
    var r = rng(33), stars = [];
    for (var i = 0; i < 150; i++) stars.push({ x: r(), y: r() * 0.78, s: Math.pow(r(), 2.5), p: r() * TAU });
    var mets = [], pops = [], count = 0, auto = 1.2, W = 300, H = 200;
    function spawn(x, y, user) {
      var dir = Math.random() < 0.5 ? 1 : -1;
      var a = dir > 0 ? Math.PI * (0.16 + Math.random() * 0.14) : Math.PI * (0.84 - Math.random() * 0.14);
      mets.push({ x: x, y: y, a: a, v: Math.max(W, H) * (0.75 + Math.random() * 0.5), age: 0, life: 0.55 + Math.random() * 0.45, L: Math.max(W, H) * (0.14 + Math.random() * 0.1) });
      count++;
      if (user) pops.push({ x: x, y: y, age: 0 });
    }
    ca.addEventListener('pointerdown', function (e) {
      var rect = ca.getBoundingClientRect();
      spawn(e.clientX - rect.left, e.clientY - rect.top, true);
    });
    function hillY(x, w, h) { return h * 0.84 + Math.sin(x / w * 5.2) * h * 0.035 + Math.sin(x / w * 13 + 1) * h * 0.015; }
    addViz('q3', {
      tick: function (t, dt) {
        var F = fit(ca);
        if (F) {
          var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h); W = w; H = h;
          var g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#02030c'); g.addColorStop(0.7, '#0b1440'); g.addColorStop(1, '#1d2160');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          for (var i = 0; i < stars.length; i++) {
            var s = stars[i], a = (0.3 + 0.7 * s.s) * (REDUCED ? 1 : 0.75 + 0.25 * Math.sin(t * 3 + s.p * 9));
            ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(s.x * w, s.y * h, 0.5 + 1.5 * s.s, 0, TAU); ctx.fill();
          }
          auto -= dt;
          if (auto <= 0) { spawn(w * (0.15 + Math.random() * 0.7), h * Math.random() * 0.35, false); auto = 2.2 + Math.random() * 2.5; }
          ctx.lineCap = 'round';
          for (i = mets.length - 1; i >= 0; i--) {
            var m = mets[i]; m.age += dt;
            var k = m.age / m.life;
            if (k >= 1) { mets.splice(i, 1); continue; }
            var hx = m.x + Math.cos(m.a) * m.v * m.age, hy = m.y + Math.sin(m.a) * m.v * m.age;
            var L = m.L * Math.min(1, m.age / 0.15), tx = hx - Math.cos(m.a) * L, ty = hy - Math.sin(m.a) * L;
            var al = Math.sin(Math.PI * k);
            var lg = ctx.createLinearGradient(hx, hy, tx, ty);
            lg.addColorStop(0, 'rgba(255,255,240,' + al + ')'); lg.addColorStop(0.3, 'rgba(170,220,255,' + al * 0.6 + ')'); lg.addColorStop(1, 'rgba(120,180,255,0)');
            ctx.strokeStyle = lg; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
            glow(ctx, hx, hy, 9, [255, 255, 230], al);
          }
          // paysage
          ctx.fillStyle = '#04050b'; ctx.beginPath(); ctx.moveTo(0, h);
          for (var x = 0; x <= w; x += 6) ctx.lineTo(x, hillY(x, w, h));
          ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
          // maison et sapins
          var bx = w * 0.72, by = hillY(bx, w, h);
          ctx.fillStyle = '#04050b'; ctx.fillRect(bx - 14, by - 18, 28, 20);
          ctx.beginPath(); ctx.moveTo(bx - 18, by - 17); ctx.lineTo(bx, by - 32); ctx.lineTo(bx + 18, by - 17); ctx.fill();
          ctx.fillStyle = '#ffcf70'; ctx.fillRect(bx - 4, by - 12, 7, 7);
          [0.12, 0.17, 0.88].forEach(function (fx) {
            var tx2 = w * fx, ty2 = hillY(tx2, w, h);
            ctx.fillStyle = '#04050b'; ctx.beginPath(); ctx.moveTo(tx2 - 10, ty2 + 2); ctx.lineTo(tx2, ty2 - 34); ctx.lineTo(tx2 + 10, ty2 + 2); ctx.fill();
          });
          for (i = pops.length - 1; i >= 0; i--) {
            var p = pops[i]; p.age += dt;
            if (p.age > 1.2) { pops.splice(i, 1); continue; }
            ctx.globalAlpha = 1 - p.age / 1.2;
            label(ctx, '✨ Fais un vœu !', p.x, p.y - 14 - p.age * 20, fs * 0.85, { align: 'center', color: '#ffe8a0' });
            ctx.globalAlpha = 1;
          }
          label(ctx, '🌠 × ' + count + '  (touche le ciel !)', 8, fs * 1.2, fs * 0.9, { color: '#fff' });
        }
        // ----- vue de côté -----
        var G = fit(cb);
        if (G) {
          var c2 = G.ctx, w2 = G.w, h2 = G.h, f2 = fsz(w2, h2) * 0.95;
          var topY = f2 * 3.6, ground = h2 - f2 * 1.6;
          var yA = function (alt) { return ground - (ground - topY) * Math.sqrt(alt / 450); };
          var sky = c2.createLinearGradient(0, ground, 0, topY);
          sky.addColorStop(0, '#2a5ea8'); sky.addColorStop(0.35, '#13285a'); sky.addColorStop(0.55, '#050a1c'); sky.addColorStop(1, '#010208');
          c2.fillStyle = sky; c2.fillRect(0, 0, w2, h2);
          for (i = 0; i < 40; i++) { c2.fillStyle = 'rgba(255,255,255,.5)'; c2.fillRect(stars[i].x * w2, stars[i].y * (topY + (ground - topY) * 0.3), 1, 1); }
          // bande des étoiles filantes
          var y80 = yA(80), y120 = yA(120);
          c2.fillStyle = 'rgba(255,209,102,.13)'; c2.fillRect(0, y120, w2, y80 - y120);
          c2.strokeStyle = 'rgba(255,209,102,.5)'; c2.setLineDash([3, 4]); c2.lineWidth = 1;
          c2.beginPath(); c2.moveTo(0, y80); c2.lineTo(w2, y80); c2.moveTo(0, y120); c2.lineTo(w2, y120); c2.stroke();
          var marks = [[400, '🛰️ Station spatiale · 400 km', '#bfe0ff'], [35, '🎈 Ballon-sonde · 35 km', '#d8e6ff'], [10, '✈️ Avion · 10 km', '#d8e6ff']];
          marks.forEach(function (mk) {
            var yy = yA(mk[0]);
            c2.strokeStyle = 'rgba(255,255,255,.22)'; c2.beginPath(); c2.moveTo(0, yy); c2.lineTo(w2, yy); c2.stroke();
          });
          c2.setLineDash([]);
          // sol + montagne
          c2.fillStyle = '#0d2016'; c2.fillRect(0, ground, w2, h2 - ground);
          var ym = yA(8.8);
          c2.fillStyle = '#1d3326'; c2.beginPath(); c2.moveTo(w2 * 0.02, ground); c2.lineTo(w2 * 0.16, ym); c2.lineTo(w2 * 0.3, ground); c2.fill();
          c2.fillStyle = '#e8f0ff'; c2.beginPath(); c2.moveTo(w2 * 0.16, ym); c2.lineTo(w2 * 0.135, ym + (ground - ym) * 0.25); c2.lineTo(w2 * 0.185, ym + (ground - ym) * 0.25); c2.fill();
          // météore animé
          var cyc = 3.4, u = REDUCED ? 0.6 : (t % cyc) / cyc, k2 = clamp(u / 0.8, 0, 1);
          var altOf = function (kk) { return lerp(440, 70, kk); };
          var xOf = function (alt) { return lerp(w2 * 0.94, w2 * 0.5, (440 - alt) / 370); };
          var altN = altOf(k2);
          var bright = function (alt) { return smooth(128, 108, alt) * (1 - smooth(86, 76, alt)); };
          for (var j = 14; j >= 0; j--) {
            var aj = altOf(clamp(k2 - j * 0.012, 0, 1)), bj = bright(aj) * (1 - j / 15);
            if (bj > 0.01) glow(c2, xOf(aj), yA(aj), 3 + 10 * bj, [255, 230, 160], bj * 0.8);
          }
          if (altN > 118) {
            c2.fillStyle = '#9aa0b5'; c2.beginPath(); c2.arc(xOf(altN), yA(altN), 2.2, 0, TAU); c2.fill();
            if (altN > 200 && altN < 380) label(c2, 'grain de poussière', xOf(altN) - 6, yA(altN) - f2 * 1.1, f2 * 0.78, { align: 'right', color: '#d8dbe8' });
          } else if (bright(altN) > 0.05) {
            glow(c2, xOf(altN), yA(altN), 16, [255, 255, 230], bright(altN));
          }
          label(c2, '🌠 Étoiles filantes · 80 à 120 km', 6, (y80 + y120) / 2, f2 * 0.82, { color: '#ffd166', bg: 'rgba(5,8,22,.8)' });
          marks.forEach(function (mk) { label(c2, mk[1], 6, yA(mk[0]) + (mk[0] > 300 ? f2 * 0.9 : -f2 * 0.8), f2 * 0.78, { color: mk[2] }); });
          label(c2, '⛰️ Everest · 9 km', w2 * 0.31, ym + f2 * 0.4, f2 * 0.74, { color: '#d8e6ff' });
          label(c2, '⭐ Étoiles : des milliers de', 6, f2 * 1.0, f2 * 0.78, { color: '#fff' });
          label(c2, 'milliards de km plus haut ↑', 6, f2 * 2.3, f2 * 0.78, { color: '#fff' });
        }
      }
    });
  })();

  /* =====================================================================
     Q4 — Naissance d'une étoile
     ===================================================================== */
  (function () {
    var c = $('#c4'), sl = $('#s4'), box = $('#st4'), tl = $('#t4'), pb = $('#p4');
    var STG = [
      [0, '1. Une nébuleuse : un nuage de gaz et de poussière immense et glacé (≈ −260 °C).', 'Départ'],
      [0.14, '2. La gravité rassemble la matière : le nuage s\'effondre sur lui-même.', '≈ 100 000 ans'],
      [0.34, '3. En se contractant, il tourne de plus en plus vite et s\'aplatit en disque.', '≈ 1 million d\'années'],
      [0.52, '4. Au centre, la protoétoile chauffe… et lance deux jets de matière.', '≈ quelques millions d\'années'],
      [0.75, '5. 10 millions de degrés au cœur : la fusion s\'allume. Une étoile est née !', '≈ 10 à 50 millions d\'années'],
      [0.88, '6. Dans le disque qui reste, les poussières se collent et forment des planètes.', '≈ 100 millions d\'années']
    ];
    var r = rng(44), P = [], N = 560;
    var clumps = [];
    for (var i = 0; i < 6; i++) clumps.push([(r() - 0.5) * 1.1, (r() - 0.5) * 0.9, (r() - 0.5) * 0.8]);
    for (i = 0; i < N; i++) {
      var cl = clumps[i % clumps.length], x, y, z;
      if (r() < 0.45) { x = cl[0] + gauss(r) * 0.16; y = cl[1] + gauss(r) * 0.16; z = cl[2] + gauss(r) * 0.16; }
      else { x = gauss(r) * 0.45; y = gauss(r) * 0.4; z = gauss(r) * 0.4; }
      var rr0 = Math.min(1.25, Math.sqrt(x * x + y * y));
      P.push({ r0: rr0, phi: Math.atan2(y, x), z0: z, inner: r() < 0.55, hue: r() < 0.5 ? 330 + r() * 30 : 195 + r() * 40, sz: 0.8 + r() * 1.4, tw: r() * TAU });
    }
    var planets = [[0.09, 0, '#c9a27a', 2.2], [0.14, 2, '#6fb6ff', 2.8], [0.22, 4, '#ff9f5a', 4.2], [0.31, 1, '#e8d39a', 3.6]].map(function (p) { return { rr: p[0], ang: p[1], col: p[2], s: p[3] }; });
    var s = 0, playing = false, started = false, lastStage = -1;
    function setS(v) { s = clamp(v, 0, 1); sl.value = Math.round(s * 1000); setFill(sl); updLabel(); }
    function updLabel() {
      var k = 0; for (var j = 0; j < STG.length; j++) if (s >= STG[j][0]) k = j;
      if (k !== lastStage) { lastStage = k; box.textContent = STG[k][1]; tl.textContent = STG[k][2]; }
    }
    function setPlay(p) { playing = p; pb.textContent = p ? '⏸ Pause' : (s >= 1 ? '↺ Revoir' : '▶ Lecture'); }
    pb.addEventListener('click', function () { if (!playing && s >= 1) setS(0); setPlay(!playing); });
    sl.addEventListener('input', function () { s = +sl.value / 1000; updLabel(); setPlay(false); });
    setS(0); setPlay(false);
    var SIN_E = Math.sin(0.5), COS_E = Math.cos(0.5);
    addViz('q4', {
      enter: function () { if (!started) { started = true; setS(0); setPlay(!REDUCED); } },
      tick: function (t, dt) {
        if (playing) { setS(s + dt / 24); if (s >= 1) setPlay(false); }
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h), S = Math.min(w, h) * 0.56, cx = w / 2, cy = h * 0.47;
        ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, w, h);
        var k = lerp(1, 0.62, ease((s - 0.1) / 0.42));
        var flat = ease((s - 0.26) / 0.34);
        var fall = ease((s - 0.3) / 0.42);
        var clear = smooth(0.86, 1, s);
        var haze = 1 - smooth(0.08, 0.5, s);
        if (haze > 0.01) {
          glow(ctx, cx - S * 0.3 * k, cy - S * 0.1 * k, S * 1.1 * k, [200, 70, 140], 0.28 * haze);
          glow(ctx, cx + S * 0.35 * k, cy + S * 0.15 * k, S * 1.0 * k, [60, 120, 200], 0.24 * haze);
          glow(ctx, cx, cy, S * 0.8 * k, [140, 90, 200], 0.2 * haze);
        }
        ctx.globalCompositeOperation = 'lighter';
        for (var j = 0; j < P.length; j++) {
          var p = P[j];
          var rad = p.r0 * k * (p.inner ? (1 - fall * 0.985) : (0.55 + 0.45 * (1 - flat * 0.4)));
          var z = p.z0 * k * (1 - 0.94 * flat);
          var om = (0.03 + 1.6 * flat) * 0.1 / Math.pow(rad + 0.05, 1.5);
          p.phi += Math.min(om, 5) * dt;
          var X = cx + S * rad * Math.cos(p.phi), Yp = cy + S * (rad * Math.sin(p.phi) * SIN_E - z * COS_E);
          var a = 0.55 * (p.inner ? smooth(0.0, 0.05, rad) : 1) * (1 - 0.85 * clear);
          if (a < 0.02) continue;
          var heat = smooth(0.35, 0.8, s) * clamp(1 - rad / 0.35, 0, 1);
          var hue = lerp(p.hue, 35, heat), li = lerp(62, 70, heat);
          ctx.fillStyle = 'hsla(' + hue.toFixed(0) + ',85%,' + li.toFixed(0) + '%,' + a.toFixed(3) + ')';
          var sz = p.sz * (1 + 0.6 * (1 - k));
          ctx.fillRect(X - sz / 2, Yp - sz / 2, sz, sz);
        }
        // jets
        var jet = smooth(0.48, 0.56, s) * (1 - smooth(0.74, 0.8, s));
        if (jet > 0.01) {
          for (var sgn = -1; sgn <= 1; sgn += 2) {
            var jl = S * 0.75 * jet, flick = REDUCED ? 1 : 0.8 + 0.2 * Math.sin(t * 17);
            var jg = ctx.createLinearGradient(cx, cy, cx, cy + sgn * jl);
            jg.addColorStop(0, 'rgba(160,210,255,' + 0.7 * jet * flick + ')'); jg.addColorStop(1, 'rgba(160,210,255,0)');
            ctx.fillStyle = jg; ctx.beginPath(); ctx.moveTo(cx - 3, cy); ctx.lineTo(cx - S * 0.06 * jet, cy + sgn * jl); ctx.lineTo(cx + S * 0.06 * jet, cy + sgn * jl); ctx.lineTo(cx + 3, cy); ctx.fill();
          }
        }
        // étoile centrale
        var pre = smooth(0.3, 0.62, s), ign = smooth(0.74, 0.8, s);
        if (pre > 0.001) {
          var temp = ign > 0 ? lerp(3400, 6200, ign) : lerp(2000, 3400, pre);
          var col = kToRGB(temp), core = S * (0.01 + 0.03 * pre + 0.02 * ign);
          glow(ctx, cx, cy, core * (5 + 5 * ign), col, 0.35 + 0.4 * ign);
          glow(ctx, cx, cy, core * 1.6, mixc(col, [255, 255, 255], 0.5), 0.95);
        }
        ctx.globalCompositeOperation = 'source-over';
        if (s > 0.76 && s < 0.88) {
          var q = (s - 0.76) / 0.12;
          ctx.strokeStyle = 'rgba(255,230,150,' + (1 - q) * 0.9 + ')'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(cx, cy, S * (0.08 + 0.9 * q), S * (0.08 + 0.9 * q) * 0.75, 0, 0, TAU); ctx.stroke();
          label(ctx, '✨ Fusion ! ✨', cx, cy - S * 0.22, fs * 1.1, { align: 'center', color: '#ffd166' });
        }
        var pa = smooth(0.85, 0.95, s);
        if (pa > 0.01) {
          planets.forEach(function (pl, n) {
            pl.ang += dt * 0.9 / Math.pow(pl.rr / 0.09, 1.5);
            var px = cx + S * pl.rr * 1.4 * Math.cos(pl.ang), py = cy + S * pl.rr * 1.4 * Math.sin(pl.ang) * SIN_E;
            ctx.globalAlpha = pa * 0.25; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(cx, cy, S * pl.rr * 1.4, S * pl.rr * 1.4 * SIN_E, 0, 0, TAU); ctx.stroke();
            ctx.globalAlpha = pa; ctx.fillStyle = pl.col; ctx.beginPath(); ctx.arc(px, py, pl.s, 0, TAU); ctx.fill();
            ctx.globalAlpha = 1;
          });
        }
        // frise
        var by = h - fs * 1.2, bx0 = w * 0.08, bx1 = w * 0.92;
        ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx1, by); ctx.stroke();
        ctx.strokeStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(lerp(bx0, bx1, s), by); ctx.stroke();
        STG.forEach(function (sg, n) {
          var xx = lerp(bx0, bx1, sg[0] + (n === 0 ? 0.02 : 0.03));
          ctx.fillStyle = s >= sg[0] ? '#ffd166' : 'rgba(255,255,255,.35)';
          ctx.beginPath(); ctx.arc(xx, by, 8, 0, TAU); ctx.fill();
          font(ctx, 10, 900); ctx.fillStyle = '#1b1230'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n + 1), xx, by + 0.5);
        });
        ctx.textAlign = 'left';
      }
    });
  })();

  /* =====================================================================
     Q5 — Fusion dans le cœur + voyage de la lumière
     ===================================================================== */
  (function () {
    var c = $('#c5'), Ts = $('#T5'), Tv = $('#T5v'), st = $('#st5');
    var T = +Ts.value, parts = [], phot = [], fl = [], fusions = 0, rate = 0, energy = 0, Wd = 1.33, Hd = 1, md = 300;
    var RAD = [0.024, 0.031, 0.038];
    function spd() { return 0.03 + 0.2 * Math.sqrt(T / 30); }
    function mk(type, x, y, ang, mul) {
      var v = spd() * (type === 2 ? 0.6 : type === 1 ? 0.8 : 1) * (mul || (0.7 + Math.random() * 0.6));
      ang = ang === undefined ? Math.random() * TAU : ang;
      return { type: type, x: x, y: y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, r: RAD[type], k: 0.7 + Math.random() * 0.6, born: performance.now(), fade: 0 };
    }
    function reset() {
      parts = []; phot = []; fl = []; fusions = 0;
      for (var i = 0; i < 30; i++) parts.push(mk(0, 0.06 + Math.random() * (Wd - 0.12), 0.06 + Math.random() * (Hd - 0.18)));
    }
    reset();
    function status() {
      Tv.textContent = T + ' millions °C';
      st.textContent = T < 8 ? '🥶 Trop « froid » : les noyaux se repoussent et rebondissent. Pas de fusion !'
        : T < 12 ? '🔥 La fusion commence, tout doucement…'
          : T < 20 ? '☀️ Fusion ! C\'est la température du cœur du Soleil (≈ 15 millions °C).'
            : '💥 Très chaud, comme dans les étoiles plus lourdes que le Soleil : la fusion s\'emballe !';
    }
    Ts.addEventListener('input', function () {
      T = +Ts.value; status();
      parts.forEach(function (p) { var v = Math.hypot(p.vx, p.vy) || 1, tv = spd() * (p.type === 2 ? 0.6 : p.type === 1 ? 0.8 : 1) * p.k; p.vx *= tv / v; p.vy *= tv / v; });
    });
    status();
    function pf(type) {
      var f = clamp((T - 8) / 22, 0, 1);
      if (T < 8) return 0;
      return type === 0 ? 0.05 + 0.75 * Math.pow(f, 1.4) : Math.min(1, 0.3 + f);
    }
    function burst(x, y, n, big) {
      fl.push({ x: x, y: y, age: 0, big: big });
      for (var i = 0; i < n; i++) { var a = Math.random() * TAU, v = 0.5 + Math.random() * 0.4; phot.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 }); }
    }
    function step(dt) {
      var i, j, p, q;
      for (i = 0; i < parts.length; i++) {
        p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx); } if (p.x > Wd - p.r) { p.x = Wd - p.r; p.vx = -Math.abs(p.vx); }
        if (p.y < p.r + 0.07) { p.y = p.r + 0.07; p.vy = Math.abs(p.vy); } if (p.y > Hd - p.r) { p.y = Hd - p.r; p.vy = -Math.abs(p.vy); }
      }
      var dead = {};
      for (i = 0; i < parts.length; i++) {
        if (dead[i]) continue;
        for (j = i + 1; j < parts.length; j++) {
          if (dead[j] || dead[i]) continue;
          p = parts[i]; q = parts[j];
          var dx = q.x - p.x, dy = q.y - p.y, rs = p.r + q.r, d2 = dx * dx + dy * dy;
          if (d2 >= rs * rs || d2 === 0) continue;
          var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
          if (vn <= 0) continue;
          var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
          if (p.type === q.type && p.type < 2 && Math.random() < pf(p.type)) {
            dead[i] = dead[j] = 1;
            if (p.type === 0) { parts.push(mk(1, mx, my)); burst(mx, my, 4, false); energy += 1; }
            else {
              parts.push(mk(2, mx, my));
              var a = Math.atan2(ny, nx) + Math.PI / 2;
              parts.push(mk(0, mx + Math.cos(a) * 0.05, my + Math.sin(a) * 0.05, a, 1.3));
              parts.push(mk(0, mx - Math.cos(a) * 0.05, my - Math.sin(a) * 0.05, a + Math.PI, 1.3));
              burst(mx, my, 9, true); energy += 3;
            }
            fusions++;
          } else {
            p.vx -= vn * nx; p.vy -= vn * ny; q.vx += vn * nx; q.vy += vn * ny;
            var ov = (rs - d) / 2; p.x -= nx * ov; p.y -= ny * ov; q.x += nx * ov; q.y += ny * ov;
            if (T < 8 && p.type === 0 && q.type === 0 && fl.length < 6 && Math.random() < 0.5) fl.push({ x: mx, y: my, age: 0, rep: true });
          }
        }
      }
      if (Object.keys(dead).length) parts = parts.filter(function (_, k) { return !dead[k]; });
      var nH = 0, he = [];
      parts.forEach(function (pp) { if (pp.type === 0) nH++; if (pp.type === 2 && !pp.fade) he.push(pp); });
      while (nH < 24) {
        var side = Math.random() * 4 | 0, x = side === 0 ? 0.03 : side === 1 ? Wd - 0.03 : Math.random() * Wd, y = side === 2 ? 0.1 : side === 3 ? Hd - 0.03 : 0.1 + Math.random() * (Hd - 0.15);
        parts.push(mk(0, clamp(x, 0.03, Wd - 0.03), clamp(y, 0.1, Hd - 0.03))); nH++;
      }
      if (he.length > 7) he.sort(function (a, b) { return a.born - b.born; })[0].fade = 0.001;
      parts.forEach(function (pp) { if (pp.fade) pp.fade += dt; });
      parts = parts.filter(function (pp) { return !(pp.fade > 1); });
      for (i = phot.length - 1; i >= 0; i--) { var ph = phot[i]; ph.age += dt; ph.x += ph.vx * dt; ph.y += ph.vy * dt; if (ph.age > 0.9) phot.splice(i, 1); }
      for (i = fl.length - 1; i >= 0; i--) { fl[i].age += dt; if (fl[i].age > (fl[i].rep ? 0.35 : 0.6)) fl.splice(i, 1); }
    }
    addViz('q5', {
      tick: function (t, dt) {
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h);
        md = Math.min(w, h); Wd = w / md; Hd = h / md;
        step(Math.min(dt, 0.033));
        rate = lerp(rate, energy / Math.max(dt, 0.001), 0.04); energy = 0;
        var heat = clamp(T / 30, 0, 1), base = kToRGB(lerp(1200, 4200, heat));
        ctx.fillStyle = '#060208'; ctx.fillRect(0, 0, w, h);
        glow(ctx, w / 2, h / 2, Math.max(w, h) * 0.75, base, 0.25 + 0.25 * heat + clamp(rate / 25, 0, 0.35));
        // particules
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i], X = p.x * md, Y = p.y * md, R = p.r * md;
          var col = p.type === 0 ? [255, 107, 107] : p.type === 1 ? [197, 155, 255] : [255, 209, 102];
          var a = p.fade ? 1 - p.fade : 1;
          glow(ctx, X, Y, R * 2.2, col, 0.35 * a);
          ctx.fillStyle = rgba(col, a); ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.fill();
          if (R > 7) {
            font(ctx, Math.round(R * 0.95), 900); ctx.fillStyle = 'rgba(30,10,30,' + a + ')'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(p.type === 0 ? 'H' : 'He', X, Y + 0.5);
          }
        }
        ctx.textAlign = 'left';
        for (i = 0; i < fl.length; i++) {
          var f = fl[i];
          if (f.rep) { ctx.strokeStyle = 'rgba(140,200,255,' + (1 - f.age / 0.35) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x * md, f.y * md, 6 + f.age * 40, 0, TAU); ctx.stroke(); }
          else glow(ctx, f.x * md, f.y * md, (f.big ? 60 : 32) * (0.4 + f.age), [255, 250, 210], 0.9 * (1 - f.age / 0.6));
        }
        for (i = 0; i < phot.length; i++) {
          var ph = phot[i]; glow(ctx, ph.x * md, ph.y * md, 6, [255, 230, 120], 1 - ph.age / 0.9);
        }
        // HUD
        label(ctx, 'Fusions : ' + fusions, 8, fs * 1.2, fs * 0.9, { color: '#ffd166' });
        var bw = Math.min(w * 0.4, 160), bx = w - bw - 10, byy = fs * 0.75;
        font(ctx, fs * 0.75, 700); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText('Énergie', bx - 6, byy + 5);
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(ctx, bx, byy, bw, 10, 5); ctx.fill();
        var ew = clamp(rate / 10, 0, 1) * bw;
        if (ew > 1) { var eg = ctx.createLinearGradient(bx, 0, bx + bw, 0); eg.addColorStop(0, '#ff9f5a'); eg.addColorStop(1, '#fff3a0'); ctx.fillStyle = eg; rr(ctx, bx, byy, Math.max(ew, 10), 10, 5); ctx.fill(); }
      }
    });

    // --- voyage d'un grain de lumière ---
    var c2 = $('#c5b'), path = [], phase = 0, timer = 0, bounces = 0, pos = [0, 0], acc = 0, exitP = null;
    function restart() { path = [[0, 0]]; pos = [0, 0]; phase = 0; timer = 0; bounces = 0; exitP = null; }
    restart();
    addViz('q5', {
      tick: function (t, dt) {
        var F = fit(c2); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h) * 0.95;
        var R = h * 0.4, cx = R + h * 0.1, cy = h * 0.5, ex = w - fs * 2.2, ey = cy;
        if (phase === 0) {
          acc += dt * 70;
          while (acc >= 1 && phase === 0) {
            acc -= 1; var a = Math.random() * TAU;
            pos = [pos[0] + Math.cos(a) * 0.075, pos[1] + Math.sin(a) * 0.075]; path.push(pos.slice()); bounces++;
            if (Math.hypot(pos[0], pos[1]) >= 1) { phase = 1; timer = 0; exitP = pos.slice(); }
            if (path.length > 2500) { phase = 1; timer = 0; exitP = pos.slice(); }
          }
        } else { timer += dt; if (phase === 1 && timer > 1.6) { phase = 2; timer = 0; } else if (phase === 2 && timer > 2.6) restart(); }
        ctx.fillStyle = '#03040c'; ctx.fillRect(0, 0, w, h);
        glow(ctx, cx, cy, R * 1.5, [255, 190, 80], 0.35);
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, '#fff6d0'); g.addColorStop(0.25, '#ffd27a'); g.addColorStop(1, '#f08a2a');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
        ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(120,40,0,.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.25, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        font(ctx, fs * 0.72, 800); ctx.fillStyle = 'rgba(90,30,0,.85)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('cœur', cx, cy + R * 0.33);
        ctx.strokeStyle = 'rgba(40,20,120,.75)'; ctx.lineWidth = 1.2; ctx.beginPath();
        for (var i = 0; i < path.length; i++) { var X = cx + path[i][0] * R, Y = cy + path[i][1] * R; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
        ctx.stroke();
        var hx = cx + pos[0] * R, hy = cy + pos[1] * R;
        if (phase >= 1 && exitP) {
          var k = phase === 1 ? ease(timer / 1.4) : 1;
          var sx2 = cx + exitP[0] * R, sy2 = cy + exitP[1] * R;
          hx = lerp(sx2, ex, k); hy = lerp(sy2, ey, k);
          ctx.strokeStyle = 'rgba(255,240,170,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx2, sy2); ctx.lineTo(hx, hy); ctx.stroke();
        }
        glow(ctx, hx, hy, 10, [255, 255, 255], 1);
        ctx.fillStyle = '#4ea3ff'; ctx.beginPath(); ctx.arc(ex, ey, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5bd18b'; ctx.beginPath(); ctx.arc(ex - 2, ey - 1, 2.5, 0, TAU); ctx.fill();
        label(ctx, 'Terre', ex, ey + fs * 1.3, fs * 0.8, { align: 'center', color: '#bfe0ff' });
        var tx = cx + R + fs * 0.8;
        ctx.textAlign = 'left';
        if (phase === 0) {
          label(ctx, 'Rebonds : ' + nf(bounces), tx, fs * 1.2, fs * 0.85, { color: '#fff' });
          label(ctx, 'Dans le Soleil : des dizaines', tx, fs * 2.7, fs * 0.8, { color: '#ffd166' });
          label(ctx, 'de milliers d\'années !', tx, fs * 4.1, fs * 0.8, { color: '#ffd166' });
        } else {
          label(ctx, 'Sortie ! Puis tout droit…', tx, fs * 1.2, fs * 0.85, { color: '#fff' });
          label(ctx, '8 min 20 s jusqu\'à la Terre', tx, fs * 2.7, fs * 0.8, { color: '#7ad7ff' });
        }
      }
    });
  })();

  /* =====================================================================
     Q6 — Le jour, la nuit
     ===================================================================== */
  (function () {
    var c = $('#c6'), hs = $('#h6'), hv = $('#h6v'), atm = $('#atm6'), hid = $('#hid6'), pb = $('#p6'), st = $('#st6');
    var r = rng(66), stars = [];
    for (var i = 0; i < 190; i++) stars.push({ x: r(), y: r() * 0.74, m: 0.12 + 0.88 * Math.pow(r(), 2.6), p: r() });
    var H = +hs.value / 10, playing = false, lastMsg = '';
    function setH(v) { H = ((v % 24) + 24) % 24; hs.value = Math.round(H * 10); setFill(hs); hv.textContent = hourFr(H); }
    setH(H);
    function setPlay(p) { playing = p; pb.textContent = p ? '⏸ Pause' : '▶ Lecture'; }
    pb.addEventListener('click', function () { setPlay(!playing); });
    hs.addEventListener('input', function () { setH(+hs.value / 10); setPlay(false); });
    var NIGHT = [[3, 6, 20], [14, 22, 58]], TWI = [[30, 42, 100], [242, 140, 92]], DAY = [[50, 125, 215], [170, 214, 255]];
    function skyCol(b, idx) {
      return b < 0.4 ? mixc(NIGHT[idx], TWI[idx], b / 0.4) : mixc(TWI[idx], DAY[idx], (b - 0.4) / 0.6);
    }
    addViz('q6', {
      tick: function (t, dt) {
        if (playing) setH(H + dt * 1.5);
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h), md = Math.min(w, h);
        var air = atm.checked, yH = h * 0.8;
        var ang = Math.PI * (H - 6) / 12, alt = 58 * Math.sin(ang);
        var sx = w * (0.5 - 0.44 * Math.cos(ang)), sy = yH - (alt / 62) * (yH - h * 0.1);
        var b = air ? smooth(-16, 6, alt) : 0;
        var g = ctx.createLinearGradient(0, 0, 0, yH);
        g.addColorStop(0, rgba(skyCol(b, 0), 1)); g.addColorStop(1, rgba(skyCol(b, 1), 1));
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        if (air && alt > -12) glow(ctx, sx, Math.min(sy, yH), md * 0.6, [255, 200, 140], 0.45 * (1 - smooth(10, 40, alt)) * smooth(-12, -2, alt));
        if (air && alt > -4) glow(ctx, sx, sy, md * 0.35, [255, 250, 230], 0.55 * smooth(-4, 20, alt));
        // étoiles
        var hidden = [];
        for (var i = 0; i < stars.length; i++) {
          var s = stars[i], a;
          if (air) {
            a = s.m * (1 - smooth(0.02, 0.1 + 0.4 * s.m, b));
            if (!REDUCED) a *= 0.68 + 0.32 * Math.sin(t * (4 + s.p * 6) + s.p * 40);
          } else a = s.m;
          var X = s.x * w, Y = s.y * yH;
          if (a > 0.01) {
            ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(X, Y, 0.6 + 1.7 * s.m, 0, TAU); ctx.fill();
          }
          if (a < 0.12 && s.m > 0.6 && hidden.length < 22) hidden.push([X, Y]);
        }
        if (hid.checked && air) {
          ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(20,30,70,.75)'; ctx.lineWidth = 1.5;
          hidden.forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, TAU); ctx.stroke(); });
          ctx.setLineDash([]);
          if (hidden.length && b > 0.5) label(ctx, '◌ = une étoile est là, mais invisible', 8, fs * 2.8, fs * 0.8, { color: '#fff', bg: 'rgba(20,30,70,.75)' });
        }
        // Terre vue depuis la Lune
        if (!air) {
          var exx = w * 0.82, eyy = h * 0.16, er = md * 0.05;
          glow(ctx, exx, eyy, er * 2, [90, 160, 255], 0.35);
          ctx.fillStyle = '#2f6fd6'; ctx.beginPath(); ctx.arc(exx, eyy, er, 0, TAU); ctx.fill();
          ctx.fillStyle = '#5bd18b'; ctx.beginPath(); ctx.ellipse(exx - er * 0.25, eyy - er * 0.1, er * 0.35, er * 0.22, 0.6, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(exx + er * 0.2, eyy + er * 0.35, er * 0.45, er * 0.12, -0.2, 0, TAU); ctx.fill();
          label(ctx, 'la Terre', exx, eyy + er + fs, fs * 0.8, { align: 'center', color: '#bfe0ff' });
        }
        // Soleil
        if (alt > -5) {
          var sr = md * 0.04;
          if (!air) glow(ctx, sx, sy, sr * 2.2, [255, 255, 255], 0.5);
          ctx.fillStyle = air ? '#fff6d8' : '#ffffff'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
        }
        // sol
        var lit = smooth(-6, 12, alt);
        var gcol = air ? mixc([6, 10, 14], [52, 104, 58], lit) : mixc([24, 24, 28], [128, 128, 134], lit);
        ctx.fillStyle = rgba(gcol, 1); ctx.beginPath(); ctx.moveTo(0, h);
        for (var x = 0; x <= w; x += 8) ctx.lineTo(x, yH + Math.sin(x / w * 6) * h * 0.02 + Math.sin(x / w * 17) * h * 0.008);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        if (!air) {
          ctx.fillStyle = rgba(mixc(gcol, [0, 0, 0], 0.3), 1);
          [[0.2, 0.9, 0.07], [0.55, 0.88, 0.04], [0.8, 0.93, 0.06]].forEach(function (cr) { ctx.beginPath(); ctx.ellipse(w * cr[0], h * cr[1], w * cr[2], w * cr[2] * 0.25, 0, 0, TAU); ctx.fill(); });
        } else {
          [0.15, 0.2, 0.86].forEach(function (fx) {
            var tx = w * fx, ty = yH + Math.sin(fx * 6) * h * 0.02;
            ctx.fillStyle = rgba(mixc(gcol, [0, 0, 0], 0.4), 1); ctx.beginPath(); ctx.moveTo(tx - 10, ty + 3); ctx.lineTo(tx, ty - 32); ctx.lineTo(tx + 10, ty + 3); ctx.fill();
          });
        }
        label(ctx, '🕘 ' + hourFr(H), 8, fs * 1.2, fs, { color: '#fff' });
        if (!air) label(ctx, 'Sur la Lune : pas d\'air', w - 8, fs * 1.2, fs * 0.85, { align: 'right', color: '#ffd166' });
        var msg = !air ? '🌑 Sans air, le ciel reste noir même en plein jour… et les étoiles ne scintillent plus !'
          : b > 0.85 ? '☀️ Plein jour : les étoiles sont toujours là, mais le ciel bleu les éblouit.'
            : b > 0.12 ? '🌅 Crépuscule : les étoiles les plus brillantes apparaissent une à une.'
              : '🌙 Nuit : le ciel est noir, les étoiles se montrent… et scintillent !';
        if (msg !== lastMsg) { lastMsg = msg; st.textContent = msg; }
      }
    });
  })();

  /* =====================================================================
     Q7 — Découvrir de nouvelles étoiles
     ===================================================================== */
  (function () {
    var c = $('#c7'), sl = $('#i7'), iv = $('#i7v'), out = $('#r7'), gst = $('#g7');
    var LV = [
      { n: '👀 Œil nu, en ville', lim: 3, txt: 'En ville, à l\'œil nu : seulement quelques dizaines à quelques centaines d\'étoiles.' },
      { n: '👀 Œil nu, à la campagne', lim: 6, txt: 'Loin des villes : environ 3 000 étoiles visibles à la fois. Et la Voie lactée !' },
      { n: '🔭 Jumelles', lim: 9, txt: 'Avec des jumelles : plus de 100 000 étoiles dans tout le ciel.' },
      { n: '🔭 Télescope d\'amateur', lim: 12.5, txt: 'Avec un télescope d\'amateur : des millions d\'étoiles.' },
      { n: '🛰️ Satellite Gaia', lim: 16, txt: 'Le satellite Gaia a cartographié environ 1,8 milliard d\'étoiles… à peine 1 % de la Voie lactée !' },
      { n: '🛰️ Télescope James Webb', lim: 21, txt: 'James Webb voit des étoiles une à une dans d\'autres galaxies… et des galaxies très lointaines.' }
    ];
    var r = rng(77), F0 = [], gal = [], a = 0.12, mmin = -1, mmax = 21, span = Math.pow(10, a * (mmax - mmin)) - 1;
    for (var i = 0; i < 2600; i++) {
      var x = r(), y;
      y = r() < 0.55 ? clamp(0.5 + (x - 0.5) * 0.55 + gauss(r) * 0.1, 0, 1) : r();
      var m = mmin + Math.log10(1 + r() * span) / a;
      F0.push({ x: x, y: y, m: m, c: kToRGB(2800 + Math.pow(r(), 1.5) * 12000) });
    }
    for (i = 0; i < 16; i++) gal.push({ x: r(), y: r(), s: 2 + r() * 5, e: 0.3 + r() * 0.5, a: r() * Math.PI, c: r() < 0.5 ? [255, 210, 170] : [190, 200, 255] });
    var lev = 0, limCur = 3, mode = 'inst';
    function setLev(v) {
      lev = clamp(v, 0, 5); sl.value = lev; setFill(sl);
      iv.textContent = LV[lev].n; out.textContent = LV[lev].txt;
    }
    setLev(0);
    sl.addEventListener('input', function () { setLev(+sl.value); });
    // jeu
    var G = { base: [], ex: null, found: false, score: 0, miss: null, next: 0 };
    function newRound() {
      var rr2 = Math.random;
      G.base = []; for (var k = 0; k < 75; k++) G.base.push({ x: 0.05 + rr2() * 0.9, y: 0.1 + rr2() * 0.85, s: Math.pow(rr2(), 2.2) });
      var ok = false, ex;
      while (!ok) {
        ex = { x: 0.1 + rr2() * 0.8, y: 0.18 + rr2() * 0.72, s: 0.35 + rr2() * 0.3 };
        ok = G.base.every(function (b) { return Math.hypot(b.x - ex.x, b.y - ex.y) > 0.07; });
      }
      G.ex = ex; G.found = false; G.miss = null;
      if (gst) gst.textContent = G.score ? '⭐ Découvertes : ' + G.score + ' — et une nouvelle photo !' : '👀 Une étoile clignote… trouve-la et touche-la !';
    }
    newRound();
    function setMode(m) {
      mode = m;
      var t7a = $('#tab7a'), t7b = $('#tab7b'), i7b = $('#inst7'), g7b = $('#game7');
      if (t7a) { t7a.classList.toggle('on', m === 'inst'); t7a.setAttribute('aria-selected', m === 'inst'); }
      if (t7b) { t7b.classList.toggle('on', m === 'game'); t7b.setAttribute('aria-selected', m === 'game'); }
      if (i7b) i7b.hidden = m !== 'inst';
      if (g7b) g7b.hidden = m !== 'game';
    }
    if ($('#tab7a')) $('#tab7a').addEventListener('click', function () { setMode('inst'); });
    if ($('#tab7b')) $('#tab7b').addEventListener('click', function () { setMode('game'); });
    var nowT = 0;
    c.addEventListener('pointerdown', function (e) {
      var rect = c.getBoundingClientRect(), px = e.clientX - rect.left, py = e.clientY - rect.top;
      if (mode === 'inst') { setLev((lev + 1) % 6); return; }
      if (G.found) return;
      var exx = G.ex.x * rect.width, eyy = G.ex.y * rect.height;
      if (Math.hypot(px - exx, py - eyy) < Math.max(24, Math.min(rect.width, rect.height) * 0.07)) {
        G.found = true; G.score++; G.next = nowT + 2.4;
        gst.textContent = '🎉 Bravo ! Tu as découvert une « nouvelle » étoile (peut-être une supernova). Découvertes : ' + G.score;
      } else {
        G.miss = { x: px, y: py, t: nowT };
        gst.textContent = '🤔 Pas là… regarde bien ce qui apparaît et disparaît !';
      }
    });
    addViz('q7', {
      tick: function (t, dt) {
        nowT = t;
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h);
        ctx.fillStyle = '#020309'; ctx.fillRect(0, 0, w, h);
        if (mode === 'inst') {
          var target = LV[lev].lim;
          limCur = lerp(limCur, target, 1 - Math.pow(0.02, dt));
          var cityGlow = lev === 0 ? 0.25 : 0;
          if (cityGlow) { var cg = ctx.createLinearGradient(0, h, 0, 0); cg.addColorStop(0, 'rgba(255,150,70,.35)'); cg.addColorStop(1, 'rgba(255,150,70,0)'); ctx.fillStyle = cg; ctx.fillRect(0, 0, w, h); }
          var haze = smooth(4.5, 8, limCur) * (1 - smooth(12, 18, limCur) * 0.6);
          if (haze > 0.01) {
            ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(Math.atan2(0.55 * h, w));
            var hg = ctx.createLinearGradient(0, -h * 0.25, 0, h * 0.25);
            hg.addColorStop(0, 'rgba(180,170,255,0)'); hg.addColorStop(0.5, 'rgba(200,190,255,' + 0.18 * haze + ')'); hg.addColorStop(1, 'rgba(180,170,255,0)');
            ctx.fillStyle = hg; ctx.fillRect(-w, -h * 0.25, w * 2, h * 0.5); ctx.restore();
          }
          var gA = smooth(18, 21, limCur);
          if (gA > 0.01) gal.forEach(function (g) {
            ctx.save(); ctx.translate(g.x * w, g.y * h); ctx.rotate(g.a); ctx.scale(1, g.e);
            glow(ctx, 0, 0, g.s * 2.2, g.c, 0.8 * gA); ctx.restore();
          });
          var shown = 0;
          for (var i = 0; i < F0.length; i++) {
            var s = F0[i]; if (s.m > limCur) continue;
            shown++;
            var b = clamp((limCur - s.m) / 6, 0, 1), rad = 0.45 + 2.4 * Math.pow(b, 1.6), al = 0.3 + 0.7 * b;
            ctx.fillStyle = rgba(s.c, al.toFixed(3));
            if (rad < 1.1) ctx.fillRect(s.x * w, s.y * h, rad * 1.6, rad * 1.6);
            else { ctx.beginPath(); ctx.arc(s.x * w, s.y * h, rad, 0, TAU); ctx.fill(); if (b > 0.75) glow(ctx, s.x * w, s.y * h, rad * 4, s.c, 0.25); }
          }
          label(ctx, LV[lev].n, 8, fs * 1.2, fs * 0.95, { color: '#fff' });
          label(ctx, nf(shown) + ' points sur cette image', 8, fs * 2.8, fs * 0.8, { color: '#ffd166' });
          label(ctx, 'touche l\'image pour changer d\'instrument', w - 8, h - fs * 1.1, fs * 0.72, { align: 'right', color: 'rgba(255,255,255,.75)' });
        } else {
          var blinkB = Math.floor(t * 1.7) % 2 === 1;
          G.base.forEach(function (s2) {
            var rad2 = 0.6 + 2.2 * s2.s;
            ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + 0.55 * s2.s) + ')';
            ctx.beginPath(); ctx.arc(s2.x * w, s2.y * h, rad2, 0, TAU); ctx.fill();
          });
          if (blinkB || G.found) {
            var ex = G.ex, er = 0.6 + 2.2 * ex.s;
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex.x * w, ex.y * h, er, 0, TAU); ctx.fill();
            if (G.found) glow(ctx, ex.x * w, ex.y * h, 14, [255, 240, 180], 0.8);
          }
          if (G.found) {
            ctx.strokeStyle = '#7be0a6'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(G.ex.x * w, G.ex.y * h, 18 + 3 * Math.sin(t * 6), 0, TAU); ctx.stroke();
            if (t > G.next) newRound();
          }
          if (G.miss && t - G.miss.t < 0.6) {
            ctx.strokeStyle = 'rgba(255,107,107,' + (1 - (t - G.miss.t) / 0.6) + ')'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(G.miss.x, G.miss.y, 12 + (t - G.miss.t) * 30, 0, TAU); ctx.stroke();
          }
          label(ctx, blinkB ? '📷 Photo B · 11 décembre' : '📷 Photo A · 10 décembre', 8, fs * 1.2, fs * 0.9, { color: blinkB ? '#ffd166' : '#7ad7ff' });
          label(ctx, '⭐ ' + G.score, w - 8, fs * 1.2, fs * 0.9, { align: 'right', color: '#fff' });
        }
      }
    });
  })();

  /* =====================================================================
     Q8 — Simulateur de ciel
     ===================================================================== */
  (function () {
    var c = $('#c8'), moonS = $('#moon8'), lightS = $('#light8'), cloudS = $('#cloud8'), out = $('#r8');
    var LNAMES = ['Désert ou haute montagne', 'Campagne', 'Village', 'Banlieue', 'Grande ville'];
    var LMAG = [0, 0.6, 1.5, 2.5, 3.5];
    var r = rng(88), stars = [], mw = [], A = 0.48, m0 = -1.5, m1 = 6.6, span = Math.pow(10, A * (m1 - m0)) - 1;
    for (var i = 0; i < 1000; i++) stars.push({ x: r(), y: r() * 0.8, m: m0 + Math.log10(1 + r() * span) / A, p: r() });
    for (i = 0; i < 700; i++) { var u = r(); mw.push({ x: u, y: clamp(0.72 - u * 0.62 + gauss(r) * 0.07, 0, 0.8), a: r() }); }
    var clouds = []; for (i = 0; i < 7; i++) clouds.push({ x: r(), y: 0.08 + r() * 0.55, s: 0.18 + r() * 0.2, v: 0.006 + r() * 0.01 });
    var adapt = 0.15, adaptTarget = 0.15, simMin = 3, lastOut = '';
    var moon = 0, light = 3, cloud = 0;
    function readUI() {
      moon = +moonS.value; light = +lightS.value; cloud = +cloudS.value;
      $('#moon8v').textContent = moon < 3 ? 'nouvelle lune (pas de Lune)' : moon > 97 ? 'pleine lune' : moon + ' % éclairée';
      $('#light8v').textContent = LNAMES[light];
      $('#cloud8v').textContent = cloud < 3 ? 'ciel dégagé' : cloud + ' %';
    }
    [moonS, lightS, cloudS].forEach(function (s) { s.addEventListener('input', readUI); });
    readUI();
    $('#eye8').addEventListener('click', function () { adaptTarget = 1; });
    $('#phone8').addEventListener('click', function () { adapt = 0; adaptTarget = 0; simMin = 0; });
    function limMag() {
      return clamp(6.6 - LMAG[light] - 1.5 * Math.pow(moon / 100, 1.3) * (1 - light / 6) - 2.2 * (1 - adapt), 0.5, 6.6);
    }
    function count(lim) { return 0.33 * 9100 * Math.pow(10, 0.48 * (lim - 6.5)); }
    // ce soir / prochaine pluie
    (function () {
      var now = new Date(), age = moonAge(now), il = moonIllum(age), ns = nextShower(now);
      var box = $('#tonight8');
      var p1 = document.createElement('p');
      p1.innerHTML = '<b>🌙 Ce soir (' + now.getDate() + ' ' + MOIS[now.getMonth()] + ')</b> : ' + moonName(age) + ', éclairée à ' + Math.round(il * 100) + ' %.';
      var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'chip'; bt.textContent = 'Mettre la Lune de ce soir';
      bt.addEventListener('click', function () { moonS.value = Math.round(il * 100); setFill(moonS); readUI(); });
      var p2 = document.createElement('p');
      var when = ns.days === 0 ? 'c\'est ce soir !' : ns.days === 1 ? 'c\'est demain !' : 'dans ' + ns.days + ' jours';
      p2.innerHTML = '<b>🌠 Prochaine pluie d\'étoiles filantes</b> : les ' + ns.name + ', ' + nightTxt(ns.m, ns.d) + ' ' + ns.date.getFullYear() + ' (' + when + '). Lune éclairée à ' + Math.round(ns.illum * 100) + ' %' + (ns.illum < 0.35 ? ' → belles conditions 👍' : ns.illum > 0.7 ? ' → la Lune gênera un peu' : '') + '.';
      box.appendChild(p1); box.appendChild(p2); box.appendChild(bt);
      var ul = $('#showers8');
      SHOWERS.forEach(function (s, k) {
        var li = document.createElement('li'); if (k === ns.idx) li.className = 'next';
        var a1 = document.createElement('span'); a1.textContent = (k === ns.idx ? '👉 ' : '') + s[0];
        var a2 = document.createElement('span'); a2.textContent = nightTxt(s[1], s[2]);
        li.appendChild(a1); li.appendChild(a2); ul.appendChild(li);
      });
      if (!(ns.name === 'Géminides' && ns.date.getFullYear() === 2026)) {
        $('#fact8').innerHTML = 'Prochain rendez-vous&nbsp;: les <b>' + ns.name + '</b>, ' + nightTxt(ns.m, ns.d) + ' ' + ns.date.getFullYear() + '. Lune éclairée à ' + Math.round(ns.illum * 100) + '&nbsp;% ce soir-là. Les étoiles filantes sont plus nombreuses après minuit&nbsp;: c\'est le moment où notre côté de la Terre «&nbsp;fonce&nbsp;» dans les poussières&nbsp;!';
      }
      var ch = $('#challenge');
      ch.innerHTML = '<p><b>🎯 Ton défi d\'astronome</b></p><p>' + (ns.days <= 1 ? 'Ce soir ou demain' : 'Dans ' + ns.days + ' jours') + ', la ' + nightTxt(ns.m, ns.d) + ', ce sont les <b>' + ns.name + '</b>. Habille-toi chaudement, éloigne-toi des lumières, laisse tes yeux s\'habituer 20 minutes… et compte les étoiles filantes&nbsp;! 🌠</p><p>Petit bonus&nbsp;: une appli gratuite comme <b>Stellarium</b> t\'aide à reconnaître les constellations.</p>';
    })();
    addViz('q8', {
      tick: function (t, dt) {
        if (adaptTarget > adapt) {
          adapt = Math.min(adaptTarget, adapt + dt / 7);
          simMin = Math.round(adapt * 20);
        }
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h), md = Math.min(w, h), yH = h * 0.82;
        var lim = limMag(), mk = moon / 100, lk = light / 4;
        var top = mixc([2, 3, 10], [24, 40, 82], Math.min(1, mk * 0.75 + lk * 0.25));
        var bot = mixc(mixc([10, 16, 40], [40, 62, 110], mk * 0.8), [120, 72, 40], lk * 0.85);
        var g = ctx.createLinearGradient(0, 0, 0, yH);
        g.addColorStop(0, rgba(top, 1)); g.addColorStop(1, rgba(bot, 1));
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        // Voie lactée
        var mwA = smooth(5.5, 6.5, lim);
        if (mwA > 0.01) {
          for (var i = 0; i < mw.length; i++) { var q = mw[i]; ctx.fillStyle = 'rgba(220,215,255,' + (0.18 * mwA * (0.4 + q.a)).toFixed(3) + ')'; ctx.fillRect(q.x * w, q.y * h, 1.3, 1.3); }
          ctx.save(); ctx.translate(w / 2, 0.41 * h); ctx.rotate(-Math.atan2(0.62 * h, w));
          var hg = ctx.createLinearGradient(0, -h * 0.12, 0, h * 0.12);
          hg.addColorStop(0, 'rgba(200,190,255,0)'); hg.addColorStop(0.5, 'rgba(200,190,255,' + 0.14 * mwA + ')'); hg.addColorStop(1, 'rgba(200,190,255,0)');
          ctx.fillStyle = hg; ctx.fillRect(-w, -h * 0.12, w * 2, h * 0.24); ctx.restore();
        }
        var shown = 0;
        for (i = 0; i < stars.length; i++) {
          var s = stars[i]; if (s.m > lim) continue;
          var b = clamp((lim - s.m) / 3.5, 0, 1); shown++;
          var tw = REDUCED ? 1 : 0.8 + 0.2 * Math.sin(t * 4 + s.p * 50);
          ctx.fillStyle = 'rgba(255,255,255,' + ((0.25 + 0.75 * b) * tw).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(s.x * w, s.y * h, 0.5 + 1.9 * b, 0, TAU); ctx.fill();
        }
        // Lune
        if (mk > 0.02) {
          var mx = w * 0.8, my = h * 0.2, mr = md * 0.055;
          glow(ctx, mx, my, mr * (3 + 5 * mk), [200, 215, 255], 0.25 + 0.35 * mk);
          ctx.fillStyle = 'rgba(40,46,70,.9)'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
          ctx.fillStyle = '#f4f1e4'; ctx.beginPath();
          ctx.arc(mx, my, mr, -Math.PI / 2, Math.PI / 2, false);
          ctx.ellipse(mx, my, mr * Math.abs(1 - 2 * mk), mr, 0, Math.PI / 2, -Math.PI / 2, mk < 0.5);
          ctx.fill();
        }
        // nuages
        if (cloud > 2) {
          var ck = cloud / 100, ccol = mixc(mixc([60, 64, 80], [150, 160, 190], mk * 0.6), [190, 120, 70], lk * 0.7);
          clouds.forEach(function (cl, n) {
            if (n / clouds.length > ck + 0.05) return;
            var cx2 = ((cl.x + t * cl.v) % 1.4 - 0.2) * w, cy2 = cl.y * h, cs = cl.s * w * (0.6 + ck * 0.8);
            for (var k = 0; k < 4; k++) glow(ctx, cx2 + (k - 1.5) * cs * 0.45, cy2 + Math.sin(k * 2) * cs * 0.12, cs * 0.55, ccol, 0.75 * Math.min(1, ck * 1.6));
          });
        }
        // paysage
        ctx.fillStyle = '#05060c';
        ctx.beginPath(); ctx.moveTo(0, h);
        for (var x = 0; x <= w; x += 8) ctx.lineTo(x, yH + Math.sin(x / w * 5) * h * 0.02);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        if (light >= 2) {
          var nb = light * 4, rb = rng(5);
          for (var k2 = 0; k2 < nb; k2++) {
            var bw = w * (0.04 + rb() * 0.05), bh = h * (0.04 + rb() * 0.05 * light), bx = rb() * (w - bw);
            ctx.fillStyle = '#07080f'; ctx.fillRect(bx, yH - bh, bw, bh + h * 0.05);
            ctx.fillStyle = 'rgba(255,200,110,.85)';
            for (var wy = yH - bh + 4; wy < yH - 3; wy += 7) for (var wx = bx + 3; wx < bx + bw - 3; wx += 6) if (rb() < 0.35) ctx.fillRect(wx, wy, 2.5, 3);
          }
          for (k2 = 0; k2 < light * 2; k2++) { var lx = (k2 + 0.5) / (light * 2) * w; glow(ctx, lx, yH - h * 0.03, h * 0.06, [255, 190, 100], 0.6); }
        } else {
          [0.1, 0.16, 0.6, 0.9].forEach(function (fx) {
            var tx = w * fx, ty = yH + Math.sin(fx * 5) * h * 0.02;
            ctx.beginPath(); ctx.moveTo(tx - 9, ty + 3); ctx.lineTo(tx, ty - 30); ctx.lineTo(tx + 9, ty + 3); ctx.fill();
          });
        }
        var n = Math.round(sig(Math.max(1, count(lim) * (1 - cloud / 100)), 2));
        label(ctx, '👁️ Yeux habitués : ' + simMin + ' min / 20', 8, fs * 1.2, fs * 0.85, { color: adapt > 0.95 ? '#7be0a6' : '#fff' });
        var o = n + '|' + (mwA > 0.5 && cloud < 60) + '|' + Math.round(adapt * 10);
        if (o !== lastOut) {
          lastOut = o;
          out.innerHTML = '<div><dt>Étoiles visibles</dt><dd>≈ ' + nf(n) + '</dd></div><div><dt>Voie lactée</dt><dd>' + (mwA > 0.5 && cloud < 60 ? 'visible ✨' : 'invisible') + '</dd></div>';
        }
      }
    });
  })();

  /* =====================================================================
     Q9 — Le ciel selon l'endroit
     ===================================================================== */
  (function () {
    var c = $('#c9'), latS = $('#lat9'), hrS = $('#hr9'), monS = $('#mon9'), pb = $('#p9'), faceB = $('#face9'), trB = $('#tr9'), out = $('#r9');
    var CAT = [
      ['Polaire', 37.95, 89.26, 2.0], ['Dubhe', 165.93, 61.75, 1.8], ['Merak', 165.46, 56.38, 2.4], ['Phecda', 178.46, 53.69, 2.4], ['Megrez', 183.86, 57.03, 3.3], ['Alioth', 193.51, 55.96, 1.8], ['Mizar', 200.98, 54.93, 2.2], ['Alkaid', 206.89, 49.31, 1.9],
      ['Caph', 2.29, 59.15, 2.3], ['Schedar', 10.13, 56.54, 2.2], ['gCas', 14.18, 60.72, 2.4], ['Ruchbah', 21.45, 60.24, 2.7], ['Segin', 28.6, 63.67, 3.4],
      ['Bételgeuse', 88.79, 7.41, 0.5], ['Rigel', 78.63, -8.2, 0.1], ['Bellatrix', 81.28, 6.35, 1.6], ['Mintaka', 83.0, -0.3, 2.2], ['Alnilam', 84.05, -1.2, 1.7], ['Alnitak', 85.19, -1.94, 1.8], ['Saïph', 86.94, -9.67, 2.1],
      ['Acrux', 186.65, -63.1, 0.8], ['Mimosa', 191.93, -59.69, 1.3], ['Gacrux', 187.79, -57.11, 1.6], ['dCru', 183.79, -58.75, 2.8], ['Rigil Kent', 219.9, -60.83, -0.3], ['Hadar', 210.96, -60.37, 0.6],
      ['Antarès', 247.35, -26.43, 1.0], ['Acrab', 241.36, -19.81, 2.6], ['Dschubba', 240.08, -22.62, 2.3], ['piSco', 239.71, -26.11, 2.9], ['sSco', 245.3, -25.59, 2.9], ['tSco', 248.97, -28.22, 2.8], ['eSco', 252.54, -34.29, 2.3], ['muSco', 252.97, -38.05, 3.0], ['zSco', 253.65, -42.36, 3.6], ['etaSco', 258.04, -43.24, 3.3], ['Sargas', 264.33, -43.0, 1.9], ['iSco', 266.9, -40.13, 3.0], ['kSco', 265.62, -39.03, 2.4], ['Shaula', 263.4, -37.1, 1.6],
      ['Sirius', 101.29, -16.72, -1.46], ['Canopus', 95.99, -52.7, -0.7], ['Véga', 279.23, 38.78, 0.0], ['Deneb', 310.36, 45.28, 1.3], ['Altaïr', 297.7, 8.87, 0.8], ['Aldébaran', 68.98, 16.51, 0.9], ['Capella', 79.17, 46.0, 0.1], ['Procyon', 114.83, 5.22, 0.4],
      ['Arcturus', 213.92, 19.18, -0.1], ['Spica', 201.3, -11.16, 1.0], ['Régulus', 152.09, 11.97, 1.4], ['Pollux', 116.33, 28.03, 1.1], ['Castor', 113.65, 31.89, 1.6], ['Achernar', 24.43, -57.24, 0.5], ['Fomalhaut', 344.41, -29.62, 1.2]
    ];
    var IDX = {}; CAT.forEach(function (s, i) { IDX[s[0]] = i; });
    var COL = { 'Bételgeuse': [255, 165, 110], 'Antarès': [255, 140, 100], 'Aldébaran': [255, 190, 130], 'Arcturus': [255, 200, 140], 'Pollux': [255, 215, 160], 'Capella': [255, 240, 190], 'Rigel': [185, 210, 255], 'Sirius': [205, 225, 255], 'Véga': [210, 225, 255], 'Spica': [190, 210, 255], 'Acrux': [190, 210, 255], 'Gacrux': [255, 180, 130], 'Dubhe': [255, 215, 160], 'Schedar': [255, 210, 160] };
    var NAMES = { 'Polaire': 'Étoile Polaire', 'Sirius': 'Sirius', 'Bételgeuse': 'Bételgeuse', 'Rigel': 'Rigel', 'Véga': 'Véga', 'Canopus': 'Canopus', 'Antarès': 'Antarès', 'Arcturus': 'Arcturus', 'Aldébaran': 'Aldébaran', 'Deneb': 'Deneb', 'Altaïr': 'Altaïr' };
    var CONST = {
      'Orion': [['Bételgeuse', 'Bellatrix'], ['Bételgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'], ['Mintaka', 'Alnilam'], ['Alnilam', 'Alnitak'], ['Alnitak', 'Saïph'], ['Mintaka', 'Rigel']],
      'Grande Ourse': [['Alkaid', 'Mizar'], ['Mizar', 'Alioth'], ['Alioth', 'Megrez'], ['Megrez', 'Dubhe'], ['Dubhe', 'Merak'], ['Merak', 'Phecda'], ['Phecda', 'Megrez']],
      'Cassiopée': [['Caph', 'Schedar'], ['Schedar', 'gCas'], ['gCas', 'Ruchbah'], ['Ruchbah', 'Segin']],
      'Croix du Sud': [['Acrux', 'Gacrux'], ['Mimosa', 'dCru']],
      'Scorpion': [['Acrab', 'Dschubba'], ['Dschubba', 'piSco'], ['Dschubba', 'sSco'], ['sSco', 'Antarès'], ['Antarès', 'tSco'], ['tSco', 'eSco'], ['eSco', 'muSco'], ['muSco', 'zSco'], ['zSco', 'etaSco'], ['etaSco', 'Sargas'], ['Sargas', 'iSco'], ['iSco', 'kSco'], ['kSco', 'Shaula']]
    };
    var r = rng(99), faint = [];
    for (var i = 0; i < 520; i++) faint.push([r() * 360, Math.asin(2 * r() - 1) / D2R, 3.6 + r() * 2]);
    var BLOBS = [['Grand Nuage de Magellan', 80.9, -69.75, 1.0], ['Petit Nuage de Magellan', 13.2, -72.8, 0.7], ['Pléiades', 56.87, 24.11, 0.35]];
    var PLACES = [['Pôle Nord', 90], ['Paris', 49], ['Montréal', 46], ['Dakar', 15], ['Équateur', 0], ['La Réunion', -21], ['Sydney', -34], ['Pôle Sud', -90]];
    var DOY = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
    var lat = 49, hour = 21, mon = new Date().getMonth(), faceN = false, playing = false, trailsDirty = true, lastRead = 0;
    var pbox = $('#place9');
    PLACES.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = p[0]; b.dataset.lat = p[1];
      b.addEventListener('click', function () { setLat(p[1]); setFace(p[1] < 0); });
      pbox.appendChild(b);
    });
    function latTxt(l) { return l === 0 ? '0° (équateur)' : Math.abs(l) + '° ' + (l > 0 ? 'Nord' : 'Sud'); }
    function setLat(l) {
      lat = clamp(l, -90, 90); latS.value = lat; setFill(latS); $('#lat9v').textContent = latTxt(lat);
      $$('.chip', pbox).forEach(function (b) { b.classList.toggle('on', +b.dataset.lat === lat); });
      trailsDirty = true; readout();
    }
    function setHour(hh) { hour = hh; hrS.value = Math.round(hh * 4); setFill(hrS); $('#hr9v').textContent = hourFr(hh); }
    function setFace(n) { faceN = n; faceB.textContent = n ? '🧭 Je regarde vers le Nord' : '🧭 Je regarde vers le Sud'; trailsDirty = true; }
    function setPlay(p) { playing = p; pb.textContent = p ? '⏸ Pause' : '▶ Faire tourner'; trailsDirty = true; }
    latS.addEventListener('input', function () { setLat(+latS.value); });
    hrS.addEventListener('input', function () { setHour(+hrS.value / 4); setPlay(false); readout(); });
    monS.value = mon;
    monS.addEventListener('change', function () { mon = +monS.value; trailsDirty = true; readout(); });
    faceB.addEventListener('click', function () { setFace(!faceN); });
    pb.addEventListener('click', function () { setPlay(!playing); });
    trB.addEventListener('change', function () { trailsDirty = true; if (trB.checked && !playing) setPlay(true); });
    function lst() { var sunRA = ((DOY[mon] - 79) / 365.25 * 24 + 24) % 24; return (((sunRA + 12 + (hour - 24)) % 24 + 24) % 24) * 15; }
    function altaz(ra, dec, L) {
      var H = (L - ra) * D2R, d = dec * D2R, p = lat * D2R;
      var sa = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H);
      var alt = Math.asin(clamp(sa, -1, 1));
      var az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.cos(p) * Math.sin(d) - Math.sin(p) * Math.cos(d) * Math.cos(H));
      return [alt / D2R, az];
    }
    function visTxt(dec, nm) {
      if (lat >= 0 && dec < -(90 - lat)) return 'jamais visible d\'ici';
      if (lat < 0 && dec > 90 + lat) return 'jamais visible d\'ici';
      var circ = (lat > 0 && dec > 90 - lat) || (lat < 0 && dec < -90 - lat);
      var s = CAT[IDX[nm]], aa = altaz(s[1], s[2], lst())[0];
      return (aa > 0 ? 'visible en ce moment' : 'sous l\'horizon pour l\'instant') + (circ ? ' (ne se couche jamais)' : '');
    }
    function readout() {
      var L = lst(), pol;
      var pa = altaz(37.95, 89.26, L)[0];
      if (lat < -1) pol = 'invisible : sous l\'horizon';
      else if (lat <= 1) pol = 'pile sur l\'horizon';
      else pol = 'à ' + Math.round(pa) + '° au-dessus de l\'horizon' + (lat > 89 ? ' (juste au-dessus de ta tête !)' : '');
      var ori = altaz(84.05, -1.2, L)[0] > 0 ? (lat < -10 ? 'visible… la tête en bas ! 🙃' : 'visible en ce moment') : (lat > 81 || lat < -81 ? 'presque sur l\'horizon' : 'sous l\'horizon pour l\'instant');
      var frac = Math.round((1 + Math.sin((90 - Math.abs(lat)) * D2R)) / 2 * 100);
      var rows = [['⭐ Étoile Polaire', pol], ['✝️ Croix du Sud', visTxt(-63.1, 'Acrux')], ['🏹 Orion', ori], ['🌐 Part du ciel visible au cours de l\'année', '≈ ' + frac + ' %']];
      out.innerHTML = '';
      rows.forEach(function (rw) {
        var d = document.createElement('div'); var dt = document.createElement('dt'); dt.textContent = rw[0]; var dd = document.createElement('dd'); dd.textContent = rw[1];
        d.appendChild(dt); d.appendChild(dd); out.appendChild(d);
      });
    }
    setLat(49); setHour(21); setFace(false); setPlay(false);
    var trail = document.createElement('canvas'), tctx = trail.getContext('2d');
    addViz('q9', {
      tick: function (t, dt) {
        if (playing) {
          var nh = hour + dt * 1.1;
          if (nh >= 30) { nh = 18; trailsDirty = true; }
          setHour(nh);
          if (t - lastRead > 0.5) { lastRead = t; readout(); }
        }
        var F = fit(c); if (!F) return;
        var ctx = F.ctx, w = F.w, h = F.h, fs = fsz(w, h), md = Math.min(w, h);
        var R = md * 0.44, cx = w / 2, cy = h / 2 + fs * 0.2, sc = clamp(md / 480, 0.75, 1.3);
        var L = lst();
        function P(alt, az) {
          var rr2 = (90 - alt) / 90 * R, sx = Math.sin(az) * rr2, sy = Math.cos(az) * rr2;
          return faceN ? [cx + sx, cy + sy] : [cx - sx, cy - sy];
        }
        ctx.fillStyle = '#03040c'; ctx.fillRect(0, 0, w, h);
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, '#0a1238'); g.addColorStop(1, '#16255a');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
        // traînées
        var useTr = trB.checked && playing;
        if (useTr) {
          if (trail.width !== c.width || trail.height !== c.height || trailsDirty) { trail.width = c.width; trail.height = c.height; tctx.clearRect(0, 0, trail.width, trail.height); trailsDirty = false; }
          tctx.setTransform(F.dpr, 0, 0, F.dpr, 0, 0);
          tctx.globalCompositeOperation = 'destination-out'; tctx.fillStyle = 'rgba(0,0,0,0.012)'; tctx.fillRect(0, 0, w, h);
          tctx.globalCompositeOperation = 'source-over';
        }
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
        if (useTr) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(trail, 0, 0); ctx.setTransform(F.dpr, 0, 0, F.dpr, 0, 0); }
        // anneaux de hauteur
        ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
        [30, 60].forEach(function (a) { ctx.beginPath(); ctx.arc(cx, cy, (90 - a) / 90 * R, 0, TAU); ctx.stroke(); });
        for (var i = 0; i < faint.length; i++) {
          var f = faint[i], aa = altaz(f[0], f[1], L);
          if (aa[0] <= 0) continue;
          var pp = P(aa[0], aa[1]);
          ctx.fillStyle = 'rgba(255,255,255,' + (0.62 - (f[2] - 3.6) * 0.22).toFixed(2) + ')';
          ctx.fillRect(pp[0], pp[1], 1.1, 1.1);
        }
        BLOBS.forEach(function (b) {
          var aa2 = altaz(b[1], b[2], L); if (aa2[0] <= 0) return;
          var pp2 = P(aa2[0], aa2[1]); glow(ctx, pp2[0], pp2[1], R * 0.07 * b[3], [210, 215, 255], 0.45);
        });
        var pos = {};
        CAT.forEach(function (s) { var aa3 = altaz(s[1], s[2], L); pos[s[0]] = aa3[0] > 0 ? P(aa3[0], aa3[1]) : null; });
        Object.keys(CONST).forEach(function (k) {
          ctx.strokeStyle = 'rgba(122,215,255,.45)'; ctx.lineWidth = 1.3;
          CONST[k].forEach(function (ln) { var a = pos[ln[0]], b = pos[ln[1]]; if (a && b) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } });
        });
        CAT.forEach(function (s) {
          var p = pos[s[0]]; if (!p) return;
          var rad = clamp(3.3 - 0.62 * s[3], 0.9, 4.6) * sc, col = COL[s[0]] || [235, 240, 255];
          if (s[3] < 1.2) glow(ctx, p[0], p[1], rad * 3.2, col, 0.3);
          ctx.fillStyle = rgba(col, 1); ctx.beginPath(); ctx.arc(p[0], p[1], rad, 0, TAU); ctx.fill();
          if (useTr) { tctx.fillStyle = rgba(col, 0.9); tctx.beginPath(); tctx.arc(p[0], p[1], Math.max(0.8, rad * 0.55), 0, TAU); tctx.fill(); }
        });
        if (useTr) faint.forEach(function (f2) { if (f2[2] > 4.2) return; var aa4 = altaz(f2[0], f2[1], L); if (aa4[0] <= 0) return; var p4 = P(aa4[0], aa4[1]); tctx.fillStyle = 'rgba(255,255,255,.6)'; tctx.fillRect(p4[0], p4[1], 1, 1); });
        // pôles célestes
        [[90, 'pôle Nord du ciel'], [-90, 'pôle Sud du ciel']].forEach(function (pl) {
          var ap = altaz(0, pl[0], L); if (ap[0] <= 2) return; var q = P(ap[0], ap[1]);
          ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(q[0] - 6, q[1]); ctx.lineTo(q[0] + 6, q[1]); ctx.moveTo(q[0], q[1] - 6); ctx.lineTo(q[0], q[1] + 6); ctx.stroke();
        });
        // noms (sans chevauchement, à l'intérieur du cercle)
        var cfs = fs * 0.78, boxes = [];
        function fits(x0, y0, bw, bh) {
          var corners = [[x0, y0], [x0 + bw, y0], [x0, y0 + bh], [x0 + bw, y0 + bh]];
          for (var q = 0; q < 4; q++) if (Math.hypot(corners[q][0] - cx, corners[q][1] - cy) > R - 3) return false;
          for (var b = 0; b < boxes.length; b++) { var o = boxes[b]; if (x0 < o[0] + o[2] && x0 + bw > o[0] && y0 < o[1] + o[3] && y0 + bh > o[1]) return false; }
          return true;
        }
        function place(txt, cands, px, wgt, col) {
          font(ctx, px, wgt); var bw = ctx.measureText(txt).width, bh = px * 1.15;
          for (var q = 0; q < cands.length; q++) {
            var x0 = cands[q][2] === 'r' ? cands[q][0] - bw : cands[q][2] === 'c' ? cands[q][0] - bw / 2 : cands[q][0], y0 = cands[q][1] - bh / 2;
            if (fits(x0, y0, bw, bh)) { boxes.push([x0, y0, bw, bh]); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x0, y0 + bh / 2); return; }
          }
        }
        Object.keys(CONST).forEach(function (k) {
          var sx2 = 0, sy2 = 0, n = 0, seenN = {};
          CONST[k].forEach(function (ln) { ln.forEach(function (nm) { if (!seenN[nm] && pos[nm]) { seenN[nm] = 1; sx2 += pos[nm][0]; sy2 += pos[nm][1]; n++; } }); });
          if (n >= 2) { sx2 /= n; sy2 /= n; place(k, [[sx2, sy2 + fs * 1.3, 'c'], [sx2, sy2 - fs * 1.3, 'c'], [sx2, sy2, 'c'], [sx2 + fs, sy2, 'l'], [sx2 - fs, sy2, 'r']], cfs * 1.05, 900, '#7ad7ff'); }
        });
        Object.keys(NAMES).forEach(function (k) {
          var p = pos[k]; if (!p) return;
          place(NAMES[k], [[p[0] + 6, p[1] - 7, 'l'], [p[0] - 6, p[1] - 7, 'r'], [p[0] + 6, p[1] + 8, 'l'], [p[0] - 6, p[1] + 8, 'r']], cfs, 700, 'rgba(255,255,255,.88)');
        });
        BLOBS.forEach(function (b) {
          if (b[0] !== 'Pléiades') return;
          var a5 = altaz(b[1], b[2], L); if (a5[0] <= 0) return; var p5 = P(a5[0], a5[1]);
          place('Pléiades', [[p5[0], p5[1] + fs, 'c'], [p5[0], p5[1] - fs, 'c'], [p5[0] + 8, p5[1], 'l']], cfs, 700, 'rgba(210,215,255,.85)');
        });
        ctx.restore();
        ctx.textAlign = 'left';
        // horizon et points cardinaux
        ctx.strokeStyle = 'rgba(123,224,166,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
        [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['O', -Math.PI / 2]].forEach(function (cd) {
          var q = P(0, cd[1]), dx = q[0] - cx, dy = q[1] - cy, dd = Math.hypot(dx, dy) || 1;
          var lx = cx + dx / dd * (R + fs * 0.95), ly = cy + dy / dd * (R + fs * 0.95);
          font(ctx, fs, 900); ctx.fillStyle = cd[0] === 'N' ? '#ff8fab' : '#7be0a6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cd[0], lx, ly);
        });
        ctx.textAlign = 'left';
        // mini-globe
        var gr = clamp(md * 0.06, 16, 30), gx = gr + 8, gy = gr + 8;
        ctx.fillStyle = '#1f5fbf'; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx - gr, gy); ctx.lineTo(gx + gr, gy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gx, gy - gr * 1.3); ctx.lineTo(gx, gy + gr * 1.3); ctx.stroke();
        var la = lat * D2R, ox = gx + Math.cos(la) * gr, oy = gy - Math.sin(la) * gr;
        ctx.strokeStyle = '#7be0a6'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ox - Math.sin(la) * gr * 0.8, oy - Math.cos(la) * gr * 0.8); ctx.lineTo(ox + Math.sin(la) * gr * 0.8, oy + Math.cos(la) * gr * 0.8); ctx.stroke();
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(ox, oy, 3.5, 0, TAU); ctx.fill();
        label(ctx, MOIS[mon] + ' · ' + hourFr(hour), w - 8, fs * 1.2, fs * 0.82, { align: 'right', color: '#fff' });
      }
    });
    readout();
  })();

  /* =====================================================================
     Quiz
     ===================================================================== */
  (function () {
    var Q = [
      ['Quelle est l\'étoile la plus proche de la Terre ?', ['Proxima du Centaure', 'Le Soleil', 'L\'étoile Polaire', 'Sirius'], 1, 'Le Soleil est une étoile, et c\'est de loin la plus proche : 150 millions de km. Proxima, la suivante, est 270 000 fois plus loin !'],
      ['Une étoile filante, c\'est…', ['Une étoile qui tombe du ciel', 'Un grain de poussière qui se vaporise dans l\'atmosphère', 'Une planète qui passe', 'Un avion très rapide'], 1, 'Un minuscule grain venu de l\'espace qui file à des dizaines de km par seconde et s\'illumine vers 100 km d\'altitude.'],
      ['Qu\'est-ce qui fait briller les étoiles ?', ['Un feu géant', 'La fusion nucléaire', 'L\'électricité', 'La lumière de la Lune'], 1, 'Dans leur cœur, l\'hydrogène fusionne en hélium et libère une énergie lumineuse énorme.'],
      ['Le jour, les étoiles…', ['S\'éteignent', 'Continuent de briller, mais le ciel bleu les cache', 'Partent se reposer', 'Deviennent des nuages'], 1, 'Elles brillent toujours ! C\'est notre ciel bleu, éclairé par le Soleil, qui les éblouit.'],
      ['La lumière de l\'étoile Polaire met environ combien de temps pour arriver jusqu\'à nous ?', ['8 minutes', '4 ans', '430 ans', '1 seconde'], 2, 'Environ 430 ans : la lumière que tu vois ce soir est partie à l\'époque du roi Henri IV !'],
      ['Combien d\'étoiles y a-t-il dans notre galaxie, la Voie lactée ?', ['Environ 1 000', 'Environ 1 million', 'Entre 100 et 400 milliards', 'Exactement 88'], 2, 'Des centaines de milliards ! (88, c\'est le nombre officiel de constellations.)'],
      ['Depuis l\'Australie, on peut voir…', ['L\'étoile Polaire', 'La Croix du Sud', 'Aucune étoile', 'Seulement la Lune'], 1, 'La Croix du Sud est une constellation de l\'hémisphère Sud. L\'étoile Polaire, elle, y est cachée sous l\'horizon.'],
      ['Comment naissent les étoiles ?', ['Dans des nuages de gaz et de poussière', 'Dans les océans', 'Quand deux planètes se cognent', 'On ne sait pas du tout'], 0, 'Dans les nébuleuses : la gravité rassemble le gaz jusqu\'à ce que la fusion s\'allume au centre.']
    ];
    var box = $('#quizBox'), k = 0, score = 0;
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
    function show() {
      box.innerHTML = '';
      if (k >= Q.length) {
        box.appendChild(el('div', 'qprog', 'Résultat'));
        box.appendChild(el('div', 'score', score + ' / ' + Q.length));
        var n = Math.round(score / Q.length * 5);
        box.appendChild(el('div', 'stars', '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n)));
        box.appendChild(el('p', '', score === Q.length ? 'Parfait ! Tu es une vraie astronome ! 🌟' : score >= Q.length - 2 ? 'Bravo, tu connais super bien les étoiles ! ✨' : score >= 4 ? 'Pas mal ! Relis les réponses et réessaie. 🚀' : 'Tu peux relire les réponses et retenter ta chance ! 🚀'));
        var again = el('button', 'btn', '↺ Recommencer'); again.type = 'button';
        again.addEventListener('click', function () { k = 0; score = 0; show(); });
        var nav = el('div', 'qnav'); nav.appendChild(again); box.appendChild(nav);
        return;
      }
      var q = Q[k];
      box.appendChild(el('div', 'qprog', 'Question ' + (k + 1) + ' / ' + Q.length + ' · score ' + score));
      box.appendChild(el('h3', '', q[0]));
      var opts = el('div', 'opts');
      q[1].forEach(function (o, i) {
        var b = el('button', 'opt', String.fromCharCode(65 + i) + '. ' + o); b.type = 'button';
        b.addEventListener('click', function () {
          $$('.opt', opts).forEach(function (x, j) { x.disabled = true; if (j === q[2]) x.classList.add('right'); });
          if (i === q[2]) score++; else b.classList.add('wrong');
          box.appendChild(el('p', 'expl', (i === q[2] ? '✅ Bravo ! ' : '❌ Presque… ') + q[3]));
          var nx = el('button', 'btn', k < Q.length - 1 ? 'Question suivante →' : 'Voir mon score →'); nx.type = 'button';
          nx.addEventListener('click', function () { k++; show(); });
          var nav = el('div', 'qnav'); nav.appendChild(nx); box.appendChild(nav);
          try { nx.focus({ preventScroll: true }); } catch (e) { }
        });
        opts.appendChild(b);
      });
      box.appendChild(opts);
    }
    show();
  })();

  /* =====================================================================
     Boucle d'animation
     ===================================================================== */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    var t = now / 1000;
    drawBg(t, dt);
    for (var i = 0; i < VIZ.length; i++) {
      var v = VIZ[i];
      if (v.slide === activeId) {
        try { v.tick(t, dt); } catch (e) { if (!v.err) { v.err = 1; console.error(e); } }
      }
    }
    requestAnimationFrame(frame);
  }

  // démarrage
  var start = 0, hash = (location.hash || '').slice(1);
  if (hash) for (var i = 0; i < slides.length; i++) if (slides[i].id === hash) start = i;
  go(start);
  requestAnimationFrame(frame);
  window.addEventListener('hashchange', function () { var id = location.hash.slice(1); if (id && id !== activeId) goId(id); });
})();
