/* AINL — the reading index. The canvas answers "where does this sit"; this view
 * answers "what is it". One row per project: logo, name, provenance, the
 * description, and the facets that placed it. Unlike the canvas, a list may
 * reflow, so filtered rows are hidden outright. */
(function (w, d) {
  'use strict';
  var S = w.Store, host, rowRefs = [], catRefs = [], layerRefs = [], built = false;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function chipHTML(it) {
    return [S.label(it.ai.openness), S.label(it.ai.maturity), it.license]
      .filter(Boolean)
      .map(function (v) { return '<span class="row__f">' + esc(v) + '</span>'; }).join('');
  }

  function build() {
    if (built) return;
    built = true;
    var frag = d.createDocumentFragment();

    S.layers.forEach(function (L) {
      var sec = d.createElement('section');
      sec.className = 'lgroup';
      sec.id = 'lgroup-' + L.id;
      sec.innerHTML =
        '<header class="lgroup__hd">' +
          '<span class="lgroup__id">' + L.id + '</span>' +
          '<h2 class="lgroup__name">' + esc(L.name) + '</h2>' +
          '<span class="lgroup__n"></span>' +
        '</header>' +
        '<p class="lgroup__blurb">' + esc(L.blurb) + '</p>';

      var cats = [];
      L.subcategories.forEach(function (Sc) {
        var box = d.createElement('section');
        box.className = 'lcat';
        box.id = 'lcat-' + Sc.id;

        var hd = d.createElement('div');
        hd.className = 'lcat__hd';
        hd.innerHTML = '<h3 class="lcat__name">' + esc(Sc.name) + '</h3>' +
                       '<span class="lcat__def">' + esc(Sc.def) + '</span>';
        box.appendChild(hd);

        var rows = [];
        S.membersOf[Sc.id].forEach(function (m) {
          var it = m.item;
          var r = d.createElement('button');
          r.type = 'button';
          r.className = 'row' + (m.ghost ? ' row--ghost' : '');
          r.dataset.id = it.id;
          r.innerHTML =
            '<span class="row__chip' + (it.logo ? '' : ' row__chip--mono') + '">' +
              (it.logo ? '<img src="' + esc(it.logo) + '" alt="" loading="lazy" decoding="async">' : esc(it.mono)) +
            '</span>' +
            '<span class="row__main">' +
              '<span class="row__top">' +
                '<span class="row__name">' + esc(it.name) + '</span>' +
                (it.org ? '<span class="row__org">' + esc(it.org) + '</span>' : '') +
                (m.ghost ? '<span class="row__ghost">also in ' + esc(S.subById[it.subcategory].name) + '</span>' : '') +
              '</span>' +
              '<span class="row__desc">' + esc(it.description) + '</span>' +
            '</span>' +
            '<span class="row__facets">' + chipHTML(it) + '</span>';
          box.appendChild(r);
          rows.push({ id: it.id, node: r });
          rowRefs.push({ id: it.id, node: r });
        });

        sec.appendChild(box);
        cats.push({ node: box, rows: rows });
        catRefs.push(cats[cats.length - 1]);
      });

      frag.appendChild(sec);
      layerRefs.push({ id: L.id, node: sec, countNode: sec.querySelector('.lgroup__n'), cats: cats });
    });

    host.appendChild(frag);

    host.addEventListener('click', function (e) {
      var r = e.target.closest('.row');
      if (r) w.Detail.open(r.dataset.id);
    });
  }

  function apply(res) {
    if (!built) return;
    var sel = S.state.sel.layer, filtered = sel.length > 0;
    rowRefs.forEach(function (r) { r.node.hidden = !res.visible[r.id]; });
    layerRefs.forEach(function (L) {
      if (filtered && sel.indexOf(L.id) === -1) { L.node.hidden = true; return; }
      var total = 0;
      L.cats.forEach(function (c) {
        var n = 0;
        for (var i = 0; i < c.rows.length; i++) if (res.visible[c.rows[i].id]) n++;
        c.node.hidden = n === 0;
        total += n;
      });
      L.node.hidden = total === 0;
      L.countNode.textContent = total;
    });
    d.getElementById('listEmpty').hidden = res.shown > 0;
  }

  w.ViewList = {
    init: function () { host = d.getElementById('list'); S.on(apply); },
    build: function () { build(); S.emit(); },
    focusCat: function (subId) {
      build();
      var n = d.getElementById('lcat-' + subId);
      if (n) n.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
})(window, document);
