(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- overlays (contact + lightbox) ---------- */
  var lastFocus = null;
  function openOverlay(el) { lastFocus = document.activeElement; el.classList.add('open'); document.body.classList.add('noscroll'); var f = el.querySelector('button, a'); if (f) f.focus(); }
  function closeOverlay(el) { el.classList.remove('open'); document.body.classList.remove('noscroll'); if (lastFocus) lastFocus.focus(); }

  var contact = $('#contact');
  if (contact) {
    $$('[data-contact]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openOverlay(contact); }); });
    contact.addEventListener('click', function (e) { if (e.target === contact || e.target.closest('[data-close]')) closeOverlay(contact); });
    var copy = $('[data-copy]', contact);
    if (copy) copy.addEventListener('click', function () {
      var t = copy.getAttribute('data-copy');
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = t; });
      setTimeout(function () { copy.textContent = 'Copy'; }, 2000);
    });
  }

  var lb = $('#lightbox'), lbImg = lb && $('img', lb), lbCap = lb && $('[data-cap]', lb), lbList = [], lbIdx = 0;
  function lbShow() { var it = lbList[lbIdx]; lbImg.src = it.src; lbImg.alt = it.alt || ''; var c = lbList.length > 1 ? (lbIdx + 1) + ' / ' + lbList.length : ''; lbCap.textContent = it.cap ? it.cap + (c ? ' — ' + c : '') : c; }
  function lightbox(list, i) { lbList = list; lbIdx = i; lbShow(); openOverlay(lb); }
  if (lb) {
    $('[data-prev]', lb).addEventListener('click', function () { lbIdx = (lbIdx + lbList.length - 1) % lbList.length; lbShow(); });
    $('[data-next]', lb).addEventListener('click', function () { lbIdx = (lbIdx + 1) % lbList.length; lbShow(); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('[data-close]')) closeOverlay(lb); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (lb && lb.classList.contains('open')) closeOverlay(lb); if (contact && contact.classList.contains('open')) closeOverlay(contact); }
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
      if (cap && s) { var a = $('a', cap); a.textContent = s.getAttribute('data-title'); a.href = s.getAttribute('data-href'); $('[data-type]', cap).textContent = ' — ' + s.getAttribute('data-type') + ', ' + (s.getAttribute('data-role') || 'Gaffer'); $('[data-no]', cap).textContent = (k < 9 ? '0' : '') + (k + 1) + ' / ' + (slides.length < 10 ? '0' : '') + slides.length; }
    };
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
    function visible() { vis = items.filter(function (b) { return !b.hidden; }); }
    function layout(animate) {
      var cw = stage.clientWidth, ch = stage.clientHeight;
      var G = gallery, H = Math.min(G ? 520 : 540, ch * (G ? 0.66 : 0.72)), WALL = Math.min(G ? 700 : 780, cw * (G ? 0.5 : 0.56)), STEP = G ? 380 : 460, FZ = 80, RY = G ? 48 : 66;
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
      if (capEl && cur) { var pl = cur.getAttribute('data-place'); capEl.innerHTML = (pl ? '<span>' + pl + '</span><span class="muted"> — ' : '<span class="muted">') + (ci + 1) + ' / ' + vis.length + '</span>'; }
    }
    function clamp(v) { return Math.max(0, Math.min(vis.length - 1, v)); }
    function go(v) { pos = clamp(v); layout(); }
    function list() { return vis.map(function (b) { return { src: b.getAttribute('data-full'), cap: b.getAttribute('data-place'), alt: b.getAttribute('aria-label') }; }); }
    items.forEach(function (b) {
      b.addEventListener('click', function () {
        if (moved) return;
        var k = vis.indexOf(b);
        if (Math.round(pos) === k) lightbox(list(), k); else go(k);
      });
    });
    var prev = $('[data-gprev]', root), next = $('[data-gnext]', root);
    if (prev) prev.addEventListener('click', function () { go(Math.round(pos) - 1); });
    if (next) next.addEventListener('click', function () { go(Math.round(pos) + 1); });
    stage.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; dragX = e.clientX; dragP = pos; moved = false; });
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
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      stage.classList.add('drag'); pos = clamp(pos + e.deltaX / 300); layout();
      clearTimeout(wheelT); wheelT = setTimeout(function () { stage.classList.remove('drag'); go(Math.round(pos)); }, 140);
    }, { passive: false });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(pos) - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(pos) + 1); }
    });
    window.addEventListener('resize', function () { layout(); });
    root.corridor = { refresh: function () { visible(); pos = 0; layout(); } };
    visible(); layout();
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

  /* ---------- vimeo: load the player only on click ---------- */
  $$('[data-vimeo]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-vimeo');
      var f = document.createElement('iframe');
      f.src = 'https://player.vimeo.com/video/' + id + '?autoplay=1&dnt=1';
      f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = b.getAttribute('aria-label');
      var wrap = b.parentNode; wrap.removeChild(b); wrap.appendChild(f);
    });
  });
})();
