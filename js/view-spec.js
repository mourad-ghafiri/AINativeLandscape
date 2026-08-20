/* AINL — §3 of the specification is generated from data/taxonomy.js, so the
 * published definitions and the deployed classifier cannot drift apart. */
(function (w, d) {
  'use strict';
  var S = w.Store, built = false;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function build() {
    if (built) return;
    built = true;
    var host = d.getElementById('specTaxonomy');
    if (!host) return;

    host.innerHTML = S.layers.map(function (L) {
      var n = S.items.filter(function (i) { return i.layer === L.id; }).length;
      var rows = L.subcategories.map(function (Sc) {
        var c = S.membersOf[Sc.id].filter(function (m) { return !m.ghost; }).length;
        return '<tr>' +
          '<th scope="row" style="white-space:nowrap">' +
            '<button class="fbtn" data-sub="' + Sc.id + '">' + esc(Sc.name) + '</button>' +
            '<div class="muted mono" style="font-size:var(--fs-xs);margin-top:4px">' + esc(Sc.id) + ' · ' + c + '</div>' +
          '</th>' +
          '<td>' + esc(Sc.def) +
            '<div style="margin-top:6px;font-size:var(--fs-xs);color:var(--text-3)">' +
              '<strong style="color:var(--text-3);font-weight:600">Include if:</strong> ' + esc(Sc.include) + '<br>' +
              '<strong style="color:var(--text-3);font-weight:600">Exclude if:</strong> ' + esc(Sc.exclude) +
            '</div>' +
          '</td>' +
        '</tr>';
      }).join('');

      return '<h3 id="tax-' + L.id + '">' +
          '<span class="mono" style="color:hsl(' + L.hue + ' 62% 58%)">' + L.id + '</span> ' + esc(L.name) +
          ' <span class="muted mono" style="font-size:var(--fs-sm);font-weight:400">· ' + n + '</span>' +
        '</h3>' +
        '<p>' + esc(L.blurb) + '</p>' +
        '<div class="scroll-x"><table><thead><tr><th style="width:190px">Category</th><th>Definition and inclusion test</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';
    }).join('');

    d.getElementById('doc').addEventListener('click', function (e) {
      var sb = e.target.closest('[data-sub]');
      if (sb) { w.App.focusCat(sb.dataset.sub); return; }
      var gv = e.target.closest('[data-goview]');
      if (gv) w.App.go(gv.dataset.goview);
    });
  }

  w.ViewSpec = { build: build };
})(window, document);
