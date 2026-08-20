/* AINL — canvas minimap. Rectangles are derived from real post-layout offsets,
 * so the overview cannot drift from the map it summarises. */
(function (w, d) {
  'use strict';
  var C, root, inner, vpRect, boxes = [], scale = 1, built = false;

  function offsetIn(node, root) {
    var x = 0, y = 0, p = node;
    while (p && p !== root) { x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent; }
    return { x: x, y: y };
  }

  function build() {
    if (built) return;
    var nat = C.natural;
    if (!nat.w || !nat.h) return;
    built = true;

    var W = inner.clientWidth || 156;
    scale = W / nat.w;
    inner.style.height = Math.round(nat.h * scale) + 'px';

    var canvas = C.canvas();
    var frag = d.createDocumentFragment();

    /* one hairline + numeral per layer, for orientation */
    Array.prototype.forEach.call(canvas.querySelectorAll('.stratum'), function (s) {
      var o = offsetIn(s, canvas);
      var band = d.createElement('div');
      band.className = 'cv-mini__band';
      band.style.top = (o.y * scale) + 'px';
      frag.appendChild(band);
      var lbl = d.createElement('span');
      lbl.className = 'cv-mini__lbl';
      lbl.style.top = (o.y * scale) + 'px';
      lbl.textContent = s.id.replace('stratum-', '');
      frag.appendChild(lbl);
    });

    C.cats().forEach(function (c) {
      var o = offsetIn(c.node, canvas);
      var b = d.createElement('div');
      b.className = 'cv-mini__cat';
      b.style.left = (o.x * scale) + 'px';
      b.style.top = (o.y * scale) + 'px';
      b.style.width = Math.max(1, c.node.offsetWidth * scale) + 'px';
      b.style.height = Math.max(1, c.node.offsetHeight * scale) + 'px';
      frag.appendChild(b);
      boxes.push({ node: b, cat: c });
    });

    vpRect = d.createElement('div');
    vpRect.className = 'cv-mini__vp';
    frag.appendChild(vpRect);
    inner.appendChild(frag);
  }

  function sync(view, natural) {
    if (!built) { build(); if (!built) return; }
    var vp = C.viewport();
    var x = -view.x / view.z, y = -view.y / view.z;
    vpRect.style.left = Math.max(0, x * scale) + 'px';
    vpRect.style.top = Math.max(0, y * scale) + 'px';
    vpRect.style.width = Math.min(inner.clientWidth, (vp.clientWidth / view.z) * scale) + 'px';
    vpRect.style.height = Math.min(inner.clientHeight, (vp.clientHeight / view.z) * scale) + 'px';
    boxes.forEach(function (b) { b.node.classList.toggle('has-hit', b.cat.node.classList.contains('has-hit')); });
  }

  function jump(e) {
    if (!built) return;
    var r = inner.getBoundingClientRect();
    var cx = (e.clientX - r.left) / scale, cy = (e.clientY - r.top) / scale;
    var v = C.view, vp = C.viewport();
    v.x = vp.clientWidth / 2 - cx * v.z;
    v.y = vp.clientHeight / 2 - cy * v.z;
    C.zoomAt(0, 0, 1);   /* re-clamp + repaint through the canvas' own path */
  }

  w.Minimap = {
    init: function () {
      C = w.ViewCanvas;
      root = d.getElementById('cvMini');
      inner = d.getElementById('cvMiniInner');
      C.onChange(sync);
      var dragging = false;
      root.addEventListener('pointerdown', function (e) { dragging = true; root.setPointerCapture(e.pointerId); jump(e); });
      root.addEventListener('pointermove', function (e) { if (dragging) jump(e); });
      root.addEventListener('pointerup', function (e) { dragging = false; try { root.releasePointerCapture(e.pointerId); } catch (x) {} });
    }
  };
})(window, document);
