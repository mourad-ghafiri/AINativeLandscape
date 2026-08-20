/* AINL — item detail slide-over: dialog semantics, focus trap, deep link. */
(function (w, d) {
  'use strict';

  var S = w.Store;
  var panel, scrim, lastFocus = null, openId = null;

  var ICON = {
    home: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 6.5 8 2l6 4.5V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/></svg>',
    repo: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 .8a7.2 7.2 0 0 0-2.28 14c.36.07.5-.15.5-.35v-1.2c-2 .44-2.43-.97-2.43-.97-.33-.84-.8-1.06-.8-1.06-.66-.45.05-.44.05-.44.73.05 1.11.75 1.11.75.65 1.1 1.7.79 2.11.6.07-.47.25-.79.46-.97-1.6-.18-3.28-.8-3.28-3.56 0-.79.28-1.43.75-1.93-.08-.19-.33-.93.07-1.93 0 0 .6-.2 1.98.73a6.9 6.9 0 0 1 3.6 0c1.38-.93 1.98-.73 1.98-.73.4 1 .15 1.74.07 1.93.47.5.75 1.14.75 1.93 0 2.77-1.69 3.38-3.29 3.55.26.22.49.66.49 1.33v1.98c0 .2.13.42.5.35A7.2 7.2 0 0 0 8 .8"/></svg>',
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5A1.5 1.5 0 0 0 9 2H4a2 2 0 0 0-2 2v5a1.5 1.5 0 0 0 1.5 1.5"/></svg>'
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function facetRow(key, label, values) {
    if (!values || !values.length) return '';
    var chips = values.map(function (v) {
      return '<button class="fbtn" data-facet="' + key + '" data-value="' + esc(v) + '">' + esc(S.label(v)) + '</button>';
    }).join('');
    return '<dt>' + label + '</dt><dd>' + chips + '</dd>';
  }

  function staticRow(label, html) {
    return html ? '<dt>' + label + '</dt><dd>' + html + '</dd>' : '';
  }

  function render(it) {
    var L = S.layerById[it.layer], Sc = S.subById[it.subcategory];
    var sibs = S.membersOf[it.subcategory].map(function (m) {
      return '<button class="sib' + (m.item.id === it.id ? ' sib--self' : '') + '" data-goto="' + m.item.id + '">' + esc(m.item.name) + '</button>';
    }).join('');

    var alsoIn = (it.also_in || []).map(function (s) {
      var t = S.subById[s];
      return '<button class="fbtn" data-sub="' + s + '">' + esc(t.layer + ' · ' + t.name) + '</button>';
    }).join('');

    panel.innerHTML =
      '<div class="detail__hd">' +
        '<span class="detail__chip" aria-hidden="true">' +
          (it.logo ? '<img src="' + esc(it.logo) + '" alt="">' : esc(it.mono)) +
        '</span>' +
        '<div class="detail__ttl">' +
          '<h2 id="detailName">' + esc(it.name) + '</h2>' +
          (it.org ? '<div class="detail__org">' + esc(it.org) + '</div>' : '') +
        '</div>' +
        '<button class="icon-btn detail__close" id="detailClose" aria-label="Close">' + ICON.x + '</button>' +
      '</div>' +

      '<div class="detail__body">' +
        '<nav class="crumb" aria-label="Placement">' +
          '<button data-facet="layer" data-value="' + L.id + '">' + L.id + ' ' + esc(L.name) + '</button>' +
          '<span aria-hidden="true">›</span>' +
          '<button data-sub="' + Sc.id + '">' + esc(Sc.name) + '</button>' +
        '</nav>' +

        '<p class="detail__desc">' + esc(it.description) + '</p>' +

        '<div class="detail__links">' +
          '<a class="lbtn" href="' + esc(it.homepage_url) + '" target="_blank" rel="noopener noreferrer">' + ICON.home + ' Homepage</a>' +
          (it.repo_url ? '<a class="lbtn" href="' + esc(it.repo_url) + '" target="_blank" rel="noopener noreferrer">' + ICON.repo + ' Repository</a>' : '') +
        '</div>' +

        '<dl class="dl">' +
          facetRow('openness', 'Openness', [it.ai.openness]) +
          staticRow('License', it.license ? '<span class="fbtn fbtn--static">' + esc(it.license) + '</span>' : '') +
          facetRow('maturity', 'Maturity', [it.ai.maturity]) +
          facetRow('governance', 'Governance', [it.ai.governance]) +
          staticRow('Foundation', it.ai.foundation ? '<span class="fbtn fbtn--static">' + esc(S.label(it.ai.foundation)) + '</span>' : '') +
          facetRow('deployment', 'Deployment', it.ai.deployment) +
          facetRow('modality', 'Modality', it.ai.modality) +
          facetRow('protocols', 'Protocols', it.ai.protocols) +
          facetRow('accelerator', 'Accelerator', it.ai.accelerator) +
          staticRow('Since', it.ai.first_release ? '<span class="fbtn fbtn--static">' + esc(it.ai.first_release) + '</span>' : '') +
          staticRow('Also in', alsoIn) +
        '</dl>' +

        '<h3 class="detail__sect-t">Category definition</h3>' +
        '<p class="detail__desc">' + esc(Sc.def) + '</p>' +
        '<p class="detail__desc"><em class="muted">Include if:</em> ' + esc(Sc.include) + '<br>' +
          '<em class="muted">Exclude if:</em> ' + esc(Sc.exclude) + '</p>' +

        '<h3 class="detail__sect-t">Also in ' + esc(Sc.name) + '</h3>' +
        '<div class="sibs">' + sibs + '</div>' +
      '</div>' +

      '<div class="detail__ft">' +
        '<code>ainl:item/' + esc(it.id) + '</code>' +
        '<button class="icon-btn" id="copyLink" aria-label="Copy permalink" title="Copy permalink">' + ICON.copy + '</button>' +
      '</div>';

    panel.querySelector('#detailClose').addEventListener('click', close);
    panel.querySelector('#copyLink').addEventListener('click', function (e) {
      var url = location.origin + location.pathname + '#/item/' + it.id;
      var btn = e.currentTarget;
      var done = function () { btn.style.color = 'var(--text)'; setTimeout(function () { btn.style.color = ''; }, 900); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
    });

    panel.addEventListener('click', function (e) {
      var f = e.target.closest('[data-facet]');
      if (f) { close(); S.setOnly(f.dataset.facet, f.dataset.value); return; }
      var sb = e.target.closest('[data-sub]');
      if (sb) { close(); w.App.focusCat(sb.dataset.sub); return; }
      var g = e.target.closest('[data-goto]');
      if (g && g.dataset.goto !== it.id) open(g.dataset.goto);
    });
  }

  function trap(e) {
    if (e.key !== 'Tab') return;
    var f = panel.querySelectorAll('a[href], button:not([disabled])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open(id, opts) {
    var it = S.byId[id];
    if (!it) return;
    if (!openId) lastFocus = d.activeElement;
    openId = id;
    render(it);
    panel.hidden = false; scrim.hidden = false;
    requestAnimationFrame(function () {
      panel.classList.add('is-open'); scrim.classList.add('is-open');
      panel.querySelector('#detailClose').focus();
    });
    d.addEventListener('keydown', trap);
    if (!(opts && opts.silent)) history.pushState(null, '', '#/item/' + id);
  }

  function close(opts) {
    if (!openId) return;
    openId = null;
    panel.classList.remove('is-open'); scrim.classList.remove('is-open');
    d.removeEventListener('keydown', trap);
    setTimeout(function () { panel.hidden = true; scrim.hidden = true; panel.innerHTML = ''; }, 200);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
    if (!(opts && opts.silent)) S.pushURL(false);
  }

  w.Detail = {
    init: function () {
      panel = d.getElementById('detail');
      scrim = d.getElementById('scrim');
      scrim.addEventListener('click', function () { close(); });
    },
    open: open, close: close,
    isOpen: function () { return !!openId; },
    current: function () { return openId; }
  };
})(window, document);
