/* Magic wand contact — light tricks for a gaffer's site.
   Canvas for light (additive), small inline SVGs for the fixtures (generic, no brands). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var rnd = Math.random, PI = Math.PI, PI2 = PI * 2;
  var M = null;

  /* ---------- colour helpers ---------- */
  function kel(K) { // Kelvin -> "r,g,b"
    var t = K / 100, r, g, b;
    if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
    else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
    var c = function (v) { return Math.max(0, Math.min(255, v | 0)); };
    return c(r) + ',' + c(g) + ',' + c(b);
  }
  function hue(h, l) { // HSL(h,100%,l) -> "r,g,b"
    l = l == null ? .62 : l; h = ((h % 360) + 360) % 360 / 360;
    var q = l < .5 ? l * 2 : l + 1 - l, p = 2 * l - q;
    var f = function (t) { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return ((f(h + 1 / 3) * 255) | 0) + ',' + ((f(h) * 255) | 0) + ',' + ((f(h - 1 / 3) * 255) | 0);
  }
  var GOLD = ['255,240,210', '255,214,150', '255,190,110', '255,255,255'];
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function eOut(t) { return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- fixtures (side views, pointing to +x) ---------- */
  var SVG_HMI = '<svg viewBox="0 0 140 100" width="140" height="100"><defs><linearGradient id="mgh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a4a"/><stop offset=".5" stop-color="#232323"/><stop offset="1" stop-color="#111"/></linearGradient></defs>' +
    '<path d="M2 58 C 10 70, 14 74, 22 72" fill="none" stroke="#1c1c1c" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="60" y="74" width="10" height="26" fill="#262626"/><path d="M44 74 h42" stroke="#333" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M38 22 v-9 h44 v9" fill="none" stroke="#3a3a3a" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="18" y="22" width="86" height="56" rx="9" fill="url(#mgh)" stroke="#3a3a3a"/>' +
    '<g stroke="#151515" stroke-width="2">' + [30, 38, 46, 54, 62, 70, 78].map(function (x) { return '<path d="M' + x + ' 27 v12"/>'; }).join('') + '</g>' +
    '<rect x="26" y="50" width="22" height="14" rx="2" fill="#0d0d0d" stroke="#333"/><rect x="29" y="53" width="9" height="3" fill="#f2c46d" class="led"/>' +
    '<rect x="102" y="12" width="12" height="76" rx="3" fill="#1a1a1a" stroke="#3c3c3c"/>' +
    '<ellipse cx="117" cy="50" rx="6" ry="34" fill="#262626" stroke="#555"/></svg>';
  var SVG_LED = '<svg viewBox="0 0 110 90" width="110" height="90"><defs><linearGradient id="mgl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#555"/><stop offset=".5" stop-color="#2b2b2b"/><stop offset="1" stop-color="#151515"/></linearGradient></defs>' +
    '<rect x="44" y="66" width="10" height="24" fill="#262626"/><path d="M34 66 h30" stroke="#333" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="16" y="24" width="58" height="42" rx="9" fill="url(#mgl)" stroke="#444"/>' +
    '<rect x="24" y="32" width="20" height="12" rx="2" fill="#0b0b0b" stroke="#333"/><rect x="27" y="35" width="12" height="2" fill="#7fd3ff" class="led"/><rect x="27" y="39" width="7" height="2" fill="#f2c46d"/>' +
    '<circle cx="54" cy="56" r="3" fill="#111" stroke="#444"/>' +
    '<rect x="72" y="18" width="9" height="54" rx="3" fill="#1d1d1d" stroke="#444"/>' +
    '<ellipse cx="84" cy="45" rx="7" ry="24" fill="#2a2a2a" stroke="#666"/></svg>';
  var SVG_BULB = '<svg viewBox="0 0 60 110" width="60" height="110"><rect x="22" y="0" width="16" height="22" rx="3" fill="#2a2a2a" stroke="#444"/>' +
    '<path d="M24 22 h12 v6 c 14 10, 20 24, 20 40 c 0 20, -12 34, -26 34 c -14 0, -26 -14, -26 -34 c 0 -16, 6 -30, 20 -40 z" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/>' +
    '<path class="fil" d="M27 28 v20 l-6 8 l6 6 l-6 6 l6 6 l-6 6 M33 28 v20 l6 8 l-6 6 l6 6 l-6 6 l6 6" fill="none" stroke="#6b4a2a" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  function setup() {
    if (M) return M;
    var root = document.createElement('div'); root.className = 'magic'; root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<canvas></canvas>' +
      '<div class="mfx mfx-hmi">' + SVG_HMI + '</div><div class="mfx mfx-led">' + SVG_LED + '</div>' +
      '<div class="mpend"><i class="mcord"></i><div class="mbulb">' + SVG_BULB + '</div></div>' +
      '<div class="mdoors"><i class="d t"></i><i class="d r"></i><i class="d b"></i><i class="d l"></i></div><div class="mboard"></div>' +
      '<div class="wand"><svg viewBox="0 0 14 170" width="14" height="170"><defs><linearGradient id="wg" x1="0" x2="1"><stop offset="0" stop-color="#030303"/><stop offset=".42" stop-color="#3b3b3b"/><stop offset="1" stop-color="#030303"/></linearGradient><linearGradient id="wt" x1="0" x2="1"><stop offset="0" stop-color="#bdbdbd"/><stop offset=".42" stop-color="#fff"/><stop offset="1" stop-color="#a8a8a8"/></linearGradient></defs>' +
      '<rect x="3" y="0" width="8" height="170" rx="4" fill="url(#wg)"/><rect x="3" y="0" width="8" height="26" rx="4" fill="url(#wt)"/><rect x="3" y="150" width="8" height="20" rx="4" fill="url(#wt)"/></svg></div>' +
      '<div class="mread"></div><svg class="mpath" width="0" height="0"><path/><path/></svg>';
    document.body.appendChild(root);
    var cv = $('canvas', root);
    M = { root: root, cv: cv, ctx: cv.getContext('2d'), wand: $('.wand', root), hmi: $('.mfx-hmi', root), led: $('.mfx-led', root),
      pend: $('.mpend', root), cord: $('.mcord', root), bulb: $('.mbulb', root), doors: $('.mdoors', root), board: $('.mboard', root), read: $('.mread', root),
      paths: root.querySelectorAll('.mpath path'), parts: [], trail: [], trailA: 0, glow: 0, glowC: '255,220,160', flash: 0, flashX: 0, flashY: 0, flashC: '255,245,225',
      full: 0, fullC: '210,220,255', fx: [], w: { x: 0, y: 0, a: 0, o: 0, s: 1 }, steps: [], raf: 0, W: 0, H: 0, L: 160, emit: 0, emitC: null };
    function size() { var d = Math.min(2, window.devicePixelRatio || 1); M.W = innerWidth; M.H = innerHeight; cv.width = M.W * d; cv.height = M.H * d; M.ctx.setTransform(d, 0, 0, d, 0, 0); }
    size(); addEventListener('resize', size);
    return M;
  }

  /* ---------- particles ---------- */
  function sp(x, y, o) { M.parts.push({ x: x, y: y, vx: o.vx || 0, vy: o.vy || 0, l: 0, L: o.L || 50, s: o.s || 2, g: o.g == null ? .05 : o.g, c: o.c || '255,214,150', k: o.k || 'dot', dr: o.dr || .97, gr: o.gr || 0, rot: rnd() * 6, a: o.a == null ? 1 : o.a }); }
  function burst(x, y, n, v, up, col) { if (M.min) { for (var j = 0; j < 7; j++) { var aa = rnd() * PI2, ss = 1.2 + rnd() * 1.6; sp(x, y, { vx: Math.cos(aa) * ss, vy: Math.sin(aa) * ss, L: 22 + rnd() * 14, s: 1.1, c: '255,150,90', g: 0, dr: .9 }); } return; } for (var i = 0; i < n; i++) { var a = rnd() * PI2, s = v * (.25 + rnd() * .9); sp(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s - (up || 0), L: 34 + rnd() * 56, s: .8 + rnd() * 2.4, k: rnd() < .28 ? 'star' : 'dot', c: col || GOLD[(rnd() * 4) | 0], dr: .955 }); } }
  function sprinkle(x, y, n, col) { if (M.min) return; for (var i = 0; i < n; i++) sp(x + (rnd() - .5) * 6, y + (rnd() - .5) * 6, { vx: (rnd() - .5) * 1.4, vy: (rnd() - .2) * 1.2, L: 24 + rnd() * 30, s: .6 + rnd() * 1.6, k: rnd() < .2 ? 'star' : 'dot', c: col || GOLD[(rnd() * 4) | 0], g: .03 }); }
  function haze(x, y, n, spread, life, alpha) { for (var i = 0; i < n; i++) sp(x + (rnd() - .5) * spread, y + (rnd() - .5) * spread * .6, { vx: .3 + rnd() * .9, vy: (rnd() - .5) * .4, L: life || 160, s: 50 + rnd() * 70, gr: .35, k: 'smoke', c: rnd() < .5 ? '190,190,200' : '160,160,172', g: 0, dr: .995, a: alpha || .22 }); }
  function star(ctx, x, y, r, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); for (var i = 0; i < 4; i++) { ctx.rotate(PI / 2); ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * .12, r * .12, 0, r); ctx.quadraticCurveTo(-r * .12, r * .12, 0, 0); } ctx.fill(); ctx.restore(); }

  /* ---------- light primitives ---------- */
  function beam(x1, y1, x2, y2, w1, w2, c, a) {
    var ctx = M.ctx, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    [[1, 1], [1.35, .42], [1.8, .18]].forEach(function (k) {
      var g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, 'rgba(' + c + ',' + (a * k[1]) + ')'); g.addColorStop(.7, 'rgba(' + c + ',' + (a * k[1] * .55) + ')'); g.addColorStop(1, 'rgba(' + c + ',' + (a * k[1] * .25) + ')');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(x1 + nx * w1 / 2 * k[0], y1 + ny * w1 / 2 * k[0]); ctx.lineTo(x2 + nx * w2 / 2 * k[0], y2 + ny * w2 / 2 * k[0]);
      ctx.lineTo(x2 - nx * w2 / 2 * k[0], y2 - ny * w2 / 2 * k[0]); ctx.lineTo(x1 - nx * w1 / 2 * k[0], y1 - ny * w1 / 2 * k[0]); ctx.closePath(); ctx.fill();
    });
  }
  function pool(x, y, rx, ry, c, a) { var ctx = M.ctx; ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(' + c + ',' + a + ')'); g.addColorStop(.5, 'rgba(' + c + ',' + (a * .4) + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, PI2); ctx.fill(); ctx.restore(); }
  function glowAt(x, y, r, c, a) { pool(x, y, r, r, c, a); }

  /* ---------- wand geometry ---------- */
  function tipOf(w) { var r = w.a * PI / 180; return { x: w.x + Math.sin(r) * M.L * w.s, y: w.y - Math.cos(r) * M.L * w.s }; }
  function setTip(tx, ty, a) { var r = a * PI / 180; M.w.x = tx - Math.sin(r) * M.L; M.w.y = ty + Math.cos(r) * M.L; M.w.a = a; }
  function moveTip(from, to, a0, a1, arc) {
    return function (p) {
      var f = typeof from === 'function' ? from() : from, t = typeof to === 'function' ? to() : to;
      var mx = (f.x + t.x) / 2, my = (f.y + t.y) / 2, dx = t.x - f.x, dy = t.y - f.y, len = Math.hypot(dx, dy) || 1, cx = mx - dy / len * arc, cy = my + dx / len * arc;
      var e = ease(p), u = 1 - e; setTip(u * u * f.x + 2 * u * e * cx + e * e * t.x, u * u * f.y + 2 * u * e * cy + e * e * t.y, lerp(a0, a1, e));
    };
  }
  function tipNow() { return tipOf(M.w); }

  /* ---------- the loop ---------- */
  var SPEED = .68; /* < 1 = faster trick */
  function frame(now) {
    var ctx = M.ctx; ctx.clearRect(0, 0, M.W, M.H);
    var st = M.steps[0];
    if (st) {
      if (st.t0 == null) { st.t0 = now; if (st.start) st.start(); }
      var p = st.d ? Math.min(1, (now - st.t0) / (st.d * SPEED)) : 1;
      if (st.f) st.f(p, now);
      if (p >= 1) { M.steps.shift(); if (st.done) st.done(); }
    }
    var parts = M.parts, i, q, a;
    ctx.globalCompositeOperation = 'source-over';
    for (i = parts.length - 1; i >= 0; i--) {
      q = parts[i]; if (q.k !== 'smoke') continue;
      q.l++; q.vx *= q.dr; q.vy = q.vy * q.dr + q.g; q.x += q.vx; q.y += q.vy; q.s += q.gr;
      a = Math.sin(PI * Math.min(1, q.l / q.L)) * q.a;
      var g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.s);
      g.addColorStop(0, 'rgba(' + q.c + ',' + a + ')'); g.addColorStop(1, 'rgba(' + q.c + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, q.s, 0, PI2); ctx.fill();
      if (q.l >= q.L) parts.splice(i, 1);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < M.fx.length; i++) { if (M.fx[i](ctx, now) === false) { M.fx.splice(i, 1); i--; } }
    drawTrail(ctx);
    for (i = parts.length - 1; i >= 0; i--) {
      q = parts[i]; if (q.k === 'smoke') continue;
      q.l++; q.vx *= q.dr; q.vy = q.vy * q.dr + q.g; q.x += q.vx; q.y += q.vy; q.rot += .08;
      a = (1 - q.l / q.L) * q.a; if (a <= 0) { parts.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(' + q.c + ',' + (a * .16) + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, q.s * 3.2, 0, PI2); ctx.fill();
      ctx.fillStyle = 'rgba(' + q.c + ',' + a + ')';
      if (q.k === 'star') star(ctx, q.x, q.y, q.s * 3.2, q.rot); else { ctx.beginPath(); ctx.arc(q.x, q.y, q.s, 0, PI2); ctx.fill(); }
    }
    if (M.flash > .01) { var fr = 260 * (1.4 - M.flash); glowAt(M.flashX, M.flashY, fr, M.flashC, M.flash); M.flash *= .9; }
    if (M.full > .01) { ctx.fillStyle = 'rgba(' + M.fullC + ',' + M.full + ')'; ctx.fillRect(0, 0, M.W, M.H); M.full *= .78; }
    var w = M.w;
    if (w.o > 0) {
      M.wand.style.opacity = w.o; M.wand.style.transform = 'translate(' + w.x.toFixed(1) + 'px,' + w.y.toFixed(1) + 'px) rotate(' + w.a.toFixed(1) + 'deg) scale(' + w.s + ')';
      var t = tipOf(w), gr = M.min ? 8 : 10 + M.glow * 26;
      glowAt(t.x, t.y, gr, M.glowC, (M.min ? .4 : .55 + M.glow * .4) * w.o);
      if (M.emit) sprinkle(t.x, t.y, M.emit, M.emitC);
    } else M.wand.style.opacity = 0;
    if (M.steps.length || parts.length || M.flash > .01 || M.full > .01 || M.trailA > 0 || w.o > 0 || M.fx.length) M.raf = requestAnimationFrame(frame);
    else { M.raf = 0; M.root.classList.remove('on'); }
  }
  function drawTrail(ctx) {
    var T = M.trail; if (T.length < 2 || M.trailA <= 0) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [[16, .10, 0], [7, .32, 0], [2.4, .95, 1]].forEach(function (L) {
      ctx.lineWidth = L[0];
      for (var k = 1; k < T.length; k++) {
        var p0 = T[k - 1], p1 = T[k]; if (!p0 || !p1) continue;
        var c = L[2] ? (p1.c ? mixWhite(p1.c) : '255,250,235') : (p1.c || '255,200,130');
        ctx.strokeStyle = 'rgba(' + c + ',' + (L[1] * M.trailA) + ')';
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      }
    });
  }
  function mixWhite(c) { var a = c.split(','); return a.map(function (v) { return ((+v + 255 * 1.4) / 2.4) | 0; }).join(','); }
  function run(steps) { M.steps = steps; M.root.classList.add('on'); if (!M.raf) M.raf = requestAnimationFrame(frame); }
  function readout(txt, x, y, o) { var r = M.read; if (txt != null) r.textContent = txt; if (x != null) r.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px) translate(-50%,-50%)'; r.style.opacity = o == null ? 1 : o; }

  /* ---------- placing things ---------- */
  function rectPath(r, pad, rad) { // rounded rect, clockwise from top-left
    var x0 = r.left - pad, y0 = r.top - pad, x1 = r.right + pad, y1 = r.bottom + pad, pts = [];
    function arcp(cx, cy, a0, a1) { for (var k = 0; k <= 8; k++) { var a = a0 + (a1 - a0) * k / 8; pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad }); } }
    arcp(x0 + rad, y0 + rad, PI, PI * 1.5); arcp(x1 - rad, y0 + rad, -PI / 2, 0); arcp(x1 - rad, y1 - rad, 0, PI / 2); arcp(x0 + rad, y1 - rad, PI / 2, PI); pts.push(pts[0]);
    return sampler(pts);
  }
  function sampler(pts) {
    var seg = [], tot = 0; for (var k = 1; k < pts.length; k++) { var d = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); seg.push(d); tot += d; }
    var f = function (u) { var d = u * tot; for (var k = 0; k < seg.length; k++) { if (d <= seg[k]) { var t = seg[k] ? d / seg[k] : 0; return { x: lerp(pts[k].x, pts[k + 1].x, t), y: lerp(pts[k].y, pts[k + 1].y, t) }; } d -= seg[k]; } return pts[pts.length - 1]; };
    f.p0 = pts[0]; return f;
  }
  function fixSpot(C, side) { // where a fixture stands: beside the card if there is room, otherwise above
    var r = C.r, W = M.W;
    if (side !== 'left' && W - r.right > 170) return { x: r.right + 110, y: Math.max(80, r.top - 40) };
    if (side === 'left' && r.left > 170) return { x: r.left - 110, y: Math.max(80, r.top - 40) };
    return { x: side === 'left' ? Math.max(70, C.cx - r.width * .3) : Math.min(W - 70, C.cx + r.width * .3), y: Math.max(70, r.top - 95) };
  }
  function placeFix(el, F, toX, toY, scale, lensOff) {
    var ang = Math.atan2(toY - F.y, toX - F.x), flip = Math.abs(ang) > PI / 2 ? -1 : 1;
    el.style.transform = 'translate(' + F.x + 'px,' + F.y + 'px) rotate(' + (ang * 180 / PI).toFixed(1) + 'deg) scale(' + scale + ',' + (scale * flip) + ')';
    return { x: F.x + Math.cos(ang) * lensOff * scale, y: F.y + Math.sin(ang) * lensOff * scale, ang: ang };
  }
  function showEl(el, o) { el.style.opacity = o; }

  /* ---------- reveal the card ---------- */
  function reveal(el, kind, ox, oy) {
    var card = $('.mini', el), r = card.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    card.style.setProperty('--mx', ((ox == null ? cx : ox) - cx) + 'px'); card.style.setProperty('--my', ((oy == null ? cy : oy) - cy) + 'px');
    el.classList.remove('pre'); el.classList.add('rv-' + kind);
  }
  var RV = ['rv-spark', 'rv-paint', 'rv-hat', 'rv-abra', 'rv-light', 'rv-flip', 'rv-strobe', 'rv-warm', 'rv-cold', 'rv-rise'];

  /* ---------- common steps ---------- */
  function appearStep(S) { return { d: 180, start: function () { setTip(S.x, S.y, 25); M.emit = 2; burst(S.x, S.y, 26, 3); }, f: function (p) { M.w.o = p; M.w.s = .6 + .4 * eOut(p); } }; }
  function leaveStep(d, extra) { return { d: d || 560, start: function () { M.emit = 0; this.x0 = M.w.x; this.y0 = M.w.y; this.a0 = M.w.a; }, f: function (p) { var e = ease(p); M.w.x = this.x0 + e * 140; M.w.y = this.y0 + e * 220; M.w.a = this.a0 + e * 40; M.w.o = 1 - e; M.glow *= .92; if (extra) extra(e); } }; }
  function wait(d, f) { return { d: d, f: f }; }
  function paintSteps(C, pathF, dur, colorAt, onPoint) {
    return { d: dur, start: function () { M.trail = [pathF.p0]; M.trailA = 1; M.emit = 1; M.glow = .8; }, f: function (p) {
      var e = ease(p), t = pathF(e), a = -28 + 18 * Math.sin(e * PI2); setTip(t.x, t.y, a);
      var c = colorAt ? colorAt(e) : null; M.trail.push({ x: t.x, y: t.y, c: c }); if (c) { M.glowC = c; M.emitC = c; }
      if (onPoint) onPoint(e, t);
    } };
  }
  function fadeTrail(d, extra) { return { d: d || 700, start: function () { M.emit = 0; this.x0 = M.w.x; this.y0 = M.w.y; this.a0 = M.w.a; }, f: function (p) { var e = ease(p); M.trailA = 1 - e; M.w.x = this.x0 + e * 140; M.w.y = this.y0 + e * 220; M.w.a = this.a0 + e * 40; M.w.o = 1 - e; if (extra) extra(e); }, done: function () { M.trail = []; M.trailA = 0; M.glowC = '255,220,160'; M.emitC = null; } }; }
  function sparkleTrail(n) { var T = M.trail.filter(Boolean); for (var k = 0; k < n && T.length; k++) { var t = T[(rnd() * T.length) | 0]; sp(t.x, t.y, { vx: (rnd() - .5) * 2, vy: (rnd() - .5) * 2, L: 40 + rnd() * 30, s: 1 + rnd() * 1.5, c: t.c || GOLD[(rnd() * 4) | 0], g: .02 }); } }

  /* ================== the tricks ================== */
  var T = {};

  /* 1 · sparkle flick */
  T.spark = function (el, C) {
    var P = { x: C.cx + 18, y: C.cy - 6 }, loopR = Math.min(46, C.r.width * .16);
    return [appearStep(C.S),
      { d: 640, f: moveTip(C.S, { x: P.x + loopR, y: P.y }, 25, -20, 90) },
      { d: 520, start: function () { M.emit = 3; }, f: function (p) { var ang = p * PI2 * 1.05; setTip(P.x + Math.cos(ang) * loopR, P.y + Math.sin(ang) * loopR * .7, -20 - 14 * Math.sin(p * PI)); M.glow = p; } },
      { d: 130, f: function (p) { var t = tipNow(); setTip(t.x, t.y, lerp(-20, 8, eOut(p))); } },
      { d: 140, start: function () { M.emit = 0; }, f: function (p) { M.w.a = lerp(8, -42, eOut(p)); }, done: function () { var t = tipNow(); M.flash = .95; M.flashX = t.x; M.flashY = t.y; burst(t.x, t.y, 190, 7.5, .6); M.glow = 1.4; reveal(el, 'spark', t.x, t.y); } },
      leaveStep(560)];
  };

  /* 2 · light painting */
  T.paint = function (el, C) {
    var path = rectPath(C.r, 10, 22);
    return [appearStep(C.S), { d: 560, f: moveTip(C.S, path.p0, 25, -28, 70) },
      paintSteps(C, path, 1150, null),
      { d: 1, done: function () { M.flash = .8; M.flashX = C.cx; M.flashY = C.cy; sparkleTrail(60); reveal(el, 'paint'); } },
      fadeTrail(700)];
  };

  /* 3 · HMI strike — paint the frame, then strike the HMI into it */
  T.hmi = function (el, C) {
    var F = fixSpot(C), L = null, st = { on: 0, K: 9000, w: 0 }, path = rectPath(C.r, 10, 22);
    var fx = function (ctx) {
      if (!L) return;
      if (st.on > 0) {
        var c = kel(st.K), a = st.on;
        beam(L.x, L.y, C.cx, C.cy, 46, Math.max(C.r.width, C.r.height) * 1.35 * st.w, c, .42 * a);
        pool(C.cx, C.cy, C.r.width * .9, C.r.height * .8, c, .1 * a);
        glowAt(L.x, L.y, 40, c, .95 * a); glowAt(L.x, L.y, 12, '255,255,255', a);
      }
      return st.alive !== false;
    };
    return [appearStep(C.S),
      { d: 380, start: function () { L = placeFix(M.hmi, F, C.cx, C.cy, 1.05, 47); M.fx.push(fx); readout('HMI · 5600K', F.x, F.y - 62, 0); }, f: function (p) { showEl(M.hmi, eOut(p)); readout(null, null, null, p); } },
      { d: 520, f: moveTip(C.S, path.p0, 25, -28, 70) },
      paintSteps(C, path, 1000, null),
      { d: 420, start: function () { M.emit = 0; }, f: moveTip(path.p0, function () { return { x: L.x - Math.cos(L.ang) * 30, y: L.y - Math.sin(L.ang) * 30 - 30 }; }, -28, -50, 40) },
      { d: 220, f: function (p) { M.w.a = -50 + 20 * Math.sin(p * PI); }, done: function () { burst(L.x, L.y, 26, 2.6); readout('STRIKE', F.x, F.y - 62, 1); } },
      { d: 1100, f: function (p, now) {
          // real HMI behaviour: flicker on ignition, then the arc settles from cold blue to daylight
          st.on = p < .3 ? (Math.sin(now * .09) > .2 ? 1 : .15) : Math.min(1, .6 + p);
          st.K = lerp(9500, 5600, eOut(Math.max(0, (p - .2) / .8))); st.w = eOut(Math.min(1, p * 1.6));
          M.trailA = 1 - p;
          readout(p < .35 ? 'STRIKE' : Math.round(st.K / 100) * 100 + 'K', null, null, 1);
          if (p > .55 && !this.rv) { this.rv = 1; reveal(el, 'light'); }
        }, done: function () { M.trail = []; M.trailA = 0; } },
      leaveStep(900, function (e) { st.on = 1 - e * .9; showEl(M.hmi, 1 - e); readout(null, null, null, 1 - e); }),
      { d: 300, f: function (p) { st.on = .1 * (1 - p); }, done: function () { st.alive = false; } }];
  };

  /* 4 · haze & HMI through the window */
  T.haze = function (el, C) {
    var st = { a: 0, sw: 0 }, src = { x: C.r.left - Math.max(260, M.W * .35), y: -140 };
    var fx = function (ctx) {
      if (st.a > 0) {
        var c = kel(5600);
        for (var k = -1; k <= 1; k++) {
          var tx = C.cx + k * C.r.width * .42 + st.sw * 40, ty = C.cy + k * 18;
          beam(src.x + k * 50, src.y, tx + (tx - src.x) * .5, ty + (ty - src.y) * .5, 70, 190, c, .085 * st.a * (k ? .8 : 1));
        }
        pool(C.cx, C.cy, C.r.width * .8, C.r.height * .7, c, .05 * st.a);
      }
      return st.alive !== false;
    };
    return [appearStep(C.S),
      { d: 900, start: function () { M.fx.push(fx); readout('HAZE', C.cx, C.r.top - 30, 0); }, f: moveTip(C.S, { x: C.cx + 40, y: C.cy + 10 }, 25, -10, 90), done: function () {} },
      { d: 700, start: function () { M.emit = 0; }, f: function (p) { var t = tipNow(); if ((p * 30 | 0) % 2 === 0) haze(t.x, t.y, 3, 110, 200, .3); setTip(C.cx + 40 - p * 120, C.cy + 10 + Math.sin(p * PI2) * 30, -10 - p * 30); readout(null, null, null, Math.min(1, p * 3)); } },
      { d: 200, f: function (p) { M.w.a = -40 + 40 * Math.sin(p * PI); }, done: function () { burst(tipNow().x, tipNow().y, 30, 3); readout('HMI · THROUGH THE WINDOW', C.cx, C.r.top - 30, 1); } },
      { d: 1300, f: function (p) { st.a = eOut(p); st.sw = 1 - eOut(p); if (p > .45 && !this.rv) { this.rv = 1; reveal(el, 'light'); } } },
      leaveStep(800, function (e) { readout(null, null, null, 1 - e); st.a = 1 - e * .6; }),
      { d: 800, f: function (p) { st.a = .4 * (1 - p); }, done: function () { st.alive = false; } }];
  };

  /* 5 · compact RGB LED — light painting in colour */
  T.rgb = function (el, C) {
    var F = fixSpot(C, 'left'), L = null, st = { h: 0, a: 0, warm: 0 }, path = rectPath(C.r, 10, 22);
    var col = function () { return st.warm ? kel(lerp(9000, 3200, st.warm)) : hue(st.h); };
    var fx = function (ctx) {
      if (!L) return;
      var c = col();
      glowAt(L.x, L.y, 34, c, .9 * st.a); glowAt(L.x, L.y, 10, '255,255,255', .8 * st.a);
      beam(L.x, L.y, C.cx, C.cy, 34, C.r.width * 1.1, c, .14 * st.a);
      return st.alive !== false;
    };
    return [appearStep(C.S),
      { d: 380, start: function () { L = placeFix(M.led, F, C.cx, C.cy, .9, 29); M.fx.push(fx); readout('RGB · FX', F.x, F.y - 52, 0); }, f: function (p) { showEl(M.led, eOut(p)); st.a = p; st.h = p * 120; readout(null, null, null, p); } },
      { d: 560, f: moveTip(C.S, function () { return { x: L.x + Math.cos(L.ang) * 26, y: L.y + Math.sin(L.ang) * 26 }; }, 25, 10, 60), done: function () { burst(tipNow().x, tipNow().y, 30, 3, 0, col()); } },
      { d: 420, f: moveTip(function () { return { x: L.x + Math.cos(L.ang) * 26, y: L.y + Math.sin(L.ang) * 26 }; }, path.p0, 10, -28, 50) },
      paintSteps(C, path, 1300, function (e) { st.h = 120 + e * 420; return hue(st.h); }),
      { d: 1, done: function () { M.flash = .8; M.flashX = C.cx; M.flashY = C.cy; sparkleTrail(70); reveal(el, 'paint'); readout('CCT · 3200K', null, null, 1); } },
      fadeTrail(800, function (e) { st.warm = Math.min(1, e * 2); }),
      { d: 700, f: function (p) { st.a = 1 - p; showEl(M.led, 1 - p); readout(null, null, null, 1 - p); }, done: function () { st.alive = false; } }];
  };

  /* 6 · Kelvin painting — from tungsten to daylight around the frame */
  T.kelvin = function (el, C) {
    var path = rectPath(C.r, 10, 22), K = 2000;
    return [appearStep(C.S), { d: 560, start: function () { readout('2000K', path.p0.x, path.p0.y - 34, 0); }, f: moveTip(C.S, path.p0, 25, -28, 70) },
      paintSteps(C, path, 1500, function (e) { K = lerp(2000, 6500, e); return kel(K); }, function (e, t) { readout(Math.round(K / 100) * 100 + 'K', t.x + 34, t.y - 30, Math.min(1, e * 8)); }),
      { d: 1, done: function () { M.flash = .8; M.flashX = C.cx; M.flashY = C.cy; M.flashC = kel(5600); sparkleTrail(60); reveal(el, 'paint'); readout('5600K', C.cx, C.r.top - 34, 1); } },
      fadeTrail(800, function (e) { readout(null, null, null, 1 - e); }),
      { d: 1, done: function () { M.flashC = '255,245,225'; } }];
  };

  /* 7 · light signature — the wand writes "Ali" in light */
  T.sign = function (el, C) {
    var p1 = M.paths[0], p2 = M.paths[1];
    p1.setAttribute('d', 'M8 100 C 26 66, 46 26, 66 12 C 76 5, 82 12, 80 32 C 77 60, 75 84, 82 100 M 34 70 C 56 60, 92 58, 112 64 C 130 70, 140 90, 150 98 C 160 104, 170 90, 175 70 C 182 40, 190 14, 182 9 C 172 5, 165 40, 168 70 C 170 92, 180 102, 195 96 C 205 92, 210 80, 214 72 C 216 84, 219 97, 229 98 C 240 99, 248 90, 254 80');
    p2.setAttribute('d', 'M 213 50 C 214 49, 216 49, 216 51');
    var s = Math.min(C.r.width * 1.05 / 260, 1.3), ox = C.cx - 131 * s, oy = C.cy - 56 * s;
    var L1 = p1.getTotalLength(), L2 = p2.getTotalLength();
    var at = function (path, len, u) { var q = path.getPointAtLength(u * len); return { x: ox + q.x * s, y: oy + q.y * s }; };
    var mid = function (u) { return at(p1, L1, u); };
    var jump = 0;
    return [appearStep(C.S), { d: 560, f: moveTip(C.S, mid(0), 25, -24, 70) },
      { d: 1500, start: function () { M.trail = [mid(0)]; M.trailA = 1; M.emit = 1; M.glow = .8; }, f: function (p) {
          var e = ease(p), t = mid(e); setTip(t.x, t.y, -24 + 14 * Math.sin(e * 9)); M.trail.push({ x: t.x, y: t.y }); } },
      { d: 260, start: function () { M.trail.push(null); }, f: function (p) { var t = at(p2, L2, p); if (p < .3) { var a = tipNow(); setTip(lerp(a.x, t.x, p / .3), lerp(a.y, t.y, p / .3), -24); } else { setTip(t.x, t.y, -24); M.trail.push({ x: t.x, y: t.y }); } } },
      { d: 260, f: function (p) { M.w.a = lerp(-24, 10, eOut(p)); } },
      { d: 140, f: function (p) { M.w.a = lerp(10, -44, eOut(p)); }, done: function () { sparkleTrail(140); M.flash = 1; M.flashX = C.cx; M.flashY = C.cy; burst(C.cx, C.cy, 120, 6, .4); reveal(el, 'spark', C.cx, C.cy); M.trailA = .99; } },
      fadeTrail(600)];
  };

  /* 8 · barn doors */
  T.doors = function (el, C) {
    var d = M.doors, pad = 8, st = { leak: 0 };
    var fx = function (ctx) {
      if (st.leak > 0) {
        var r = C.r, x0 = r.left - pad, y0 = r.top - pad, x1 = r.right + pad, y1 = r.bottom + pad, c = kel(3400);
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(' + c + ',' + (.9 * st.leak) + ')'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.moveTo(x1, y0); ctx.lineTo(x0, y1); ctx.stroke();
        ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(' + c + ',' + (.18 * st.leak) + ')'; ctx.stroke();
        pool(C.cx, C.cy, r.width, r.height, c, .25 * st.open);
      }
      return st.alive !== false;
    };
    return [appearStep(C.S),
      { d: 320, start: function () {
          d.style.left = (C.r.left - pad) + 'px'; d.style.top = (C.r.top - pad) + 'px'; d.style.width = (C.r.width + pad * 2) + 'px'; d.style.height = (C.r.height + pad * 2) + 'px';
          d.classList.remove('open'); d.classList.add('show'); st.open = 0; M.fx.push(fx); readout('FRESNEL · BARN DOORS', C.cx, C.r.top - 34, 0); },
        f: function (p) { d.style.opacity = eOut(p); readout(null, null, null, p); } },
      { d: 560, f: moveTip(C.S, { x: C.cx + 30, y: C.cy - 30 }, 25, -30, 70) },
      { d: 300, f: function (p) { M.w.a = -30 + 18 * Math.sin(p * PI); st.leak = p; }, done: function () { burst(C.cx, C.cy, 30, 3); } },
      { d: 260, f: function (p) { st.leak = 1; M.w.a = -30 + 14 * Math.sin(p * PI); }, done: function () { burst(C.cx, C.cy, 50, 4); d.classList.add('open'); M.flash = .9; M.flashX = C.cx; M.flashY = C.cy; M.flashC = kel(3400); reveal(el, 'warm'); } },
      { d: 700, f: function (p) { st.leak = 1 - p; st.open = Math.sin(p * PI); } },
      leaveStep(560, function (e) { d.style.opacity = 1 - e; readout(null, null, null, 1 - e); }),
      { d: 1, done: function () { d.classList.remove('show', 'open'); st.alive = false; M.flashC = '255,245,225'; } }];
  };

  /* 9 · bounce — the card starts as a white bounce board */
  T.bounce = function (el, C) {
    var b = M.board, st = { beam: 0, bright: 0 };
    var fx = function (ctx) {
      var t = tipNow();
      if (st.beam > 0 && M.w.o > 0) beam(t.x, t.y, C.cx, C.cy, 10, C.r.width * .8, kel(5000), .5 * st.beam);
      if (st.bright > 0) { pool(C.cx, C.cy, C.r.width * 1.9, C.r.height * 1.7, kel(5200), .16 * st.bright); }
      return st.alive !== false;
    };
    var F = { x: C.cx + Math.min(260, M.W * .3), y: C.cy + Math.min(200, M.H * .25) };
    return [appearStep(C.S),
      { d: 360, start: function () { b.style.left = C.r.left + 'px'; b.style.top = C.r.top + 'px'; b.style.width = C.r.width + 'px'; b.style.height = C.r.height + 'px'; b.style.transform = 'none'; b.style.filter = 'brightness(.35)'; M.fx.push(fx); readout('BOUNCE', C.cx, C.r.bottom + 26, 0); },
        f: function (p) { b.style.opacity = eOut(p); readout(null, null, null, p); } },
      { d: 600, f: moveTip(C.S, { x: Math.min(M.W - 30, F.x), y: Math.min(M.H - 30, F.y) }, 25, -50, 80) },
      { d: 900, f: function (p) { st.beam = Math.min(1, p * 2); st.bright = eOut(p); b.style.filter = 'brightness(' + lerp(.35, 1.15, eOut(p)) + ')'; M.glow = p; } },
      { d: 260, f: function (p) { b.style.transform = 'perspective(700px) rotateY(' + (p * 90) + 'deg)'; }, done: function () { b.style.opacity = 0; reveal(el, 'flip'); burst(C.cx, C.cy, 50, 4); } },
      leaveStep(700, function (e) { st.beam = 1 - e; st.bright = 1 - e; readout(null, null, null, 1 - e); }),
      { d: 1, done: function () { st.alive = false; } }];
  };

  /* 10 · window gobo — a moving window pattern, the card lands in a pane */
  T.gobo = function (el, C) {
    var st = { x: -1, a: 0 }, pw = C.r.width + 34, ph = C.r.height + 34, mull = 16;
    var fx = function (ctx) {
      if (st.a <= 0) return st.alive !== false;
      var c = kel(4300); ctx.save(); ctx.translate(C.cx + st.x * M.W, C.cy); ctx.transform(1, 0, -.28, 1, 0, 0);
      if ('filter' in ctx) ctx.filter = 'blur(7px)';
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
        var a = (i === 0 && j === 0 ? .24 : .11) * st.a;
        ctx.fillStyle = 'rgba(' + c + ',' + a + ')'; ctx.fillRect(i * (pw + mull) - pw / 2, j * (ph + mull) - ph / 2, pw, ph);
      }
      if ('filter' in ctx) ctx.filter = 'none'; ctx.restore();
      return st.alive !== false;
    };
    return [appearStep(C.S),
      { d: 520, start: function () { M.fx.push(fx); readout('WINDOW PATTERN', C.cx, C.r.top - 34, 0); }, f: moveTip(C.S, { x: C.cx - 80, y: C.cy + 40 }, 25, -60, 60) },
      { d: 300, f: function (p) { M.w.a = lerp(-60, 20, eOut(p)); }, done: function () { burst(tipNow().x, tipNow().y, 40, 4); } },
      { d: 1300, f: function (p) { st.a = Math.min(1, p * 3); st.x = -.9 * (1 - eOut(p)); readout(null, null, null, Math.min(1, p * 2)); if (p > .7 && !this.rv) { this.rv = 1; reveal(el, 'warm'); } } },
      leaveStep(700, function (e) { readout(null, null, null, 1 - e); }),
      { d: 900, f: function (p) { st.a = 1 - p; }, done: function () { st.alive = false; } }];
  };

  /* 11 · lightning FX */
  T.storm = function (el, C) {
    var bolt = null, st = { b: 0 };
    function makeBolt(x0, y0, x1, y1) { var pts = [{ x: x0, y: y0 }, { x: x1, y: y1 }]; for (var it = 0; it < 6; it++) { var n = [pts[0]]; for (var k = 1; k < pts.length; k++) { var a = pts[k - 1], b2 = pts[k], d = Math.hypot(b2.x - a.x, b2.y - a.y); n.push({ x: (a.x + b2.x) / 2 + (rnd() - .5) * d * .35, y: (a.y + b2.y) / 2 + (rnd() - .5) * d * .12 }); n.push(b2); } pts = n; } return pts; }
    var fx = function (ctx) {
      if (bolt && st.b > .02) {
        [[22, .14], [8, .45], [2.6, 1]].forEach(function (L) { ctx.lineWidth = L[0]; ctx.strokeStyle = 'rgba(215,225,255,' + (L[1] * st.b) + ')'; ctx.beginPath(); ctx.moveTo(bolt[0].x, bolt[0].y); for (var k = 1; k < bolt.length; k++) ctx.lineTo(bolt[k].x, bolt[k].y); ctx.stroke(); });
        st.b *= .82;
      }
      return st.alive !== false;
    };
    var strike = function () { var t = tipNow(); bolt = makeBolt(t.x + (rnd() - .5) * 200, -10, t.x, t.y); st.b = 1; M.fullC = '205,215,255'; M.full = .55; burst(t.x, t.y, 40, 4, 0, '220,230,255'); };
    return [appearStep(C.S),
      { d: 600, start: function () { M.fx.push(fx); readout('LIGHTNING FX', C.cx, C.r.top - 34, 0); }, f: moveTip(C.S, { x: C.cx + 20, y: C.cy - 10 }, 25, -6, 70) },
      { d: 300, f: function (p) { M.w.a = -6 - 10 * p; M.glow = p; readout(null, null, null, p); M.glowC = '215,225,255'; } },
      { d: 90, done: strike }, { d: 110, done: function () { M.full = .3; } }, { d: 420, done: function () { strike(); reveal(el, 'strobe'); } }, { d: 160, done: function () { M.full = .35; st.b = .6; } },
      leaveStep(700, function (e) { readout(null, null, null, 1 - e); }),
      { d: 1, done: function () { st.alive = false; M.glowC = '255,220,160'; } }];
  };

  /* 12 · practical — an Edison bulb on a cord */
  T.bulb = function (el, C) {
    var by = Math.max(60, C.r.top - 135), len = by, st = { a: 0, on: 0, sw: 0, t0: 0 };
    var pos = function () { var r = st.sw * PI / 180; return { x: C.cx + Math.sin(r) * len, y: Math.cos(r) * len }; };
    var fx = function (ctx, now) {
      var b = pos(), c = kel(2200);
      if (st.on > 0) {
        var fl = st.on * (.92 + .08 * Math.sin(now * .05) * Math.sin(now * .013));
        glowAt(b.x, b.y + 62, st.rv ? 40 : 64, c, .65 * fl); glowAt(b.x, b.y + 62, 16, '255,240,210', .9 * fl);
        if (!st.rv) pool(b.x, C.cy + 20, C.r.width * .9, C.r.height * .75, c, .2 * fl);
      }
      M.pend.style.transform = 'translate(' + C.cx + 'px,0) rotate(' + st.sw.toFixed(2) + 'deg)';
      return st.alive !== false;
    };
    return [appearStep(C.S),
      { d: 600, start: function () { M.cord.style.height = len + 'px'; M.bulb.style.top = len + 'px'; M.fx.push(fx); M.pend.classList.remove('lit'); }, f: function (p) { M.pend.style.opacity = 1; M.cord.style.height = (len * eOut(p)) + 'px'; M.bulb.style.top = (len * eOut(p)) + 'px'; } },
      { d: 520, f: moveTip(C.S, function () { var b = pos(); return { x: b.x + 34, y: b.y + 56 }; }, 25, -40, 60) },
      { d: 240, f: function (p) { M.w.a = -40 + 20 * Math.sin(p * PI); }, done: function () { var b = pos(); burst(b.x + 20, b.y + 40, 24, 2.6); st.t0 = performance.now(); } },
      { d: 900, f: function (p, now) {
          var t = (now - st.t0) / 1000; st.sw = 9 * Math.exp(-2.2 * t) * Math.sin(t * 6.5);
          st.on = p < .35 ? (rnd() < .5 ? .9 : .15) * p * 3 : Math.min(1, .7 + p * .3);
          if (st.on > .3) M.pend.classList.add('lit');
          if (p > .45 && !this.rv) { this.rv = 1; st.rv = 1; reveal(el, 'warm'); } } },
      leaveStep(700, function (e) { var t = (performance.now() - st.t0) / 1000; st.sw = 9 * Math.exp(-2.2 * t) * Math.sin(t * 6.5); }),
      { d: 700, f: function (p) { st.on = 1 - p; M.pend.style.opacity = 1 - p; }, done: function () { st.alive = false; M.pend.classList.remove('lit'); } }];
  };


  /* ================== practical → LED, light goes behind the card ================== */
  var PBULB = '<svg viewBox="0 0 52 82" width="52" height="82" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="17" y="0" width="18" height="15" rx="2" fill="#1c1c1c" stroke="#3a3a3a"/><path d="M17 5h18M17 10h18" stroke="#2e2e2e"/>' +
    '<path d="M19 15 h14 v6 c 9 5, 15 14, 15 26 c 0 13, -10 23, -22 23 c -12 0, -22 -10, -22 -23 c 0 -12, 6 -21, 15 -26 z" class="pg" fill="rgba(255,255,255,.04)" stroke="#d9d9d9" stroke-width="1.3"/>' +
    '<path d="M23 21 v18 M29 21 v18" stroke="#6d6d6d" stroke-width="1"/><path class="pf" d="M23 39 q3 8 6 0" stroke="#8a6a40" stroke-width="1.4"/></svg>';
  function lite(el, v, C) {
    var s = $('.lite', el);
    if (!s) { s = document.createElement('div'); s.className = 'lite'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<i class="l-cord"></i><div class="l-bulb">' + PBULB + '</div><i class="l-form"></i><div class="l-back"><svg><rect pathLength="1"/></svg></div>'; el.insertBefore(s, el.firstChild); }
    s.className = 'lite v-' + v;
    var back = $('.l-back', s), pad = v === 'neon' ? 4 : 0;
    back.style.left = (C.r.left - pad) + 'px'; back.style.top = (C.r.top - pad) + 'px'; back.style.width = (C.r.width + pad * 2) + 'px'; back.style.height = (C.r.height + pad * 2) + 'px';
    var rect = $('rect', back); rect.setAttribute('x', 1); rect.setAttribute('y', 1); rect.setAttribute('width', C.r.width + pad * 2 - 2); rect.setAttribute('height', C.r.height + pad * 2 - 2); rect.setAttribute('rx', 18);
    $('svg', back).setAttribute('width', C.r.width + pad * 2); $('svg', back).setAttribute('height', C.r.height + pad * 2);
    var o = { s: s, cord: $('.l-cord', s), bulb: $('.l-bulb', s), form: $('.l-form', s), back: back };
    o.cord.style.cssText = ''; o.bulb.style.cssText = ''; o.form.style.cssText = ''; o.bulb.classList.remove('on');
    return o;
  }
  function practical(v) {
    return function (el, C) {
      var L = lite(el, v, C), by = Math.max(40, C.r.top - 130), bx = C.cx, gy = by + 47;   // gy: centre of the glass
      var at = function (e, x, y, sc, op) { e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc + ')'; if (op != null) e.style.opacity = op; };
      var target = v === 'tube' ? { x: C.cx, y: C.r.bottom } : v === 'neon' ? { x: C.r.left, y: C.r.top + 18 } : v === 'sun' ? { x: C.cx, y: C.r.top + 14 } : { x: C.cx, y: C.cy };
      return [appearStep(C.S),
        { d: 520, f: function (p) { var e = p < .8 ? eOut(p / .8) * 1.03 : lerp(1.03, 1, (p - .8) / .2); L.cord.style.height = (by * e) + 'px'; at(L.bulb, bx, by * e, 1, 1); } },
        { d: 520, f: moveTip(C.S, { x: bx + 26, y: gy + 8 }, 25, -36, 60) },
        { d: 220, f: function (p) { M.w.a = -36 + 16 * Math.sin(p * PI); }, done: function () { L.bulb.classList.add('on'); burst(bx + 22, gy, 6, 2); } },
        { d: 380, f: function (p, now) { L.bulb.classList.toggle('on', p > .4 || (Math.floor(now / 70) % 2 === 0)); } },
        { d: 420, start: function () { L.s.classList.add('morph'); }, f: function (p) {           // the bulb turns into an LED
            var e = ease(p); at(L.bulb, bx, by, 1 - .5 * e, 1 - e); at(L.form, bx, gy, .35 + .65 * e, e); } },
        { d: 650, start: function () { M.emit = 0; }, f: function (p) {                                // …and slides behind the card
            var e = ease(p); L.cord.style.height = (by * (1 - e)) + 'px';
            var arc = Math.sin(e * PI) * -30; at(L.form, lerp(bx, target.x, e) + arc * (v === 'neon' ? 1 : 0), lerp(gy, target.y, e), 1 - (v === 'neon' ? .4 * e : .15 * e), 1);
            var tw = tipNow(); setTip(lerp(tw.x, tw.x + 2, e), tw.y, M.w.a); },
          done: function () { L.s.classList.add('lit'); reveal(el, 'rise'); el.classList.add('blit', 'bl-' + v); } },
        { d: 420, f: function (p) { L.form.style.opacity = 1 - p; } },
        leaveStep(560)];
    };
  }
  ['glow', 'ring', 'tube', 'neon', 'sun'].forEach(function (v) { T[v] = practical(v); });

  /* sparkle flick + a light that stays on the card (four looks) */
  function sparkWith(h) { return function (el, C) { var s = T.spark(el, C), fl = s[4], d0 = fl.done; fl.done = function () { d0(); el.classList.add('hl', 'hl-' + h); }; return s; }; }
  ['glow', 'surface', 'spot', 'rim'].forEach(function (h) { T['s-' + h] = sparkWith(h); });

  /* sparkle flick, then a little spot lives inside the card */
  function spotRig(el, v) {
    var card = $('.mini', el), sp = $('.mspot i', el); if (!card || !sp) return;
    clearTimeout(el._spT); el._spT = null;
    sp.style.left = ''; sp.style.top = ''; card.classList.remove('moved');
    var rowsAt = function () { var cr = card.getBoundingClientRect(); return Array.prototype.map.call(card.querySelectorAll('.mr'), function (r) { var b = r.getBoundingClientRect(); return { el: r, y: b.top - cr.top + b.height / 2 }; }); };
    if (v === 'rows') {
      var R = rowsAt(), k = 0;
      var go = function (i) { var rr = rowsAt()[i]; if (rr) { sp.style.top = rr.y + 'px'; sp.style.left = '42%'; } };
      (function step() { if (!el.classList.contains('open')) return; go(k); k++; if (k < R.length) el._spT = setTimeout(step, 520); else el._spT = setTimeout(function () { go(0); }, 620); })();
      if (!card._rowsBound) { card._rowsBound = 1; card.addEventListener('mouseover', function (e) { if (!el.classList.contains('sp-rows')) return; var r = e.target.closest('.mr'); if (!r) return; clearTimeout(el._spT); var rr = rowsAt().filter(function (x) { return x.el === r; })[0]; if (rr) { sp.style.top = rr.y + 'px'; sp.style.left = '42%'; } }); }
    }
    if (v === 'follow' && !el._followBound) {
      el._followBound = 1;
      el.addEventListener('mousemove', function (e) { if (!el.classList.contains('sp-follow')) return; var cr = card.getBoundingClientRect(); card.classList.add('moved'); sp.style.left = (e.clientX - cr.left) + 'px'; sp.style.top = (e.clientY - cr.top) + 'px'; });
    }
  }
  ['sweep', 'pan', 'bar', 'follow', 'rows'].forEach(function (v) {
    T['p-' + v] = function (el, C) { var s = T.spark(el, C), fl = s[4], d0 = fl.done; fl.done = function () { d0(); el.classList.add('hl', 'sp', 'sp-' + v); setTimeout(function () { spotRig(el, v); }, 350); }; return s; };
  });

  /* ---------- public ---------- */
  function open(el, ev, kind, openOverlay) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el.classList.contains('cv-mini') || !T[kind] || reduce) { openOverlay(el); return; }
    setup();
    RV.forEach(function (c) { el.classList.remove(c); }); el.classList.remove('poof');
    el.classList.add('mg', 'pre'); openOverlay(el);
    var card = $('.mini', el), r = card.getBoundingClientRect();
    var src = ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect ? ev.currentTarget.getBoundingClientRect() : null;
    var S = (ev && ev.clientX) ? { x: ev.clientX, y: ev.clientY } : src ? { x: src.left + src.width / 2, y: src.top + src.height / 2 } : { x: M.W - 60, y: 40 };
    M.parts = []; M.trail = []; M.trailA = 0; M.glow = 0; M.emit = 0; M.emitC = null; M.flash = 0; M.full = 0; M.fx = []; M.glowC = '255,220,160'; M.flashC = '255,245,225';
    [M.hmi, M.led, M.pend, M.doors, M.board].forEach(function (e) { e.style.opacity = 0; }); M.doors.classList.remove('show', 'open'); M.read.style.opacity = 0;
    M.w.o = 0; M.w.s = 1;
    M.min = ['glow', 'ring', 'tube', 'neon', 'sun'].indexOf(kind) >= 0;
    el.className = el.className.replace(/(^|\s)(blit|bl-\w+|hl|hl-\w+|sp|sp-\w+)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(); var li = $('.lite', el); if (li) li.className = 'lite';
    run(T[kind](el, { r: r, cx: r.left + r.width / 2, cy: r.top + r.height / 2, S: S }));
  }
  function poof(el) {
    if (!M) return; var c = $('.mini', el); if (!c) return; var r = c.getBoundingClientRect(); el.classList.add('poof');
    var els = [M.hmi, M.led, M.pend, M.doors, M.board, M.read], o0 = els.map(function (e) { return +e.style.opacity || 0; });
    var fxs = M.fx.slice(), w0 = M.w.o, t0 = M.trailA;
    M.steps = [{ d: 280, f: function (p) { els.forEach(function (e, i) { e.style.opacity = o0[i] * (1 - p); }); M.w.o = w0 * (1 - p); M.trailA = t0 * (1 - p); M.emit = 0; },
      done: function () { M.trail = []; M.doors.classList.remove('show', 'open'); M.pend.classList.remove('lit'); } }];
    if (fxs.length) M.fx = fxs.map(function (f) { var k = 1; return function (ctx, now) { k *= .86; ctx.save(); ctx.globalAlpha = k; f(ctx, now); ctx.restore(); return k > .03; }; });
    for (var k = 0; k < 70; k++) sp(r.left + rnd() * r.width, r.top + rnd() * r.height, { vx: (rnd() - .5) * 3, vy: (rnd() - .7) * 3, L: 30 + rnd() * 30, s: .7 + rnd() * 1.6, k: rnd() < .25 ? 'star' : 'dot', c: GOLD[(rnd() * 4) | 0], g: .04 });
    M.root.classList.add('on'); if (!M.raf) M.raf = requestAnimationFrame(frame);
  }
  window.Magic = { open: open, poof: poof, kinds: Object.keys(T) };
})();
