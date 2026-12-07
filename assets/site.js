(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- preview: project page follows the stills order from the tool ---------- */
  if (document.documentElement.hasAttribute('data-preview')) {
    var hero = $('.p-hero[data-n]');
    if (hero) {
      var slugM = location.pathname.match(/work\/([^\/]+)\//), so = null;
      try { so = slugM && JSON.parse(localStorage.getItem('stills:' + slugM[1]) || 'null'); } catch (e) {}
      if (so) {
        var slots = [hero].concat($$('.st[data-n]')), by2 = {};
        slots.forEach(function (s) { by2[s.getAttribute('data-n')] = { html: $('picture', s).outerHTML, full: s.getAttribute('data-full') }; });
        var vis2 = so.order.filter(function (n) { return so.hidden.indexOf(n) < 0 && by2[n]; });
        slots.forEach(function (s, i) {
          var n = vis2[i];
          if (n == null) { var par = s.parentNode; s.remove(); if (par.classList.contains('pair') && !par.children.length) par.remove(); return; }
          $('picture', s).outerHTML = by2[n].html; s.setAttribute('data-n', n); if (s.hasAttribute('data-full')) s.setAttribute('data-full', by2[n].full);
        });
      }
    }
  }
  /* ---------- preview: photo order chosen in the tool ---------- */
  function poState() { try { return JSON.parse(localStorage.getItem('photoOrder') || 'null'); } catch (e) { return null; } }
  if (document.documentElement.hasAttribute('data-preview')) {
    var st0 = poState();
    var applyOrder = function (box, sel, limit) {
      var els = $$(sel, box); if (!els.length) return;
      var by = {}; els.forEach(function (e) { by[e.getAttribute('data-n')] = e; });
      var order = st0 ? st0.order.slice() : els.map(function (e) { return e.getAttribute('data-n'); });
      var hidden = st0 ? st0.hidden : els.filter(function (e) { return e.hasAttribute('data-hid'); }).map(function (e) { return e.getAttribute('data-n'); });
      els.forEach(function (e) { if (order.indexOf(e.getAttribute('data-n')) < 0) order.push(e.getAttribute('data-n')); });
      var parent = els[0].parentNode, c = 0;
      order.forEach(function (n) { var e = by[n]; if (!e) return; if (hidden.indexOf(n) >= 0 || (limit && c >= limit)) { e.remove(); return; } parent.appendChild(e); c++; });
    };
    $$('[data-corridor]').forEach(function (cor) { applyOrder(cor, '.gp', cor.getAttribute('data-corridor') === 'gallery' ? 15 : 0); });
    $$('[data-index]').forEach(function (g) { applyOrder(g, '.pgrid', 0); });
    $$('[data-pstrip]').forEach(function (g) { applyOrder(g, '.ps', g.getAttribute('data-pstrip') === 'home' ? 15 : 0); });
  }

  /* ---------- overlays (contact + lightbox) ---------- */
  var lastFocus = null;
  function openOverlay(el) { lastFocus = document.activeElement; el.classList.add('open'); document.body.classList.add('noscroll'); if (el.classList.contains('cv')) play(el); var f = el.querySelector('[data-close]') || el.querySelector('button, a'); if (f) f.focus({ preventScroll: true }); }
  function closeOverlay(el) { if (el.classList.contains('mg') && !el._poofing && window.__magicPoof) { el._poofing = 1; window.__magicPoof(el); setTimeout(function () { el._poofing = 0; el.classList.remove('mg', 'poof', 'pre', 'rv-spark', 'rv-paint', 'rv-hat', 'rv-abra'); closeOverlay(el); }, 300); return; } el.classList.remove('open'); if (!el.classList.contains('demo')) el.classList.remove('play'); stopFx(el); document.body.classList.remove('noscroll'); if (lastFocus) lastFocus.focus(); }

  /* ---------- contact animations ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function stopFx(el) { if (el._raf) cancelAnimationFrame(el._raf); el._raf = null; if (el._typeT) clearTimeout(el._typeT); var t = el.querySelector('[data-typer]'); if (t) { t.textContent = t.getAttribute('data-typer'); t.classList.remove('typing'); } }
  function play(el) {
    stopFx(el);
    el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
    if (reduce) return;
    if (el.classList.contains('anim-type')) typer(el);
    var m = ['spot', 'iris', 'follow', 'switch', 'reveal'].filter(function (k) { return el.classList.contains('anim-' + k); })[0];
    if (m) spot(el, m);
  }
  function typer(el) {
    var t = el.querySelector('[data-typer]'); if (!t) return;
    var full = t.getAttribute('data-typer'), n = 0;
    t.textContent = ''; t.classList.add('typing');
    var tick = function () { n++; t.textContent = full.slice(0, n); if (n < full.length) el._typeT = setTimeout(tick, 34 + Math.random() * 40); else el._typeT = setTimeout(function () { t.classList.remove('typing'); }, 1400); };
    el._typeT = setTimeout(tick, 900);
  }
  function spot(el, mode) {
    var h2 = el.querySelector('.crows') || el.querySelector('h2'), hover = window.matchMedia('(hover: hover)').matches;
    var cone = el.querySelector('.fx .cone');
    var box = el.classList.contains('half') ? el.querySelector('.cva') : el;
    var cur = { x: 0, y: 0 }, t0 = performance.now(), first = true;
    var ease = function (k) { k = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - k, 3); };
    var lerp = function (a, b, k) { return a + (b - a) * k; };
    if (!el._spotBound) {
      el._spotBound = true;
      el.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') el._target = { x: e.clientX, y: e.clientY }; });
    }
    el._target = null;
    function frame(now) {
      var r = box.getBoundingClientRect(), hr = h2.getBoundingClientRect(), t = (now - t0) / 1000, gx, gy;
      var hx = hr.left + hr.width * 0.55, hy = hr.top + hr.height * 0.5;
      var auto = function () { return [hr.left + hr.width * (0.5 + 0.42 * Math.sin(t * 0.7)), hr.top + hr.height * (0.5 + 0.35 * Math.sin(t * 1.1))]; };
      var free = el._target && hover;
      var rad = 300, dark = 0;
      if (mode === 'spot') {
        if (free && t > 1.2) { gx = el._target.x; gy = el._target.y; }
        else if (t < 1.4) { var e1 = ease(t / 1.4); gx = hr.left - 260 + (hr.width * 0.62 + 260) * e1; gy = hr.top + hr.height * (0.25 + 0.3 * e1); }
        else { var p = auto(); gx = p[0]; gy = p[1]; }
      } else if (mode === 'iris') {
        if (free && t > 1.5) { gx = el._target.x; gy = el._target.y; } else if (t < 2.2) { gx = hx; gy = hy; } else { var p2 = auto(); gx = p2[0]; gy = p2[1]; }
        rad = t < 0.35 ? 0 : (t < 0.42 ? 14 : (t < 0.5 ? 4 : lerp(10, 380, ease((t - 0.5) / 0.9))));
        dark = t < 1.8 ? 1 : lerp(1, 0.4, ease((t - 1.8) / 1.2));
      } else if (mode === 'follow') {
        var sx = r.right + 120, sy = r.top - 200;
        if (free && t > 1.5) { gx = el._target.x; gy = el._target.y; }
        else if (t < 1.3) { var e3 = ease(t / 1.3); gx = lerp(r.left + r.width * 0.15, hx, e3); gy = lerp(r.bottom - 80, hy, e3); }
        else { var p3 = auto(); gx = p3[0]; gy = p3[1]; }
        rad = 280; dark = lerp(0.92, 0.5, ease((t - 0.8) / 1.5));
      } else if (mode === 'switch') {
        if (free && t > 1.6) { gx = el._target.x; gy = el._target.y; } else { gx = hx; gy = hy - hr.height * 0.1; }
        rad = 430;
        var f = [[0, 1], [0.45, 0.35], [0.5, 1], [0.6, 0.1], [0.66, 0.85], [0.74, 0.25], [0.8, 0.95], [0.9, 0.2]];
        dark = 1; for (var q = 0; q < f.length; q++) if (t >= f[q][0]) dark = f[q][1];
        if (t > 0.9) dark = lerp(0.2, 0.42, ease((t - 0.9) / 1.4));
      } else {  // reveal
        if (free) { gx = el._target.x; gy = el._target.y; } else if (t < 0.9) { gx = lerp(r.left + r.width * 0.2, hx, ease(t / 0.9)); gy = hy + 40; } else { var p4 = [r.left + r.width * (0.35 + 0.25 * Math.sin(t * 0.8)), r.top + r.height * (0.45 + 0.22 * Math.sin(t * 1.25))]; gx = p4[0]; gy = p4[1]; }
        rad = 230; dark = t < 2.8 ? 0.97 : lerp(0.97, 0.22, ease((t - 2.8) / 1.6));
      }
      if (first) { cur.x = gx; cur.y = gy; first = false; }
      cur.x += (gx - cur.x) * 0.12; cur.y += (gy - cur.y) * 0.12;
      el.style.setProperty('--mx', (cur.x - r.left) + 'px'); el.style.setProperty('--my', (cur.y - r.top) + 'px');
      el.style.setProperty('--hx', (cur.x - hr.left) + 'px'); el.style.setProperty('--hy', (cur.y - hr.top) + 'px');
      el.style.setProperty('--r', rad.toFixed(1) + 'px'); el.style.setProperty('--dk', dark.toFixed(3));
      if (cone && mode === 'follow') {
        var ox = r.width + 60, oy = -160, tx = cur.x - r.left, ty = cur.y - r.top, dx = tx - ox, dy = ty - oy;
        var len = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
        cone.style.width = len + 'px'; cone.style.height = (rad * 2) + 'px';
        cone.style.transform = 'translate(' + ox + 'px,' + (oy - rad) + 'px) rotate(' + ang + 'deg)';
      }
      el._raf = requestAnimationFrame(frame);
    }
    el._raf = requestAnimationFrame(frame);
  }
  // demo frames on the variants page
  document.querySelectorAll('.vbox').forEach(function (box) {
    var cv = box.querySelector('.cv.demo'), btn = box.querySelector('[data-replay]');
    if (!cv) return;
    if (btn) btn.addEventListener('click', function () { play(cv); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { play(cv); } else { stopFx(cv); } }); }, { threshold: 0.5 });
      io.observe(box);
    }
  });


  /* ================= magic wand contact (engine in magic.js) ================= */
  function magicKind() {
    var k = null;
    if (document.documentElement.hasAttribute('data-preview')) { try { k = localStorage.getItem('magic'); } catch (e) {} }
    return k || document.documentElement.getAttribute('data-magic') || 'none';
  }
  function magicOpen(el, ev, force) { if (window.Magic) window.Magic.open(el, ev, force || magicKind(), openOverlay); else openOverlay(el); }
  window.__magicPoof = function (el) { if (window.Magic) window.Magic.poof(el); };
  window.__magicTry = function (kind, ev) { var c = $('#contact'); if (c) magicOpen(c, ev, kind); };
  var contact = $('#contact');
  var modals = $$('.modal-bg').filter(function (m) { return !m.classList.contains('demo'); });

  /* contact card: slight tilt + sheen with the mouse */
  $$('[data-tilt]').forEach(function (c) {
    if (matchMedia('(hover:none)').matches) return;
    c.addEventListener('mousemove', function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--rx', ((x - .5) * 10).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((.5 - y) * 8).toFixed(2) + 'deg'); c.style.setProperty('--sx', x * 100 + '%'); c.style.setProperty('--sy', y * 100 + '%'); });
    c.addEventListener('mouseleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* images can be viewed and opened large, but not saved (no right-click menu, no dragging, no long-press) */
  var noSave = function (e) { var t = e.target; if (t && (t.tagName === 'IMG' || t.tagName === 'PICTURE' || (t.closest && t.closest('picture,#lightbox .lb-img,.slide,[data-full],.pstrip,.hero')))) e.preventDefault(); };
  document.addEventListener('contextmenu', noSave);
  document.addEventListener('dragstart', function (e) { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
  var tagImgs = function () { $$('img').forEach(function (i) { i.setAttribute('draggable', 'false'); }); };
  tagImgs(); addEventListener('load', tagImgs);

  /* contact card: the raking light follows the pointer, wanders by itself on touch or when idle */
  (function () {
    var cards = $$('[data-light]'); if (!cards.length) return;
    var mx = -1, my = -1, last = 0, touch = matchMedia('(hover:none)').matches;
    addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; last = performance.now(); }, { passive: true });
    (function loop(t) {
      cards.forEach(function (c, k) {
        if (!c.offsetWidth) return;
        var r = c.getBoundingClientRect(), tx, ty, idle = touch || mx < 0 || t - last > 2500;
        if (idle) { tx = 50 + 42 * Math.sin(t / 2300 + k); ty = 40 + 34 * Math.sin(t / 1700 + k * 1.7); }
        else { tx = (mx - r.left) / r.width * 100; ty = (my - r.top) / r.height * 100; }
        tx = Math.max(-30, Math.min(130, tx)); ty = Math.max(-30, Math.min(130, ty));
        c._x = c._x == null ? tx : c._x + (tx - c._x) * .08; c._y = c._y == null ? ty : c._y + (ty - c._y) * .08;
        c.style.setProperty('--lx', c._x.toFixed(1) + '%'); c.style.setProperty('--ly', c._y.toFixed(1) + '%');
      });
      requestAnimationFrame(loop);
    })(0);
  })();
  $$('[data-contact]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); if (contact) magicOpen(contact, e, null); }); });
  $$('[data-open]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); var m = document.getElementById(b.getAttribute('data-open')); if (m) openOverlay(m); }); });
  modals.forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('glow') || e.target.closest('[data-close]')) closeOverlay(m); });
  });
  $$('[data-copy]').forEach(function (copy) {
    copy.addEventListener('click', function () {
      var t = copy.getAttribute('data-copy');
      if (copy.classList.contains('bcp')) {
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(function () {}).then(function () { copy.classList.add('ok'); setTimeout(function () { copy.classList.remove('ok'); }, 1600); });
        return;
      }
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = t; });
      setTimeout(function () { copy.textContent = 'Copy'; }, 2000);
    });
  });

  var lb = $('#lightbox'), lbImg = lb && $('img', lb), lbCap = lb && $('[data-cap]', lb), lbList = [], lbIdx = 0;
  function lbShow() { var it = lbList[lbIdx]; lbImg.src = it.src; lbImg.alt = it.alt || ''; lbCap.textContent = it.cap || ''; }
  function lightbox(list, i) { lbList = list; lbIdx = i; lbShow(); openOverlay(lb); }
  if (lb) {
    $('[data-prev]', lb).addEventListener('click', function () { lbIdx = (lbIdx + lbList.length - 1) % lbList.length; lbShow(); });
    $('[data-next]', lb).addEventListener('click', function () { lbIdx = (lbIdx + 1) % lbList.length; lbShow(); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('[data-close]')) closeOverlay(lb); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (lb && lb.classList.contains('open')) closeOverlay(lb); modals.forEach(function (m) { if (m.classList.contains('open')) closeOverlay(m); }); }
    if (lb && lb.classList.contains('open')) {
      if (e.key === 'ArrowLeft') $('[data-prev]', lb).click();
      if (e.key === 'ArrowRight') $('[data-next]', lb).click();
    }
  });

  /* ---------- hero slideshow ---------- */
  var hero = $('.hero');
  if (hero) {
    var slides = $$('.slide', hero), bars = $$('.bar', hero), cap = $('.hero-cap', hero), i = 0, timer = null;
    var show = function (k) {
      i = k;
      slides.forEach(function (s, n) { s.classList.toggle('on', n === k); });
      bars.forEach(function (b, n) { b.classList.remove('on'); b.classList.toggle('done', n < k); });
      void hero.offsetWidth;
      if (bars[k]) bars[k].classList.add('on');
      var s = slides[k];
      if (cap && s) { var a = $('.ht', cap); a.textContent = s.getAttribute('data-title'); a._split = 0; if (window.__split && document.documentElement.classList.contains('art')) window.__split(a); a.href = s.getAttribute('data-href'); $('[data-type]', cap).textContent = s.getAttribute('data-type'); var no = $('[data-no]', cap); if (no) no.textContent = (k < 9 ? '0' : '') + (k + 1) + ' / ' + (slides.length < 10 ? '0' : '') + slides.length; }
    };
    var step = function (d) { show((i + d + slides.length) % slides.length); start(); };
    $$('[data-hprev]', hero).forEach(function (b) { b.addEventListener('click', function () { step(-1); }); });
    $$('[data-hnext]', hero).forEach(function (b) { b.addEventListener('click', function () { step(1); }); });
    var tx = null, ty = 0;
    hero.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    var start = function () { clearInterval(timer); timer = setInterval(function () { show((i + 1) % slides.length); }, 5000); };
    bars.forEach(function (b, n) { b.addEventListener('click', function () { show(n); start(); }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(timer); else start(); });
    show(0); start();
  }

  /* ---------- corridor gallery ---------- */
  $$('[data-corridor]').forEach(function (root) {
    var stage = $('.stage', root), items = $$('.gp', root), capEl = $('[data-gcap]', root);
    var pos = 0, vis = [], dragX = null, dragP = 0, moved = false, wheelT = null;
    var gallery = root.getAttribute('data-corridor') === 'gallery';
    var mq = window.matchMedia('(max-width: 700px)'), flat = false, layerEl = $('.layer', root), scrollT = null;
    function setFlat() {
      flat = mq.matches; stage.classList.toggle('flat', flat);
      if (flat) { items.forEach(function (b) { b.style.cssText = '--ar:' + b.getAttribute('data-ar'); b.tabIndex = 0; }); flatCap(); }
      else { layout(); }
    }
    function flatIdx() {
      var c = layerEl.scrollLeft + layerEl.clientWidth / 2, best = 0, bd = 1e9;
      vis.forEach(function (b, k) { var m = b.offsetLeft + b.offsetWidth / 2, dd = Math.abs(m - c); if (dd < bd) { bd = dd; best = k; } });
      return best;
    }
    function flatCap() { if (capEl) capEl.innerHTML = ''; }
    function flatGo(k) { k = Math.max(0, Math.min(vis.length - 1, k)); var b = vis[k]; layerEl.scrollTo({ left: b.offsetLeft - (layerEl.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }
    layerEl.addEventListener('scroll', function () { if (!flat) return; clearTimeout(scrollT); scrollT = setTimeout(flatCap, 60); }, { passive: true });
    function visible() { vis = items.filter(function (b) { return !b.hidden; }); }
    function layout(animate) {
      if (flat) return;
      var cw = stage.clientWidth, ch = stage.clientHeight;
      var G = gallery, H = Math.min(G ? 560 : 640, ch * (G ? 0.8 : 0.82)), WALL = Math.min(G ? 700 : 780, cw * (G ? 0.5 : 0.56)), STEP = G ? 380 : 460, FZ = 80, RY = G ? 48 : 66;
      vis.forEach(function (b, k) {
        var ar = parseFloat(b.getAttribute('data-ar')) || 1.5;
        var h = Math.min(H, (cw * 0.84) / ar), w = h * ar;
        var side = k % 2 ? 1 : -1, d = k - pos, a = Math.abs(d), f = Math.max(0, 1 - a);
        var bend = d > 0 ? d * d * (G ? 8 : 30) : 0, turn = d > 0 ? d * (G ? 3 : 7) : 0;
        var narrow = G ? Math.min(Math.max(0, a - 1), 3) * WALL * 0.2 : 0;
        var x = side * (WALL - narrow - f * WALL) + bend * (1 - f);
        var z = -d * STEP - 260 + f * (260 + FZ);
        var ry = side * -(RY - f * RY) - turn * (1 - f);
        b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.marginLeft = (-w / 2) + 'px'; b.style.marginTop = (-h / 2) + 'px';
        b.style.transform = 'translateX(' + x.toFixed(1) + 'px) translateZ(' + z.toFixed(1) + 'px) rotateY(' + ry.toFixed(1) + 'deg)';
        if (G) {
          b.style.opacity = d < -1.2 ? 0 : Math.max(0, Math.min(1, 5.2 - a)).toFixed(2);
          b.style.filter = f > 0.5 ? 'none' : 'brightness(' + Math.max(0.34, 0.86 - Math.max(0, a - 1) * 0.15 - (1 - f) * 0.12 + f * 0.14).toFixed(2) + ')';
          b.style.zIndex = String(100 - Math.round(a * 10));
        } else {
          b.style.opacity = (d < -1.2 || a > 5.5) ? 0 : 1;
          b.style.filter = f > 0.5 ? 'none' : 'brightness(' + (0.3 + f * 0.6).toFixed(2) + ')';
        }
        b.tabIndex = a < 0.5 ? 0 : -1;
        b.setAttribute('aria-current', a < 0.5 ? 'true' : 'false');
      });
      var ci = Math.round(pos), cur = vis[ci];
      if (capEl && cur) { var pl = cur.getAttribute('data-place'); capEl.innerHTML = pl ? '<span>' + pl + '</span>' : ''; }
    }
    function clamp(v) { return Math.max(0, Math.min(vis.length - 1, v)); }
    function go(v) { pos = clamp(v); layout(); }
    function list() { return vis.map(function (b) { return { src: b.getAttribute('data-full'), cap: b.getAttribute('data-place'), alt: b.getAttribute('aria-label') }; }); }
    items.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = vis.indexOf(b);
        if (flat) { lightbox(list(), k); return; }
        if (moved) return;
        if (Math.round(pos) === k) lightbox(list(), k); else go(k);
      });
    });
    var prev = $('[data-gprev]', root), next = $('[data-gnext]', root);
    if (prev) prev.addEventListener('click', function () { if (flat) flatGo(flatIdx() - 1); else go(Math.round(pos) - 1); });
    if (next) next.addEventListener('click', function () { if (flat) flatGo(flatIdx() + 1); else go(Math.round(pos) + 1); });
    stage.addEventListener('pointerdown', function (e) { if (flat || e.button !== 0) return; dragX = e.clientX; dragP = pos; moved = false; });
    window.addEventListener('pointermove', function (e) {
      if (dragX === null) return;
      var dx = e.clientX - dragX;
      if (!moved && Math.abs(dx) > 6) { moved = true; stage.classList.add('drag'); }
      if (moved) { pos = clamp(dragP - dx / 240); layout(); }
    });
    window.addEventListener('pointerup', function () {
      if (dragX === null) return;
      dragX = null; stage.classList.remove('drag');
      if (moved) { go(Math.round(pos)); setTimeout(function () { moved = false; }, 0); }
    });
    stage.addEventListener('wheel', function (e) {
      if (flat || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      stage.classList.add('drag'); pos = clamp(pos + e.deltaX / 300); layout();
      clearTimeout(wheelT); wheelT = setTimeout(function () { stage.classList.remove('drag'); go(Math.round(pos)); }, 140);
    }, { passive: false });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(pos) - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(pos) + 1); }
    });
    window.addEventListener('resize', function () { if (mq.matches !== flat) setFlat(); else layout(); });
    root.corridor = { refresh: function () { visible(); pos = 0; layout(); } };
    visible(); setFlat();
  });

  /* ---------- filters (work page, photography series) ---------- */
  $$('[data-filter-group]').forEach(function (g) {
    var target = g.getAttribute('data-filter-group');
    var chips = $$('.chip', g);
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var v = c.getAttribute('data-value');
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        $$('[data-filter="' + target + '"]').forEach(function (el) { el.hidden = !(v === 'all' || el.getAttribute('data-key') === v); });
        $$('[data-filter-label="' + target + '"]').forEach(function (el) { el.textContent = v === 'all' ? 'All series' : c.textContent; });
        $$('[data-corridor]').forEach(function (r) { if (r.corridor) r.corridor.refresh(); });
      });
    });
  });


  /* ---------- photography hero: one print under the spot, the wall slides on ---------- */
  (function () {
    var sec = document.querySelector('[data-sp]'); if (!sec) return;
    var hh = (document.querySelector('.site-head') || {}).offsetHeight || 99; document.documentElement.style.setProperty('--hh', hh + 'px');
    var its = [].slice.call(sec.querySelectorAll('.xst .it')), n = its.length, prev = {}, cur = 0, timer = null, hover = false;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function openN(nn) { var b = document.querySelector('[data-index] .pgrid[data-n="' + nn + '"]'); if (b) b.click(); }
    function place(el, i, x, y, w, h, fy, op, zi, d) {
      var jump = prev[i] != null && Math.abs(prev[i] - d) > 3; prev[i] = d;
      if (jump) { el.style.transition = 'none'; requestAnimationFrame(function () { el.style.transition = ''; }); }
      el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.opacity = op; el.style.zIndex = zi;
      el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; el.style.setProperty('--g', Math.max(8, 2 * (fy - (y + h))) + 'px');
    }
    function render() {
      var VW = sec.clientWidth, VH = sec.clientHeight, fy = VH * .74, cy = VH * .42, mob = VW < 700;
      var h0 = function (ar) { return Math.min(VH * (mob ? .5 : .58), VW * (mob ? .86 : .56) / ar, 620); };
      var a0 = parseFloat(its[cur].style.getPropertyValue('--ar')), w0 = h0(a0) * a0, gap = Math.max(VW * .14, 120);
      for (var s = -1; s <= 1; s += 2) {
        var x = w0 / 2;
        for (var k = 1; k <= 3; k++) {
          var i = ((cur + s * k) % n + n) % n, el = its[i], ar = parseFloat(el.style.getPropertyValue('--ar')), h = h0(ar), w = h * ar;
          x += gap + w / 2; place(el, i, VW / 2 + s * x - w / 2, cy - h / 2, w, h, fy, k <= 2 ? 1 : 0, 10 - k, s * k); x += w / 2;
        }
      }
      place(its[cur], cur, VW / 2 - w0 / 2, cy - h0(a0) / 2, w0, h0(a0), fy, 1, 20, 0);
      its.forEach(function (el, i) { var d = Math.abs(i - cur); d = Math.min(d, n - d); if (d > 3) { el.style.opacity = 0; el.style.zIndex = 1; } el.classList.toggle('on', i === cur); });
    }
    function go(k) { cur = ((k % n) + n) % n; render(); restart(); }
    function restart() { clearInterval(timer); if (!reduce) timer = setInterval(function () { if (!hover && !document.hidden) go(cur + 1); }, 6500); }
    sec.addEventListener('mouseenter', function () { hover = true; }); sec.addEventListener('mouseleave', function () { hover = false; });
    sec.querySelector('[data-prev]').addEventListener('click', function () { go(cur - 1); });
    sec.querySelector('[data-next]').addEventListener('click', function () { go(cur + 1); });
    addEventListener('keydown', function (e) { if (document.body.classList.contains('noscroll')) return; var r = sec.getBoundingClientRect(); if (r.bottom < 100 || r.top > innerHeight * .5) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
    var x0 = null, sw = false;
    sec.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    sec.addEventListener('pointerup', function (e) { if (x0 == null) return; var dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) { sw = true; go(cur + (dx < 0 ? 1 : -1)); setTimeout(function () { sw = false; }, 50); } });
    sec.addEventListener('click', function (e) {
      if (sw || e.target.closest('.mh-foot')) return;
      var b = e.target.closest('.it');
      if (b) { var i = +b.getAttribute('data-i'); return i === cur ? openN(b.getAttribute('data-n')) : go(i); }
      go(cur + (e.clientX > innerWidth / 2 ? 1 : -1));
    });
    addEventListener('resize', render); render(); restart();
  })();
  /* ---------- photo index → lightbox ---------- */
  $$('[data-index]').forEach(function (grid) {
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.pgrid'); if (!b) return;
      var vis = $$('.pgrid', grid).filter(function (x) { return !x.hidden; });
      lightbox(vis.map(function (x) { return { src: x.getAttribute('data-full'), cap: x.getAttribute('data-place') }; }), vis.indexOf(b));
    });
  });

  /* ---------- project stills → lightbox ---------- */
  var stills = $$('.st');
  stills.forEach(function (b, k) {
    b.addEventListener('click', function () {
      lightbox(stills.map(function (x) { return { src: x.getAttribute('data-full'), cap: x.getAttribute('data-cap') }; }), k);
    });
  });

  /* ---------- video (Vimeo / YouTube): load the player only on click ---------- */
  $$('[data-video]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-video'), f = document.createElement('iframe');
      f.src = v.indexOf('yt:') === 0
        ? 'https://www.youtube-nocookie.com/embed/' + v.slice(3) + '?autoplay=1&rel=0&playsinline=1'
        : 'https://player.vimeo.com/video/' + v + (v.indexOf('?') < 0 ? '?' : '&') + 'autoplay=1&dnt=1';
      f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; f.allowFullscreen = true; f.title = b.getAttribute('aria-label');
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      var wrap = b.parentNode; wrap.removeChild(b); wrap.appendChild(f);
    });
  });

  /* ---------- BTS: lightbox groups + on-set crossfade ---------- */
  $$('[data-lb-group]').forEach(function (g) {
    var btns = $$('[data-full]', g).filter(function (b) { return !b.hasAttribute('aria-hidden'); });
    var list = btns.map(function (b) { var c = b.getAttribute('data-cap'); return { src: b.getAttribute('data-full'), cap: c == null ? 'On set' : c, alt: b.getAttribute('aria-label') }; });
    $$('[data-full]', g).forEach(function (b, k) { b.addEventListener('click', function (e) { if (g._dragged) { e.preventDefault(); return; } lightbox(list, k % list.length); }); });
  });
  $$('[data-onset]').forEach(function (o) {
    var fr = $$('.fr', o), k = 0, grp = o.parentNode.querySelector('[data-lb-group]');
    if (fr.length > 1 && !reduce) setInterval(function () { fr[k].classList.remove('on'); k = (k + 1) % fr.length; fr[k].classList.add('on'); }, 3200);
    o.addEventListener('click', function () { var b = grp && grp.querySelectorAll('[data-full]')[k]; if (b) b.click(); });
  });

  /* ---------- endless BTS strip ---------- */
  $$('[data-loop]').forEach(function (s) {
    var setW = 0;
    function measure() { setW = s.scrollWidth / 3; }
    function wrap() { if (!setW) return; if (s.scrollLeft < setW * 0.5) s.scrollLeft += setW; else if (s.scrollLeft > setW * 1.5) s.scrollLeft -= setW; }
    function init() { measure(); s.scrollLeft = setW; }
    window.addEventListener('load', init); window.addEventListener('resize', function () { var r = setW ? (s.scrollLeft % setW) / setW : 0; measure(); s.scrollLeft = setW + r * setW; });
    init();
    s.addEventListener('scroll', wrap, { passive: true });
    var dx = null, sl = 0, last = 0, vel = 0, raf = null;
    s.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; dx = e.clientX; sl = s.scrollLeft; last = e.clientX; vel = 0; s.classList.add('drag'); cancelAnimationFrame(raf); });
    window.addEventListener('pointermove', function (e) { if (dx === null) return; s.scrollLeft = sl - (e.clientX - dx); vel = e.clientX - last; last = e.clientX; wrap(); if (s.scrollLeft !== sl - (e.clientX - dx)) { sl = s.scrollLeft + (e.clientX - dx); } });
    window.addEventListener('pointerup', function () { if (dx === null) return; dx = null; s.classList.remove('drag');
      (function glide() { if (Math.abs(vel) < 0.4) return; s.scrollLeft -= vel; vel *= 0.94; wrap(); raf = requestAnimationFrame(glide); })(); });
  });

  /* ---------- preview: font + art switcher ---------- */
  var FT = 10, root = document.documentElement;
  function setFont(k) { for (var i = 1; i <= FT; i++) root.classList.remove('ft-' + i); if (+k) root.classList.add('ft-' + k); try { localStorage.setItem('ft', k); } catch (e) {} mark(); }
  function curFont() { for (var i = 1; i <= FT; i++) if (root.classList.contains('ft-' + i)) return i; return 0; }
  function mark() { var c = curFont(); $$('.fswitch [data-ft]').forEach(function (a) { a.toggleAttribute('aria-current', +a.getAttribute('data-ft') === c); }); var st = $('[data-artstate]'); if (st) st.textContent = root.classList.contains('art') ? 'on' : 'off'; }
  $$('[data-ft]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); setFont(a.getAttribute('data-ft')); }); });
  var fsw = $('[data-fswitch]');
  if (fsw) {
    $('[data-ftoggle]', fsw).addEventListener('click', function () { fsw.classList.toggle('open'); });
    var art = $('[data-art]', fsw);
    if (art) art.addEventListener('click', function (e) { e.preventDefault(); root.classList.toggle('art'); try { localStorage.setItem('art', root.classList.contains('art') ? '1' : '0'); } catch (x) {} mark(); if (window.__art) window.__art(); });
    mark();
  }

  /* ---------- creative contact designs ---------- */
  $$('[data-today]').forEach(function (d) { var t = new Date(); d.textContent = ('0' + t.getDate()).slice(-2) + '.' + ('0' + (t.getMonth() + 1)).slice(-2) + '.' + t.getFullYear(); });
  $$('.gelbox').forEach(function (box) {
    $$('.gel', box).forEach(function (g) {
      var on = function () { box.style.setProperty('--glow', g.style.getPropertyValue('--c')); box.classList.add('lit'); };
      g.addEventListener('mouseenter', on); g.addEventListener('focus', on);
      g.addEventListener('mouseleave', function () { box.classList.remove('lit'); });
    });
  });
  $$('.desk').forEach(function (desk) {
    var name = $('[data-chname]', desk), out = $('[data-readout]', desk), cp = $('.lcd .copy', desk), chans = $$('.chn', desk);
    function leds(ch, n) { $$('.leds i', ch).forEach(function (l, i) { l.style.setProperty('--led', i < n ? getComputedStyle(l).getPropertyValue('--on') : ''); l.style.boxShadow = i < n ? '0 0 6px ' + getComputedStyle(l).getPropertyValue('--on') : ''; }); }
    function sel(ch) {
      chans.forEach(function (c) { c.classList.toggle('on', c === ch); leds(c, c === ch ? 9 : 3); });
      name.textContent = ch.getAttribute('data-ch'); out.textContent = ch.getAttribute('data-read');
      if (cp) cp.setAttribute('data-copy', ch.getAttribute('data-read'));
    }
    chans.forEach(function (c) { c.addEventListener('mouseenter', function () { sel(c); }); c.addEventListener('focus', function () { sel(c); }); });
    chans.forEach(function (c) { leds(c, 3); });
  });
  $$('.cv-lamp').forEach(function (cv) {
    var lamps = $$('.lamp', cv);
    new MutationObserver(function () {
      lamps.forEach(function (l) { l.classList.remove('lit'); });
      if (cv.classList.contains('play')) lamps.forEach(function (l, i) { setTimeout(function () { l.classList.add('lit'); }, 900 + i * 280); });
    }).observe(cv, { attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- artistic layer (only when html.art) ---------- */
  (function () {
    var root = document.documentElement, fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    var lc, dot, io, started = false;
    function splitTitle(t) { if (!t || t._split) return; t._split = 1; var s = t.textContent, k = 0; t.setAttribute('aria-label', s); t.innerHTML = s.split(/(\s+)/).map(function (w) { if (/^\s+$/.test(w)) return w; return '<span style="display:inline-block;white-space:nowrap" aria-hidden="true">' + w.split('').map(function (c) { return '<span class="ch" style="--k:' + (k++) + '">' + c + '</span>'; }).join('') + '</span>'; }).join(''); }
    function start() {
      if (started) return; started = true;
      if (fine && !reduce) {
        lc = document.createElement('div'); lc.className = 'lightc'; dot = document.createElement('div'); dot.className = 'cdot';
        document.body.appendChild(lc); document.body.appendChild(dot);
        var x = innerWidth / 2, y = innerHeight / 2, lx = x, ly = y;
        addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; lc.classList.add('on'); dot.classList.add('on'); var t = e.target.closest && e.target.closest('a,button,.card'); dot.classList.toggle('big', !!t); }, { passive: true });
        document.addEventListener('mouseleave', function () { lc.classList.remove('on'); dot.classList.remove('on'); });
        (function loop() { lx += (x - lx) * .12; ly += (y - ly) * .12; lc.style.transform = 'translate(' + lx + 'px,' + ly + 'px)'; dot.style.transform = 'translate(' + x + 'px,' + y + 'px)'; requestAnimationFrame(loop); })();
      }
      $$('.hero-cap .ht').forEach(splitTitle);
      var obs = $$('.card, .p-gal figure, .p-gal picture, .ph-grid > *, .about-grid > *, .credits, .next');
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
        obs.forEach(function (el, i) { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('rv'); el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); } });
      }
    }
    window.__split = splitTitle;
    window.__art = function () { if (root.classList.contains('art')) start(); };
    window.__art();
  })();

  /* ---------- photo order tool ---------- */
  $$('[data-potool]').forEach(function (tool) {
    var KEY = tool.getAttribute('data-key') || 'photoOrder', LABEL = tool.getAttribute('data-label') || 'PHOTO ORDER';
    var list = $('[data-po-list]', tool), status = $('[data-po-status]', tool), HOME = +tool.getAttribute('data-home') || 15;
    var items = function () { return $$('.po', list); };
    var st = null; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (st) {
      var by = {}; items().forEach(function (e) { by[e.getAttribute('data-n')] = e; });
      st.order.forEach(function (n) { if (by[n]) list.appendChild(by[n]); });
      items().forEach(function (e) { e.classList.toggle('hid', st.hidden.indexOf(e.getAttribute('data-n')) >= 0); });
    } else items().forEach(function (e) { e.classList.toggle('hid', e.hasAttribute('data-hid')); });
    function number() {
      var k = 0;
      items().forEach(function (e) {
        var hid = e.classList.contains('hid'); if (!hid) k++;
        $('.po-no', e).textContent = hid ? '–' : k;
        e.classList.toggle('home', !hid && k <= HOME);
        $('.po-eye', e).textContent = hid ? 'Show' : 'Hide';
      });
    }
    function data() {
      var o = items().map(function (e) { return e.getAttribute('data-n'); });
      var h = items().filter(function (e) { return e.classList.contains('hid'); }).map(function (e) { return e.getAttribute('data-n'); });
      return { order: o, hidden: h };
    }
    function save(msg) { try { localStorage.setItem(KEY, JSON.stringify(data())); } catch (e) {} number(); if (msg) say(msg); }
    var sayT; function say(m) { status.textContent = m; clearTimeout(sayT); sayT = setTimeout(function () { status.textContent = ''; }, 2600); }
    number();
    function flip(fn) {
      var its = items(), r0 = its.map(function (e) { return e.getBoundingClientRect(); });
      fn();
      its.forEach(function (e, i) {
        if (e === drag) return;
        var r1 = e.getBoundingClientRect(), dx = r0[i].left - r1.left, dy = r0[i].top - r1.top;
        if (!dx && !dy) return;
        e.style.transition = 'none'; e.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        requestAnimationFrame(function () { e.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)'; e.style.transform = ''; });
      });
    }
    list.addEventListener('click', function (e) {
      var it = e.target.closest('.po'); if (!it) return;
      if (e.target.closest('.po-eye')) { it.classList.toggle('hid'); save(it.classList.contains('hid') ? 'Hidden' : 'Shown again'); }
      if (e.target.closest('.po-top')) { flip(function () { list.insertBefore(it, list.firstChild); }); save('Moved to first place'); }
    });
    $('[data-po-reset]', tool).addEventListener('click', function () { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); });
    $('[data-po-copy]', tool).addEventListener('click', function () {
      var d = data(), vis = d.order.filter(function (n) { return d.hidden.indexOf(n) < 0; });
      var txt = LABEL + ': ' + vis.join(',') + (d.hidden.length ? ' | HIDDEN: ' + d.hidden.join(',') : '');
      var done = function () { say('Copied — paste it into the chat with Claude'); };
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(done, function () { window.prompt('Copy this and send it to Claude:', txt); });
    });
    /* drag & drop — mouse: grab directly; touch: hold, then drag */
    var drag = null, ghost = null, offX = 0, offY = 0, lx = 0, ly = 0, timer = null, sx = 0, sy = 0, raf = null;
    function start(it, x, y) {
      drag = it; var r = it.getBoundingClientRect();
      offX = x - r.left; offY = y - r.top;
      ghost = it.cloneNode(true); ghost.classList.add('ghost'); ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
      document.body.appendChild(ghost); it.classList.add('ph'); tool.classList.add('dragging');
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
      move(x, y); loop();
    }
    function move(x, y) {
      lx = x; ly = y; if (!drag) return;
      ghost.style.transform = 'translate(' + (x - offX) + 'px,' + (y - offY) + 'px) rotate(-2deg) scale(1.05)';
      var el = document.elementFromPoint(x, y), t = el && el.closest && el.closest('.po');
      if (t && t !== drag && list.contains(t)) {
        var r = t.getBoundingClientRect(), after = x > r.left + r.width / 2;
        var ref = after ? t.nextSibling : t;
        if (ref !== drag && ref !== drag.nextSibling) flip(function () { list.insertBefore(drag, ref); });
      }
    }
    function loop() { if (!drag) return; var m = 90; if (ly < m) scrollBy(0, -Math.ceil((m - ly) / 6)); else if (ly > innerHeight - m) scrollBy(0, Math.ceil((ly - innerHeight + m) / 6)); raf = requestAnimationFrame(loop); }
    function end() {
      clearTimeout(timer); timer = null;
      if (!drag) return;
      cancelAnimationFrame(raf); ghost.remove(); ghost = null; drag.classList.remove('ph'); tool.classList.remove('dragging'); drag = null;
      save('Saved');
    }
    list.addEventListener('mousedown', function (e) {
      var it = e.target.closest('.po'); if (!it || e.button || e.target.closest('button')) return;
      e.preventDefault(); sx = e.clientX; sy = e.clientY;
      var mm = function (ev) { if (!drag && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 4) start(it, ev.clientX, ev.clientY); else move(ev.clientX, ev.clientY); };
      var mu = function () { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); end(); };
      addEventListener('mousemove', mm); addEventListener('mouseup', mu);
    });
    list.addEventListener('touchstart', function (e) {
      var it = e.target.closest('.po'); if (!it || e.target.closest('button') || e.touches.length > 1) return;
      var t = e.touches[0]; sx = t.clientX; sy = t.clientY;
      timer = setTimeout(function () { timer = null; start(it, sx, sy); }, 260);
    }, { passive: true });
    list.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (drag) { e.preventDefault(); move(t.clientX, t.clientY); }
      else if (timer && Math.abs(t.clientX - sx) + Math.abs(t.clientY - sy) > 8) { clearTimeout(timer); timer = null; }
    }, { passive: false });
    list.addEventListener('touchend', end); list.addEventListener('touchcancel', end);
    list.addEventListener('contextmenu', function (e) { if (e.target.closest('.po')) e.preventDefault(); });
  });

  /* ---------- preview: magic chooser + project font ---------- */
  var MNAMES = { 'p-sweep': 'Spot sweep', 'p-pan': 'Moving head', 'p-bar': 'Light bar', 'p-follow': 'Flashlight', 'p-rows': 'Row spot', 's-glow': 'Sparkle + glow', 's-surface': 'Sparkle + top light', 's-spot': 'Sparkle + spot', 's-rim': 'Sparkle + rim', glow: 'Backlight', ring: 'Halo', tube: 'Under-glow', neon: 'Neon edge', sun: 'Sunset', spark: 'Sparkle', paint: 'Light painting', hmi: 'HMI strike', haze: 'Haze & HMI', rgb: 'RGB painting', kelvin: 'Kelvin painting', sign: 'Light signature', doors: 'Barn doors', bounce: 'Bounce', gobo: 'Window gobo', storm: 'Lightning FX', bulb: 'Practical', none: 'Off' };
  function markMagic() { var k = magicKind(); $$('[data-magicstate]').forEach(function (e) { e.textContent = MNAMES[k] || k; }); $$('[data-usemagic]').forEach(function (b) { var on = b.getAttribute('data-usemagic') === k; b.classList.toggle('ghost', !on); b.textContent = on ? 'On the site ✓' : 'Use on site'; }); }
  $$('[data-try]').forEach(function (b) { b.addEventListener('click', function (e) { window.__magicTry(b.getAttribute('data-try'), e); }); });
  $$('[data-usemagic]').forEach(function (b) { b.addEventListener('click', function () { try { localStorage.setItem('magic', b.getAttribute('data-usemagic')); } catch (e) {} markMagic(); }); });
  markMagic();
  function markPf() { var b2 = document.documentElement.classList.contains('pf-b'); $$('[data-pf]').forEach(function (a) { a.toggleAttribute('aria-current', (a.getAttribute('data-pf') === 'b') === b2); }); }
  $$('[data-pf]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var b2 = a.getAttribute('data-pf') === 'b'; document.documentElement.classList.toggle('pf-b', b2); try { localStorage.setItem('pf', b2 ? 'b' : 'a'); } catch (x) {} markPf(); }); });
  markPf();

  /* ---------- header follows on scroll ---------- */
  var head = $('.site-head');
  if (head) { var onS = function () { head.classList.toggle('scrolled', (window.scrollY || 0) > 24); }; addEventListener('scroll', onS, { passive: true }); onS(); }

  /* ---------- drag-scroll photo strips (mouse); touch scrolls natively ---------- */
  $$('[data-drag]').forEach(function (s) {
    var down = false, x0 = 0, l0 = 0, moved = 0;
    s.addEventListener('mousedown', function (e) { if (e.button) return; down = true; moved = 0; s._dragged = false; x0 = e.pageX; l0 = s.scrollLeft; s.classList.add('grab'); e.preventDefault(); });
    addEventListener('mousemove', function (e) { if (!down) return; var dx = e.pageX - x0; moved = Math.max(moved, Math.abs(dx)); if (moved > 5) s._dragged = true; s.scrollLeft = l0 - dx; });
    addEventListener('mouseup', function () { if (!down) return; down = false; s.classList.remove('grab'); setTimeout(function () { s._dragged = false; }, 0); });
  });

  /* ---------- stills order: project picker + copy all ---------- */
  var pick = $('[data-so-pick]');
  if (pick) {
    var show = function (slug) { $$('.potool.so').forEach(function (t) { t.hidden = t.getAttribute('data-slug') !== slug; }); try { localStorage.setItem('soPick', slug); } catch (e) {} };
    var last = null; try { last = localStorage.getItem('soPick'); } catch (e) {}
    var q = (location.search.match(/[?&]p=([^&]+)/) || [])[1];
    if (q) last = decodeURIComponent(q);
    if (last && $('.potool.so[data-slug="' + last + '"]')) pick.value = last;
    show(pick.value); pick.addEventListener('change', function () { show(pick.value); });
    $('[data-so-all]').addEventListener('click', function () {
      var out = [];
      $$('.potool.so').forEach(function (t) {
        var d = null; try { d = JSON.parse(localStorage.getItem(t.getAttribute('data-key')) || 'null'); } catch (e) {}
        if (!d) return;
        var vis = d.order.filter(function (n) { return d.hidden.indexOf(n) < 0; });
        out.push(t.getAttribute('data-label') + ': ' + vis.join(',') + (d.hidden.length ? ' | HIDDEN: ' + d.hidden.join(',') : ''));
      });
      var txt = out.length ? out.join('\n') : 'STILLS: no changes';
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { var b = $('[data-so-all]'); var o = b.textContent; b.textContent = out.length ? 'Copied ' + out.length + ' project' + (out.length > 1 ? 's' : '') + ' ✓' : 'Nothing changed yet'; setTimeout(function () { b.textContent = o; }, 2200); }, function () { window.prompt('Copy this and send it to Claude:', txt); });
    });
  }
})();
