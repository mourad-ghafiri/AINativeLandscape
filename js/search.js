/* AINL — in-memory inverted index. Built once at load; prefix-matched, AND
 * across query terms. No dependencies, no network. */
(function (w) {
  'use strict';

  var postings = Object.create(null);   // token -> { id: weight }
  var tokens = [];                      // sorted token list for prefix scans
  var lastQ = null, lastR = null;

  function norm(s) {
    return String(s).toLowerCase()
      .replace(/[‘’“”]/g, '')
      .split(/[^a-z0-9+#.]+/)
      .filter(function (t) { return t.length > 0; });
  }

  function add(id, text, weight) {
    norm(text).forEach(function (t) {
      var p = postings[t] || (postings[t] = Object.create(null));
      if (!p[id] || p[id] < weight) p[id] = weight;
      /* also index the segments of dotted tokens: "llama.cpp" -> llama, cpp */
      if (t.indexOf('.') !== -1) {
        t.split('.').forEach(function (s) {
          if (!s) return;
          var q = postings[s] || (postings[s] = Object.create(null));
          if (!q[id] || q[id] < weight - 1) q[id] = Math.max(1, weight - 1);
        });
      }
    });
  }

  function build(items) {
    items.forEach(function (it) {
      add(it.id, it.name, 10);
      add(it.id, it.id, 9);
      (it.aliases || []).forEach(function (a) { add(it.id, a, 8); });
      if (it.org) add(it.id, it.org, 6);
      add(it.id, it.subName, 5);
      add(it.id, it.layerName, 3);
      if (it.license) add(it.id, it.license, 3);
      it.ai.protocols.forEach(function (p) { add(it.id, p, 4); });
      add(it.id, it.ai.openness + ' ' + it.ai.maturity + ' ' + it.ai.governance, 2);
      add(it.id, it.description, 1);
    });
    tokens = Object.keys(postings).sort();
  }

  /* all ids whose index contains a token starting with `term` */
  function prefixHits(term) {
    var out = Object.create(null);
    var lo = 0, hi = tokens.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (tokens[mid] < term) lo = mid + 1; else hi = mid; }
    for (var i = lo; i < tokens.length && tokens[i].indexOf(term) === 0; i++) {
      var p = postings[tokens[i]];
      var exact = tokens[i] === term ? 2 : 1;
      for (var id in p) {
        var s = p[id] * exact;
        if (!out[id] || out[id] < s) out[id] = s;
      }
    }
    return out;
  }

  function query(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return null;
    if (q === lastQ) return lastR;
    var terms = norm(q);
    if (!terms.length) return null;

    var acc = null;
    for (var i = 0; i < terms.length; i++) {
      var hits = prefixHits(terms[i]);
      if (acc === null) { acc = hits; continue; }
      var next = Object.create(null);
      for (var id in acc) if (hits[id]) next[id] = acc[id] + hits[id];
      acc = next;
    }
    lastQ = q; lastR = acc;
    return acc;
  }

  w.SearchIndex = { build: build, query: query };
})(window);
