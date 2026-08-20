/* AINL — router, keyboard, theme, tooltips. Everything user-facing is wired here. */
(function (w, d) {
  'use strict';

  var S = w.Store;
  var VIEWS = ['canvas', 'list', 'spec', 'data'];
  var RAILED = { canvas: 1, list: 1 };
  var current = 'canvas';
  var tipEl, tipTimer;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── Routing ───────────────────────────────────────────────────────────── */
  function show(view) {
    current = view;
    VIEWS.forEach(function (v) {
      var panel = d.getElementById('panel-' + v);
      var tab = d.getElementById('tab-' + v);
      var on = v === view;
      panel.classList.toggle('is-active', on);
      panel.hidden = !on;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    d.getElementById('shell').classList.toggle('no-rail', !RAILED[view]);

    if (view === 'canvas') requestAnimationFrame(function () { w.ViewCanvas.refit(); });
    if (view === 'list') w.ViewList.build();
    if (view === 'spec') { w.ViewSpec.build(); buildToc(); }
    if (view === 'data') w.ViewData.build();
  }

  function go(view, opts) {
    if (VIEWS.indexOf(view) === -1) view = 'canvas';
    S.state.view = view;
    show(view);
    if (!(opts && opts.silent)) S.pushURL(false);
  }

  /* A category link means "show me where this lives" — on the canvas that is a
   * fly-to; in the list it is a scroll. */
  function focusCat(subId) {
    if (current === 'list') { w.ViewList.focusCat(subId); return; }
    go('canvas', { silent: true });
    requestAnimationFrame(function () { w.ViewCanvas.focusCat(subId); });
  }

  /* ── Tooltip ───────────────────────────────────────────────────────────── */
  function tipShow(html, x, y) {
    tipEl.innerHTML = html;
    tipEl.hidden = false;
    var r = tipEl.getBoundingClientRect();
    tipEl.style.left = Math.min(Math.max(8, x - r.width / 2), w.innerWidth - r.width - 8) + 'px';
    var top = y - r.height - 12;
    tipEl.style.top = (top < 8 ? y + 22 : top) + 'px';
    requestAnimationFrame(function () { tipEl.classList.add('is-open'); });
  }
  function tipHide() {
    clearTimeout(tipTimer);
    tipEl.classList.remove('is-open');
    tipTimer = setTimeout(function () { tipEl.hidden = true; }, 140);
  }

  function wireTips(root, sel) {
    root.addEventListener('mouseover', function (e) {
      var n = e.target.closest(sel);
      if (!n) return;
      var it = S.byId[n.dataset.id];
      if (!it) return;
      var r = n.getBoundingClientRect();
      clearTimeout(tipTimer);
      tipTimer = setTimeout(function () {
        tipShow('<b>' + esc(it.name) + '</b>' +
                '<em>' + esc(it.subName) + (it.org ? ' · ' + esc(it.org) : '') + '</em><br>' +
                esc(it.description), r.left + r.width / 2, r.top);
      }, 240);
    });
    root.addEventListener('mouseout', function (e) { if (e.target.closest(sel)) tipHide(); });
  }

  /* ── Spec table of contents ────────────────────────────────────────────── */
  var tocBuilt = false;
  function buildToc() {
    if (tocBuilt) return;
    tocBuilt = true;
    var doc = d.getElementById('doc'), toc = d.getElementById('docToc');
    var heads = doc.querySelectorAll('h2[id], h3[id]');
    Array.prototype.forEach.call(heads, function (h) {
      var a = d.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent.replace('#', '').trim();
      if (h.tagName === 'H3') a.className = 'lvl2';
      a.addEventListener('click', function (ev) { ev.preventDefault(); h.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      toc.appendChild(a);
      h.insertAdjacentHTML('beforeend', ' <a class="anchor" href="#' + h.id + '" aria-label="Link to section">#</a>');
    });
    if ('IntersectionObserver' in w) {
      var links = {};
      Array.prototype.forEach.call(toc.querySelectorAll('a'), function (a) { links[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          Array.prototype.forEach.call(toc.querySelectorAll('a'), function (a) { a.classList.remove('is-current'); });
          if (links[en.target.id]) links[en.target.id].classList.add('is-current');
        });
      }, { rootMargin: '-70px 0px -75% 0px' });
      Array.prototype.forEach.call(heads, function (h) { io.observe(h); });
    }
  }

  /* ── Theme ─────────────────────────────────────────────────────────────── */
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem('ainl-theme'); } catch (e) {}
    if (!saved) saved = w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    d.documentElement.setAttribute('data-theme', saved);
    d.getElementById('themeBtn').addEventListener('click', function () {
      var next = d.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      d.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('ainl-theme', next); } catch (e) {}
    });
  }

  /* ── Intro chips ───────────────────────────────────────────────────────── */
  function buildIntro() {
    var meta = d.getElementById('introMeta');
    var oss = S.items.filter(function (i) { return ['open-source', 'open-weights'].indexOf(i.ai.openness) !== -1; }).length;
    var logos = S.items.filter(function (i) { return !!i.logo; }).length;
    [[S.items.length, 'projects'], [S.layers.length, 'layers'], [Object.keys(S.subById).length, 'categories'],
     [Math.round(oss / S.items.length * 100) + '%', 'openly licensed'],
     [Math.round(logos / S.items.length * 100) + '%', 'with real logos']
    ].forEach(function (p) {
      var c = d.createElement('span');
      c.className = 'chip';
      c.innerHTML = '<b style="color:var(--ink);font-weight:660">' + p[0] + '</b> ' + p[1];
      meta.appendChild(c);
    });
    d.getElementById('q').placeholder = 'Search ' + S.items.length + ' projects…';
    d.getElementById('brandVersion').textContent = 'AINL v' + S.taxonomy.version + ' · ' + S.taxonomy.updated;
  }

  /* ── Boot ──────────────────────────────────────────────────────────────── */
  function boot() {
    tipEl = d.getElementById('tip');
    initTheme();
    w.SearchIndex.build(S.items);

    w.Rail.init();
    w.ViewCanvas.init();
    w.Minimap.init();
    w.Overlay.init();
    w.ViewList.init();
    w.Detail.init();
    w.ViewSpec.build();
    buildIntro();

    wireTips(d.getElementById('cvCanvas'), '.tl');
    wireTips(d.getElementById('list'), '.row');

    /* A facet change and the protocol overlay are two answers to the same
     * question; never let both be on at once. */
    S.on(function () {
      if (w.Overlay.isOn() && S.activeCount() > 0) w.Overlay.clear({ silent: true });
    });

    var qEl = d.getElementById('q'), qTimer;
    qEl.addEventListener('input', function () {
      clearTimeout(qTimer);
      qTimer = setTimeout(function () {
        S.setQuery(qEl.value);
        if (current !== 'canvas' && current !== 'list') go('canvas');
      }, 110);
    });

    d.querySelector('.tabs').addEventListener('click', function (e) {
      var t = e.target.closest('.tab');
      if (t) go(t.dataset.view);
    });

    d.getElementById('clearBtn').addEventListener('click', function () { S.clear(); qEl.value = ''; });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-clear]')) { S.clear(); qEl.value = ''; }
    });

    var rail = d.getElementById('rail'), railBtn = d.getElementById('railToggle');
    railBtn.addEventListener('click', function () {
      var open = rail.classList.toggle('is-open');
      railBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    d.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(d.activeElement.tagName);
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/' && !typing) { e.preventDefault(); qEl.focus(); qEl.select(); return; }
      if (e.key === 'Escape') {
        if (w.Detail.isOpen()) { w.Detail.close(); return; }
        if (w.Overlay.isOn()) { w.Overlay.clear(); return; }
        if (rail.classList.contains('is-open')) { rail.classList.remove('is-open'); railBtn.setAttribute('aria-expanded', 'false'); return; }
        if (qEl.value) { qEl.value = ''; S.setQuery(''); qEl.blur(); }
        return;
      }
      if (typing) return;

      if (/^[1-4]$/.test(e.key)) { e.preventDefault(); go(VIEWS[+e.key - 1]); return; }

      if (current === 'canvas') {
        var vp = w.ViewCanvas.viewport();
        var r = vp.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        if (e.key === '0') { e.preventDefault(); w.ViewCanvas.fit(); }
        else if (e.key === '+' || e.key === '=') { e.preventDefault(); w.ViewCanvas.zoomAt(cx, cy, 1.35); }
        else if (e.key === '-' || e.key === '_') { e.preventDefault(); w.ViewCanvas.zoomAt(cx, cy, 1 / 1.35); }
      }
    });

    w.addEventListener('scroll', tipHide, { passive: true });

    /* The URL is the source of truth on load and on every history navigation. */
    function sync(isPop) {
      var wasItem = w.Detail.current();
      S.fromHash();
      qEl.value = S.state.q;
      show(S.state.view);
      S.emit();
      if (S.state.item) {
        if (S.state.item !== wasItem) w.Detail.open(S.state.item, { silent: true });
      } else if (wasItem) {
        w.Detail.close({ silent: true });
      }
      if (isPop && S.state.view === 'spec') { w.ViewSpec.build(); buildToc(); }
    }

    w.addEventListener('popstate', function () { sync(true); });
    /* A hash typed or pasted into an already-open page fires hashchange, not
     * popstate. Ignore the ones we caused ourselves. */
    w.addEventListener('hashchange', function () { if (!S.isSuppressed()) sync(true); });
    sync(false);
  }

  w.App = { go: go, focusCat: focusCat, tipHide: tipHide };

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
