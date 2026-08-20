/* AINL — the Data view: corpus statistics, the item schema, and the download.
 * Charts are single-series magnitude comparisons, so they use one hue; identity
 * lives in the row label, never in the bar fill. */
(function (w, d) {
  'use strict';
  var S = w.Store, built = false;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function tally(fn) {
    var m = Object.create(null);
    S.items.forEach(function (i) {
      var v = fn(i);
      (Array.isArray(v) ? v : [v]).forEach(function (x) { if (x) m[x] = (m[x] || 0) + 1; });
    });
    return m;
  }

  /* A distribution chart is rendered as a real table: the bar is a mark inside
   * a cell, so the accessible "table view" is the chart, not a separate mode. */
  function chart(caption, rows, opts) {
    opts = opts || {};
    var max = Math.max.apply(null, rows.map(function (r) { return r.n; })) || 1;
    var total = rows.reduce(function (a, r) { return a + r.n; }, 0);
    var body = rows.map(function (r) {
      var pct = (r.n / max * 100).toFixed(1);
      var share = total ? Math.round(r.n / total * 100) : 0;
      return '<tr>' +
        '<th scope="row">' +
          (r.swatch ? '<span class="dist__sw" style="background:' + r.swatch + '"></span>' : '') +
          (r.id ? '<span class="dist__id">' + esc(r.id) + '</span>' : '') +
          esc(r.label) +
        '</th>' +
        '<td class="dist__cell"><span class="dist__track"><span class="dist__bar" style="width:' + pct + '%"></span></span></td>' +
        '<td class="dist__v">' + r.n + (opts.share ? ' <span style="opacity:.6">· ' + share + '%</span>' : '') + '</td>' +
      '</tr>';
    }).join('');
    return '<table class="dist"><caption>' + esc(caption) + '</caption>' +
      '<thead class="sr-only"><tr><th scope="col">Category</th><th scope="col">Distribution</th><th scope="col">Projects</th></tr></thead>' +
      '<tbody>' + body + '</tbody></table>';
  }

  function sorted(map, limit) {
    var rows = Object.keys(map).map(function (k) { return { label: S.label(k), n: map[k] }; })
      .sort(function (a, b) { return b.n - a.n; });
    return limit ? rows.slice(0, limit) : rows;
  }

  var SCHEMA_SAMPLE =
'{\n' +
'  <span class="k">"id"</span>: <span class="s">"langgraph"</span>,                     <span class="c">// required · stable forever · kebab-case</span>\n' +
'  <span class="k">"name"</span>: <span class="s">"LangGraph"</span>,                   <span class="c">// required</span>\n' +
'  <span class="k">"homepage_url"</span>: <span class="s">"https://…"</span>,           <span class="c">// required</span>\n' +
'  <span class="k">"description"</span>: <span class="s">"…"</span>,                    <span class="c">// required · &lt;= 220 chars · factual</span>\n' +
'  <span class="k">"subcategory"</span>: <span class="s">"L7.agent-frameworks"</span>,  <span class="c">// required · exactly one primary placement</span>\n' +
'  <span class="k">"layer"</span>: <span class="s">"L7"</span>,                         <span class="c">// derived from subcategory</span>\n' +
'  <span class="k">"also_in"</span>: [],                              <span class="c">// optional · max 2 · renders as a ghost tile</span>\n' +
'  <span class="k">"repo_url"</span>: <span class="s">"https://github.com/…"</span>,\n' +
'  <span class="k">"license"</span>: <span class="s">"MIT"</span>,                      <span class="c">// SPDX id, or "Proprietary"</span>\n' +
'  <span class="k">"org"</span>: <span class="s">"LangChain"</span>,\n' +
'  <span class="k">"aliases"</span>: [], <span class="k">"logo"</span>: <span class="k">null</span>,               <span class="c">// logo null =&gt; generated monogram</span>\n' +
'  <span class="k">"ai"</span>: {                                     <span class="c">// ── the AINL extension block ──</span>\n' +
'    <span class="k">"openness"</span>:    <span class="s">"open-source"</span>,\n' +
'    <span class="k">"deployment"</span>:  [<span class="s">"self-hosted"</span>, <span class="s">"saas"</span>],\n' +
'    <span class="k">"maturity"</span>:    <span class="s">"de-facto-standard"</span>,\n' +
'    <span class="k">"governance"</span>:  <span class="s">"vendor"</span>,\n' +
'    <span class="k">"foundation"</span>:  <span class="k">null</span>,\n' +
'    <span class="k">"modality"</span>:    [<span class="s">"text"</span>, <span class="s">"multimodal"</span>],\n' +
'    <span class="k">"protocols"</span>:   [<span class="s">"mcp"</span>, <span class="s">"otel-genai"</span>],   <span class="c">// links every item back to L8</span>\n' +
'    <span class="k">"accelerator"</span>: [<span class="s">"any"</span>],\n' +
'    <span class="k">"pricing"</span>:     <span class="s">"freemium"</span>,\n' +
'    <span class="k">"first_release"</span>: <span class="s">"2024"</span>\n' +
'  }\n' +
'}';

  function build() {
    if (built) return;
    built = true;

    var oss = S.items.filter(function (i) { return ['open-source', 'open-weights'].indexOf(i.ai.openness) !== -1; }).length;
    var specs = S.items.filter(function (i) { return i.ai.openness === 'specification'; }).length;
    var mcp = S.items.filter(function (i) { return i.ai.protocols.indexOf('mcp') !== -1; }).length;
    var logos = S.items.filter(function (i) { return !!i.logo; }).length;

    var layerRows = S.layers.map(function (L) {
      return {
        id: L.id, label: L.name,
        n: S.items.filter(function (i) { return i.layer === L.id; }).length
      };
    });

    var protoRows = sorted(tally(function (i) { return i.ai.protocols; }), 12);

    d.getElementById('dataDoc').innerHTML =
      '<h1>The data</h1>' +
      '<p class="lede">Every item in this landscape is one record in a single machine-readable file. ' +
      'The schema is a superset of the CNCF <code>landscape2</code> item format, so an AINL dataset can be projected into a <code>landscape.yml</code> without losing information.</p>' +

      '<div class="stats">' +
        '<div class="stat"><div class="stat__v">' + S.items.length + '</div><div class="stat__l">projects</div></div>' +
        '<div class="stat"><div class="stat__v">' + S.layers.length + '</div><div class="stat__l">layers</div></div>' +
        '<div class="stat"><div class="stat__v">' + Object.keys(S.subById).length + '</div><div class="stat__l">categories</div></div>' +
        '<div class="stat"><div class="stat__v">' + Math.round(oss / S.items.length * 100) + '%</div><div class="stat__l">openly licensed</div></div>' +
        '<div class="stat"><div class="stat__v">' + specs + '</div><div class="stat__l">specifications</div></div>' +
        '<div class="stat"><div class="stat__v">' + mcp + '</div><div class="stat__l">speak MCP</div></div>' +
        '<div class="stat"><div class="stat__v">' + Math.round(logos / S.items.length * 100) + '%</div><div class="stat__l">real logos</div></div>' +
      '</div>' +

      '<h2 id="d-dist">Distribution</h2>' +
      '<p>One hue per chart, because each of these is a single series: they show magnitude, not identity. ' +
      'Identity lives in the row label, so no reader ever depends on telling two colours apart.</p>' +
      chart('Projects per layer', layerRows) +

      '<div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">' +
        '<div>' + chart('Openness', sorted(tally(function (i) { return i.ai.openness; })), { share: true }) + '</div>' +
        '<div>' + chart('Governance', sorted(tally(function (i) { return i.ai.governance; })), { share: true }) + '</div>' +
        '<div>' + chart('Deployment model', sorted(tally(function (i) { return i.ai.deployment; }))) + '</div>' +
        '<div>' + chart('Maturity', sorted(tally(function (i) { return i.ai.maturity; })), { share: true }) + '</div>' +
      '</div>' +

      chart('Protocol adoption — top 12', protoRows) +

      '<h2 id="d-schema">Item schema</h2>' +
      '<p>Required fields are the four a landscape cannot render without, plus the placement. ' +
      'Everything AI-specific lives under <code>ai</code>, which maps onto landscape2\'s <code>extra.annotations</code> on export.</p>' +
      '<pre><code>' + SCHEMA_SAMPLE + '</code></pre>' +

      '<h2 id="d-mapping">CNCF landscape2 projection</h2>' +
      '<div class="scroll-x"><table><thead><tr><th>AINL field</th><th>landscape2 field</th><th>Note</th></tr></thead><tbody>' +
        [['name', 'name', 'direct'],
         ['homepage_url', 'homepage_url', 'direct'],
         ['repo_url', 'repo_url', 'direct'],
         ['description', 'description', 'direct'],
         ['license', 'license', 'SPDX; "Proprietary" is dropped on export'],
         ['subcategory', 'category / subcategory', 'the layer becomes the category'],
         ['also_in[]', 'second_path[]', 'formatted as "Category / Subcategory"'],
         ['ai.maturity', 'project', 'only for foundation-hosted items'],
         ['ai.* (all)', 'extra.annotations', 'flattened to string values'],
         ['logo', 'logo', 'omit to fall back to the generated monogram']
        ].map(function (r) {
          return '<tr><td><code>' + r[0] + '</code></td><td><code>' + r[1] + '</code></td><td>' + r[2] + '</td></tr>';
        }).join('') +
      '</tbody></table></div>' +

      '<h2 id="d-get">Get the data</h2>' +
      '<p>The file below is the exact corpus this page renders — ' + S.items.length +
      ' records, validated by <code>tools/build.mjs</code> against the taxonomy and every enum before it was written.</p>' +
      '<p><button class="dl-btn" id="dlJson">' +
        '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 2v8m0 0 3-3M8 10 5 7M2.5 12v1.5h11V12"/></svg>' +
        'Download landscape.json</button> <span class="muted mono" id="dlSize"></span></p>';

    var json = JSON.stringify({
      $schema: './schema.json', spec: 'AINL',
      version: S.taxonomy.version, updated: S.taxonomy.updated,
      count: S.items.length,
      items: S.items.map(function (i) {
        return {
          id: i.id, name: i.name, homepage_url: i.homepage_url, repo_url: i.repo_url,
          description: i.description, org: i.org, license: i.license,
          subcategory: i.subcategory, layer: i.layer, also_in: i.also_in,
          aliases: i.aliases, logo: i.logo, ai: i.ai
        };
      })
    }, null, 2);

    d.getElementById('dlSize').textContent = (json.length / 1024).toFixed(0) + ' KB';
    d.getElementById('dlJson').addEventListener('click', function () {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = d.createElement('a');
      a.href = url; a.download = 'ainl-landscape-v' + S.taxonomy.version + '.json';
      d.body.appendChild(a); a.click(); d.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
  }

  w.ViewData = { build: build };
})(window, document);
