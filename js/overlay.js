/* AINL — protocol overlay: the landscape as a live dependency graph.
 *
 * Only possible because the AINL schema gives every item an `ai.protocols`
 * field. Selecting a spec ignites its implementers across all eleven layers and
 * draws arcs from the L8 spec tile to each category that contains one. Arcs go
 * to CATEGORY centroids, not to individual tiles — 30 arcs read as structure,
 * 161 would read as spaghetti. */
(function (w, d) {
  'use strict';

  var S = w.Store, C;
  var bar, note, svg;
  var current = null, specOf = {}, built = false;

  function offsetIn(node, root) {
    var x = 0, y = 0, p = node;
    while (p && p !== root) { x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent; }
    return { x: x, y: y, w: node.offsetWidth, h: node.offsetHeight };
  }

  /* Which L8 item *is* this protocol token? A spec declares its own token. */
  function findSpecs() {
    S.items.forEach(function (it) {
      if (it.layer !== 'L8') return;
      it.ai.protocols.forEach(function (p) {
        if (!specOf[p] || it.id.length < specOf[p].length) specOf[p] = it.id;
      });
    });
  }

  function buildBar() {
    if (built) return;
    built = true;
    findSpecs();

    var counts = {};
    S.items.forEach(function (i) { i.ai.protocols.forEach(function (p) { counts[p] = (counts[p] || 0) + 1; }); });
    var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 10);

    bar.appendChild(Object.assign(d.createElement('span'), { className: 'cv-bar__lbl', textContent: 'trace a protocol' }));
    top.forEach(function (p) {
      var b = d.createElement('button');
      b.type = 'button';
      b.dataset.proto = p;
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = S.label(p) + '<span class="cv-bar__n">' + counts[p] + '</span>';
      bar.appendChild(b);
    });

    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-proto]');
      if (b) toggle(b.dataset.proto);
    });
  }

  function clear(opts) {
    if (!current) return;
    current = null;
    svg.innerHTML = '';
    C.canvas().classList.remove('is-overlay');
    C.tiles().forEach(function (t) { t.node.classList.remove('is-hit'); });
    C.cats().forEach(function (c) { c.node.classList.remove('has-hit'); });
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', 'false'); });
    note.classList.remove('is-on');
    /* Skip the re-emit when a filter change is what cleared us — the store is
     * already mid-broadcast and re-entering it would loop. */
    if (!(opts && opts.silent)) S.emit();
  }

  function toggle(p) {
    if (current === p) { clear(); return; }
    current = p;
    S.clear();                                  /* overlay and facet filters are
                                                   two ways of saying the same
                                                   thing; never stack them */
    var canvas = C.canvas();
    canvas.classList.add('is-overlay', 'is-filtering');

    var hits = {}, layers = {};
    S.items.forEach(function (it) {
      if (it.ai.protocols.indexOf(p) === -1) return;
      hits[it.id] = true;
      layers[it.layer] = true;
    });

    C.tiles().forEach(function (t) { t.node.classList.toggle('is-hit', !!hits[t.id]); });
    var hitCats = [];
    C.cats().forEach(function (c) {
      var hit = c.tiles.some(function (t) { return hits[t.id]; });
      c.node.classList.toggle('has-hit', hit);
      if (hit) hitCats.push(c);
    });

    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.proto === p ? 'true' : 'false');
    });

    drawArcs(specOf[p], hitCats);

    var n = Object.keys(hits).length, ls = Object.keys(layers).length;
    note.innerHTML = '<b>' + S.label(p) + '</b> — ' + n + ' implementers across ' + ls +
                     ' layer' + (ls === 1 ? '' : 's') + ' · esc to clear';
    note.classList.add('is-on');
  }

  function drawArcs(specId, cats) {
    svg.innerHTML = '';
    if (!specId) return;
    var canvas = C.canvas();
    var specTile = canvas.querySelector('.tl[data-id="' + specId + '"]');
    if (!specTile) return;

    var a = offsetIn(specTile, canvas);
    var ax = a.x + a.w / 2, ay = a.y + a.h / 2;
    var ns = 'http://www.w3.org/2000/svg';
    var frag = d.createDocumentFragment();

    cats.forEach(function (c) {
      var b = offsetIn(c.node, canvas);
      var bx = b.x + b.w / 2, by = b.y + b.h / 2;
      if (Math.abs(bx - ax) < 2 && Math.abs(by - ay) < 2) return;
      /* bow the curve perpendicular to the chord so arcs fan out instead of
       * stacking on top of each other */
      var mx = (ax + bx) / 2, my = (ay + by) / 2;
      var dx = bx - ax, dy = by - ay;
      var len = Math.hypot(dx, dy) || 1;
      var bow = Math.min(180, len * 0.16);
      var cx = mx - (dy / len) * bow, cy = my + (dx / len) * bow;
      var path = d.createElementNS(ns, 'path');
      path.setAttribute('d', 'M' + ax + ' ' + ay + ' Q' + cx + ' ' + cy + ' ' + bx + ' ' + by);
      frag.appendChild(path);
    });

    var dot = d.createElementNS(ns, 'circle');
    dot.setAttribute('cx', ax); dot.setAttribute('cy', ay); dot.setAttribute('r', 4);
    frag.appendChild(dot);
    svg.appendChild(frag);
  }

  w.Overlay = {
    init: function () {
      C = w.ViewCanvas;
      bar = d.getElementById('cvBar');
      note = d.getElementById('cvNote');
      svg = C.arcs();
      buildBar();
    },
    clear: clear,
    isOn: function () { return !!current; }
  };
})(window, document);
