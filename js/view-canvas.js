/* AINL — the strata canvas: build, pan, zoom, semantic level-of-detail.
 *
 * L0 sits at the bottom and L10 at the top, so the poster reads as the stack and
 * dependency flows upward. Zoom is one transform on one node; level-of-detail
 * only toggles visibility, never geometry, so the map never reflows under the
 * cursor mid-gesture. */
(function (w, d) {
  'use strict';

  var S = w.Store;
  var vp, canvas, arcs, zLabel;
  var built = false;
  var view = { x: 0, y: 0, z: 1 };
  var natural = { w: 0, h: 0 };
  var tileRefs = [], catRefs = [], onChange = [];

  var MIN_Z = 0.16, MAX_Z = 2.4;

  function el(tag, cls, txt) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  /* Wide, short boxes. Band height is what makes the poster tall, so boxes are
   * deliberately landscape: this is what keeps the whole map on one screen.
   * Must stay in sync with tools/check-geometry.mjs. */
  function colsFor(n) { return Math.max(2, Math.min(12, Math.ceil(Math.sqrt(n * 4)))); }

  /* ── Build ─────────────────────────────────────────────────────────────── */
  function build() {
    if (built) return;
    built = true;
    var frag = d.createDocumentFragment();

    /* top of the canvas = top of the stack */
    S.layers.slice().reverse().forEach(function (L) {
      var n = S.items.filter(function (i) { return i.layer === L.id; }).length;
      var sec = el('section', 'stratum');
      sec.id = 'stratum-' + L.id;

      var hd = el('button', 'stratum__hd');
      hd.type = 'button';
      hd.dataset.layer = L.id;
      hd.title = L.blurb;
      hd.appendChild(el('span', 'stratum__id', L.id));
      hd.appendChild(el('h2', 'stratum__name', L.name));
      hd.appendChild(el('span', 'stratum__n', n + ' projects'));
      sec.appendChild(hd);

      var body = el('div', 'stratum__body');
      L.subcategories.forEach(function (Sc) {
        var members = S.membersOf[Sc.id];
        var box = el('section', 'cat');
        box.id = 'cat-' + Sc.id;
        box.style.setProperty('--cols', colsFor(members.length));

        var ch = el('div', 'cat__hd');
        ch.appendChild(el('h3', 'cat__name', Sc.name));
        ch.appendChild(el('span', 'cat__n', members.length));
        box.appendChild(ch);

        var grid = el('div', 'cat__grid');
        var tiles = [];
        members.forEach(function (m) {
          var t = tile(m);
          grid.appendChild(t);
          tiles.push({ id: m.item.id, node: t });
          tileRefs.push({ id: m.item.id, node: t });
        });
        box.appendChild(grid);
        body.appendChild(box);
        catRefs.push({ id: Sc.id, layer: L.id, node: box, tiles: tiles });
      });

      sec.appendChild(body);
      frag.appendChild(sec);
    });

    canvas.appendChild(frag);
    requestAnimationFrame(function () { measure(); fit(); });
  }

  function tile(m) {
    var it = m.item;
    var b = el('button', 'tl' + (m.ghost ? ' tl--ghost' : ''));
    b.type = 'button';
    b.dataset.id = it.id;
    b.setAttribute('aria-label', it.name + (m.ghost ? ' — cross-listed; primary category ' + S.subById[it.subcategory].name : ''));

    var chip = el('span', 'tl__chip');
    if (it.logo) {
      var img = d.createElement('img');
      img.src = it.logo;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      /* a logo that fails to decode must not leave an empty square */
      img.addEventListener('error', function () {
        chip.classList.add('tl__chip--mono');
        chip.textContent = it.mono;
      });
      chip.appendChild(img);
    } else {
      chip.classList.add('tl__chip--mono');
      chip.textContent = it.mono;
    }
    b.appendChild(chip);
    b.appendChild(el('span', 'tl__name', it.name));
    return b;
  }

  /* ── Transform ─────────────────────────────────────────────────────────── */
  function measure() {
    natural.w = canvas.offsetWidth;
    natural.h = canvas.offsetHeight;
  }

  function apply() {
    canvas.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.z + ')';
    var lod = view.z < 0.5 ? 'z-far' : view.z < 1 ? 'z-mid' : 'z-near';
    if (canvas.dataset.lod !== lod) {
      canvas.classList.remove('z-far', 'z-mid', 'z-near');
      canvas.classList.add(lod);
      canvas.dataset.lod = lod;
    }
    /* Counter-scale the layer labels so they stay readable when zoomed out.
     * Capped at 1.6 so a scaled label cannot escape its 210px gutter. */
    canvas.style.setProperty('--counter-lg', Math.max(1, Math.min(1.6, 1 / view.z)).toFixed(3));
    if (zLabel) zLabel.textContent = Math.round(view.z * 100) + '%';
    onChange.forEach(function (fn) { fn(view, natural); });
  }

  function clamp() {
    var vw = vp.clientWidth, vh = vp.clientHeight;
    var w2 = natural.w * view.z, h2 = natural.h * view.z;
    var padX = Math.min(vw * 0.5, 260), padY = Math.min(vh * 0.5, 200);
    view.x = Math.min(padX, Math.max(vw - w2 - padX, view.x));
    view.y = Math.min(padY, Math.max(vh - h2 - padY, view.y));
    if (w2 < vw) view.x = (vw - w2) / 2;
    if (h2 < vh) view.y = (vh - h2) / 2;
  }

  function fit() {
    measure();
    var vw = vp.clientWidth, vh = vp.clientHeight;
    if (!natural.w || !vw) return;
    view.z = Math.max(MIN_Z, Math.min(MAX_Z, Math.min(vw / natural.w, vh / natural.h) * 0.97));
    view.x = (vw - natural.w * view.z) / 2;
    view.y = (vh - natural.h * view.z) / 2;
    apply();
  }

  function zoomAt(cx, cy, factor) {
    var r = vp.getBoundingClientRect();
    var px = cx - r.left, py = cy - r.top;
    var z2 = Math.max(MIN_Z, Math.min(MAX_Z, view.z * factor));
    if (z2 === view.z) return;
    /* keep the point under the cursor fixed */
    view.x = px - (px - view.x) * (z2 / view.z);
    view.y = py - (py - view.y) * (z2 / view.z);
    view.z = z2;
    clamp(); apply();
  }

  function centreOn(node, targetZ) {
    measure();
    var z = targetZ || Math.max(view.z, 1);
    var cx = node.offsetLeft + node.offsetWidth / 2;
    var cy = node.offsetTop + node.offsetHeight / 2;
    /* offsets are relative to the canvas, which is padded — walk up to be safe */
    var p = node.offsetParent;
    while (p && p !== canvas) { cx += p.offsetLeft; cy += p.offsetTop; p = p.offsetParent; }
    view.z = Math.max(MIN_Z, Math.min(MAX_Z, z));
    view.x = vp.clientWidth / 2 - cx * view.z;
    view.y = vp.clientHeight / 2 - cy * view.z;
    clamp(); apply();
  }

  /* ── Input ─────────────────────────────────────────────────────────────── */
  function wire() {
    /* Figma convention: wheel pans, ctrl/⌘ + wheel (and trackpad pinch) zooms. */
    vp.addEventListener('wheel', function (e) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01));
      } else {
        view.x -= e.deltaX; view.y -= e.deltaY;
        clamp(); apply();
      }
    }, { passive: false });

    var drag = null;
    vp.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('.cv-ctl,.cv-mini,.cv-bar,.tl,.stratum__hd')) return;
      drag = { x: e.clientX, y: e.clientY, ox: view.x, oy: view.y, id: e.pointerId, moved: false };
      vp.setPointerCapture(e.pointerId);
      vp.classList.add('is-panning');
    });
    vp.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      view.x = drag.ox + (e.clientX - drag.x);
      view.y = drag.oy + (e.clientY - drag.y);
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) drag.moved = true;
      clamp(); apply();
    });
    var end = function (e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      try { vp.releasePointerCapture(drag.id); } catch (err) {}
      drag = null; vp.classList.remove('is-panning');
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);

    vp.addEventListener('dblclick', function (e) {
      if (e.target.closest('.tl')) return;
      zoomAt(e.clientX, e.clientY, 1.9);
    });

    d.getElementById('cvCtl').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var a = b.dataset.act;
      var r = vp.getBoundingClientRect();
      if (a === 'fit') fit();
      else if (a === 'reset') { view.z = 1; clamp(); apply(); }
      else if (a === 'in') zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.35);
      else if (a === 'out') zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.35);
    });

    canvas.addEventListener('click', function (e) {
      var hd = e.target.closest('.stratum__hd');
      if (hd) { S.setOnly('layer', hd.dataset.layer); return; }
      var t = e.target.closest('.tl');
      if (t) w.Detail.open(t.dataset.id);
    });

    w.addEventListener('resize', function () { measure(); clamp(); apply(); });
  }

  /* ── Filter state: dim, never remove ───────────────────────────────────── */
  function applyFilter(res) {
    var active = S.activeCount() > 0;
    canvas.classList.toggle('is-filtering', active);
    tileRefs.forEach(function (t) { t.node.classList.toggle('is-hit', !!res.visible[t.id]); });
    catRefs.forEach(function (c) {
      var hit = false;
      for (var i = 0; i < c.tiles.length; i++) if (res.visible[c.tiles[i].id]) { hit = true; break; }
      c.node.classList.toggle('has-hit', hit);
    });
    onChange.forEach(function (fn) { fn(view, natural); });
  }

  w.ViewCanvas = {
    init: function () {
      vp = d.getElementById('cvViewport');
      canvas = d.getElementById('cvCanvas');
      arcs = d.getElementById('cvArcs');
      zLabel = d.querySelector('.cv-ctl__z');
      build(); wire();
      S.on(applyFilter);
    },
    fit: fit,
    refit: function () { measure(); fit(); },
    zoomAt: zoomAt,
    centreOn: centreOn,
    view: view,
    natural: natural,
    canvas: function () { return canvas; },
    viewport: function () { return vp; },
    arcs: function () { return arcs; },
    cats: function () { return catRefs; },
    tiles: function () { return tileRefs; },
    onChange: function (fn) { onChange.push(fn); },
    focusCat: function (subId) {
      var c = catRefs.find(function (x) { return x.id === subId; });
      if (!c) return;
      centreOn(c.node, 1.1);
      c.node.classList.add('is-flash');
      setTimeout(function () { c.node.classList.remove('is-flash'); }, 1600);
    }
  };
})(window, document);
