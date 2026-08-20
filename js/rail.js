/* AINL — the facet rail. Shared chrome for the Canvas and List views, so the
 * same filter state drives both without either owning it. */
(function (w, d) {
  'use strict';
  var S = w.Store, host, chips = [];

  var CHEV = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';

  function build() {
    S.FACETS.forEach(function (f, fi) {
      var g = d.createElement('section');
      g.className = 'fgroup';

      var hd = d.createElement('button');
      hd.type = 'button';
      hd.className = 'fgroup__hd';
      hd.setAttribute('aria-expanded', fi < 3 ? 'true' : 'false');
      hd.innerHTML = '<span>' + f.label + '</span>' + CHEV;
      hd.addEventListener('click', function () {
        hd.setAttribute('aria-expanded', hd.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
      });

      var body = d.createElement('div');
      body.className = 'fgroup__body';

      S.universe[f.key].forEach(function (v) {
        var b = d.createElement('button');
        b.type = 'button';
        b.className = 'fchip';
        b.setAttribute('aria-pressed', 'false');
        var L = f.key === 'layer' ? S.layerById[v.value] : null;
        b.innerHTML = '<span>' + (L ? L.id : S.label(v.value)) + '</span>' +
                      '<span class="fchip__n">' + v.total + '</span>';
        if (L) b.title = L.name;
        b.addEventListener('click', function () { S.toggle(f.key, v.value); });
        chips.push({ key: f.key, value: v.value, node: b, n: b.querySelector('.fchip__n') });
        body.appendChild(b);
      });

      g.appendChild(hd); g.appendChild(body);
      host.appendChild(g);
    });
  }

  function apply(res) {
    chips.forEach(function (c) {
      var on = S.state.sel[c.key].indexOf(c.value) !== -1;
      c.node.setAttribute('aria-pressed', on ? 'true' : 'false');
      var n = (res.counts[c.key] && res.counts[c.key][c.value]) || 0;
      c.n.textContent = n;
      c.node.classList.toggle('is-empty', n === 0 && !on);
    });
    var active = S.activeCount();
    d.getElementById('shownCount').textContent = res.shown;
    d.getElementById('clearBtn').hidden = active === 0;
    d.getElementById('railToggleN').textContent = active ? '(' + active + ')' : '';
  }

  w.Rail = {
    init: function () {
      host = d.getElementById('filters');
      d.getElementById('totalCount').textContent = S.items.length;
      build();
      S.on(apply);
    }
  };
})(window, document);
