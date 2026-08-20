/* AINL — deterministic monogram + colour.
 * No network, no logo files: every tile is derived from the project name and
 * its layer, so a tile always renders and a layer reads as one colour family. */
(function (w) {
  'use strict';

  function hash(str) {                       // FNV-1a, 32-bit
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  /* "LangGraph" -> LG · "vLLM" -> vL · "pgvector" -> pg · "Ray Serve" -> RS
   * `target` lengthens the monogram when two projects in the same category
   * would otherwise collide — a tile you cannot tell apart is a broken tile. */
  function initials(name, target) {
    target = target || 2;
    var tokens = name.split(/[\s\-_.&/+,()]+/).filter(Boolean);

    if (tokens.length >= target) {
      return tokens.slice(0, target).map(function (t) { return t[0]; }).join('');
    }
    if (tokens.length >= 2) {
      /* not enough words: borrow extra characters from the first one
       * "AMD Instinct" @3 -> AMI · "Apache TVM" @3 -> ApT */
      var take = 1 + (target - tokens.length);
      return tokens[0].slice(0, take) + tokens.slice(1).map(function (t) { return t[0]; }).join('');
    }

    /* one word: split on camel boundaries and apply the same rules
     * "LangGraph" @2 -> LG · "KubeRay" @3 -> KuR · "pgvector" @3 -> pgv */
    var t = tokens[0] || name;
    var segs = t.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(' ').filter(Boolean);
    if (segs.length >= target) return segs.slice(0, target).map(function (s) { return s[0]; }).join('');
    if (segs.length >= 2) {
      var n = 1 + (target - segs.length);
      return segs[0].slice(0, n) + segs.slice(1).map(function (s) { return s[0]; }).join('');
    }
    return t.slice(0, target);
  }

  w.Monogram = { hash: hash, initials: initials };
})(window);
