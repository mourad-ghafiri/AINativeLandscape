/* AINL — data normalisation, indexes, filter state and URL synchronisation. */
(function (w) {
  'use strict';

  var TAX = w.AINL_TAXONOMY;
  var RAW = w.AINL_LANDSCAPE;

  /* ── indexes over the taxonomy ─────────────────────────────────────────── */
  var layers = TAX.layers;
  var layerById = {}, subById = {}, subsOfLayer = {};
  layers.forEach(function (L) {
    layerById[L.id] = L;
    subsOfLayer[L.id] = L.subcategories;
    L.subcategories.forEach(function (S) {
      subById[S.id] = { id: S.id, name: S.name, def: S.def, include: S.include, exclude: S.exclude, layer: L.id };
    });
  });

  /* ── logo resolution: generated manifest, then hand overrides on top ────── */
  var LOGOS = Object.assign({}, w.AINL_LOGOS || {}, w.AINL_LOGO_OVERRIDES || {});

  /* ── normalise items ───────────────────────────────────────────────────── */
  var items = RAW.items.map(function (it) {
    var L = layerById[it.layer];
    return Object.assign({}, it, {
      logo: LOGOS[it.id] || null,        /* null ⇒ the renderer draws a monogram */
      mono: w.Monogram.initials(it.name),
      layerName: L ? L.name : '',
      subName: subById[it.subcategory] ? subById[it.subcategory].name : ''
    });
  });
  var byId = {};
  items.forEach(function (it) { byId[it.id] = it; });

  /* Two tiles sharing a monogram inside one category are indistinguishable, so
   * lengthen every member of a colliding group until the collision is gone. */
  (function resolveMonogramCollisions() {
    var groups = {};
    items.forEach(function (it) { (groups[it.subcategory] || (groups[it.subcategory] = [])).push(it); });
    Object.keys(groups).forEach(function (sub) {
      for (var len = 2; len <= 4; len++) {
        var seen = {}, clash = {};
        groups[sub].forEach(function (it) {
          var m = w.Monogram.initials(it.name, len);
          if (seen[m]) clash[m] = true;
          seen[m] = true;
        });
        var anyClash = Object.keys(clash).length > 0;
        groups[sub].forEach(function (it) {
          var m = w.Monogram.initials(it.name, len);
          if (len === 2 || clash[m] || it.__grew) {
            if (clash[m] && len < 4) { it.__grew = true; }
            it.mono = m;
          }
        });
        if (!anyClash) break;
      }
      groups[sub].forEach(function (it) { delete it.__grew; });
    });
  })();

  /* Items rendered inside a subcategory: primary members plus ghosts for any
   * project cross-listed here via also_in (P3 — one primary placement only). */
  var membersOf = {};
  Object.keys(subById).forEach(function (s) { membersOf[s] = []; });
  items.forEach(function (it) {
    membersOf[it.subcategory].push({ item: it, ghost: false });
    (it.also_in || []).forEach(function (s) {
      if (membersOf[s]) membersOf[s].push({ item: it, ghost: true });
    });
  });
  Object.keys(membersOf).forEach(function (s) {
    membersOf[s].sort(function (a, b) {
      if (a.ghost !== b.ghost) return a.ghost ? 1 : -1;
      return a.item.name.localeCompare(b.item.name, 'en', { sensitivity: 'base' });
    });
  });

  /* ── facets ────────────────────────────────────────────────────────────── */
  var FACETS = [
    { key: 'layer',       label: 'Layer',        multi: false, get: function (i) { return [i.layer]; } },
    { key: 'openness',    label: 'Openness',     multi: false, get: function (i) { return [i.ai.openness]; } },
    { key: 'deployment',  label: 'Deployment',   multi: true,  get: function (i) { return i.ai.deployment; } },
    { key: 'maturity',    label: 'Maturity',     multi: false, get: function (i) { return [i.ai.maturity]; } },
    { key: 'governance',  label: 'Governance',   multi: false, get: function (i) { return [i.ai.governance]; } },
    { key: 'protocols',   label: 'Protocol',     multi: true,  get: function (i) { return i.ai.protocols; } },
    { key: 'modality',    label: 'Modality',     multi: true,  get: function (i) { return i.ai.modality; } },
    { key: 'accelerator', label: 'Accelerator',  multi: true,  get: function (i) { return i.ai.accelerator; } }
  ];

  var ORDER = {
    layer: layers.map(function (L) { return L.id; }),
    openness: ['open-source', 'open-weights', 'open-weights-restricted', 'source-available', 'proprietary', 'specification'],
    maturity: ['de-facto-standard', 'established', 'growing', 'emerging', 'archived'],
    deployment: ['self-hosted', 'saas', 'hybrid', 'on-device', 'specification'],
    governance: ['foundation', 'community', 'consortium', 'vendor']
  };

  var LABELS = {
    'open-source': 'open source', 'open-weights': 'open weights',
    'open-weights-restricted': 'open weights (restricted)', 'source-available': 'source available',
    'de-facto-standard': 'de facto standard', 'on-device': 'on-device', 'n-a': 'n/a',
    'apple-silicon': 'apple silicon', 'otel-genai': 'otel gen-ai', 'openai-api': 'openai api',
    'agents-md': 'AGENTS.md', 'llms-txt': 'llms.txt', 'lf-ai-data': 'LF AI & Data',
    'agentic-ai-foundation': 'Agentic AI Foundation', 'linux-foundation': 'Linux Foundation'
  };
  function label(v) { return LABELS[v] || v; }

  /* facet value universe, ordered and counted over the full corpus */
  var universe = {};
  FACETS.forEach(function (f) {
    var counts = {};
    items.forEach(function (i) { f.get(i).forEach(function (v) { counts[v] = (counts[v] || 0) + 1; }); });
    var vals = Object.keys(counts);
    var pref = ORDER[f.key];
    vals.sort(function (a, b) {
      if (pref) {
        var ia = pref.indexOf(a), ib = pref.indexOf(b);
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      }
      return counts[b] - counts[a] || a.localeCompare(b);
    });
    universe[f.key] = vals.map(function (v) { return { value: v, total: counts[v] }; });
  });

  /* ── filter state ──────────────────────────────────────────────────────── */
  var state = { q: '', sel: {}, view: 'landscape', item: null };
  FACETS.forEach(function (f) { state.sel[f.key] = []; });

  function activeCount() {
    return FACETS.reduce(function (n, f) { return n + state.sel[f.key].length; }, 0) + (state.q ? 1 : 0);
  }

  function matches(it, skipKey) {
    for (var k = 0; k < FACETS.length; k++) {
      var f = FACETS[k];
      if (f.key === skipKey) continue;
      var sel = state.sel[f.key];
      if (!sel.length) continue;
      var vals = f.get(it);
      var hit = false;
      for (var j = 0; j < sel.length; j++) if (vals.indexOf(sel[j]) !== -1) { hit = true; break; }
      if (!hit) return false;
    }
    if (state.q) {
      var ids = w.SearchIndex.query(state.q);
      if (!ids || !ids[it.id]) return false;
    }
    return true;
  }

  /* Visible set, plus per-facet-value counts computed with that facet relaxed
   * (so a chip shows what selecting it would yield, not zero). */
  function compute() {
    var visible = {}, n = 0;
    items.forEach(function (it) { if (matches(it, null)) { visible[it.id] = true; n++; } });

    var counts = {};
    FACETS.forEach(function (f) {
      var c = counts[f.key] = {};
      items.forEach(function (it) {
        if (!matches(it, f.key)) return;
        f.get(it).forEach(function (v) { c[v] = (c[v] || 0) + 1; });
      });
    });
    return { visible: visible, shown: n, counts: counts };
  }

  /* ── URL <-> state ─────────────────────────────────────────────────────── */
  var suppress = false;

  function toHash() {
    if (state.view === 'item' && state.item) return '#/item/' + state.item;
    var p = [];
    FACETS.forEach(function (f) { if (state.sel[f.key].length) p.push(f.key + '=' + state.sel[f.key].join(',')); });
    if (state.q) p.push('q=' + encodeURIComponent(state.q));
    return '#/' + state.view + (p.length ? '?' + p.join('&') : '');
  }

  function pushURL(replace) {
    suppress = true;
    var h = toHash();
    if (replace) history.replaceState(null, '', h); else history.pushState(null, '', h);
    setTimeout(function () { suppress = false; }, 0);
  }

  function fromHash() {
    var h = location.hash.replace(/^#\/?/, '');
    FACETS.forEach(function (f) { state.sel[f.key] = []; });
    state.q = ''; state.item = null;

    var m = /^item\/(.+)$/.exec(h);
    if (m) { state.item = decodeURIComponent(m[1]); state.view = 'canvas'; return; }

    var parts = h.split('?');
    var view = parts[0] || 'canvas';
    state.view = ['canvas', 'list', 'spec', 'data'].indexOf(view) !== -1 ? view : 'canvas';
    if (!parts[1]) return;
    parts[1].split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i < 0) return;
      var k = kv.slice(0, i), v = decodeURIComponent(kv.slice(i + 1));
      if (k === 'q') { state.q = v; return; }
      if (state.sel[k]) state.sel[k] = v.split(',').filter(Boolean);
    });
  }

  /* ── pub/sub ───────────────────────────────────────────────────────────── */
  var subs = [];
  function emit() { var r = compute(); subs.forEach(function (fn) { fn(r); }); return r; }

  w.Store = {
    taxonomy: TAX, layers: layers, layerById: layerById, subById: subById, subsOfLayer: subsOfLayer,
    items: items, byId: byId, membersOf: membersOf,
    FACETS: FACETS, universe: universe, label: label,
    state: state, activeCount: activeCount, compute: compute,
    fromHash: fromHash, pushURL: pushURL, isSuppressed: function () { return suppress; },
    on: function (fn) { subs.push(fn); },
    emit: emit,
    toggle: function (key, value) {
      var a = state.sel[key], i = a.indexOf(value);
      if (i === -1) a.push(value); else a.splice(i, 1);
      pushURL(false); emit();
    },
    setOnly: function (key, value) {
      FACETS.forEach(function (f) { state.sel[f.key] = []; });
      state.q = ''; state.sel[key] = [value];
      pushURL(false); emit();
    },
    setQuery: function (q) { state.q = q; pushURL(true); emit(); },
    clear: function () {
      FACETS.forEach(function (f) { state.sel[f.key] = []; });
      state.q = ''; pushURL(false); emit();
    }
  };
})(window);
