#!/usr/bin/env node
/* AINL — headless application check. No browser is launched.
 *
 * Loads the same globals index.html loads, in the same order, and exercises the
 * pure logic: parsing, asset references, script order, the store, logo
 * resolution, filtering, search and URL round-tripping.
 *
 * What this CANNOT check is layout and paint — that pass is done by a human
 * opening index.html. See tools/check-geometry.mjs for the layout maths.
 *
 * Run: node tools/check-app.mjs
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const R = (p) => readFileSync(join(ROOT, p), 'utf8');
const has = (p) => existsSync(join(ROOT, p));

let fails = 0;
const ok = (label, cond, detail) => {
  if (cond) console.log('  ✓ ' + label);
  else { fails++; console.log('  ✗ ' + label + (detail ? '  → ' + detail : '')); }
};

console.log('\n  AINL headless check\n');

/* ── 1. every module parses ───────────────────────────────────────────────── */
const jsFiles = readdirSync(join(ROOT, 'js')).filter((f) => f.endsWith('.js'));
let parseErr = null;
for (const f of jsFiles) {
  try { new Function(R('js/' + f)); } catch (e) { parseErr = 'js/' + f + ': ' + e.message; break; }
}
ok(`${jsFiles.length} modules parse`, !parseErr, parseErr);

/* ── 2. every asset the page references exists ────────────────────────────── */
const html = R('index.html');
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1])
  .filter((u) => !/^(https?:|data:|#|mailto:)/.test(u));
const missing = refs.filter((u) => !has(u));
ok(`${refs.length} referenced assets exist`, missing.length === 0, missing.join(', '));

/* ── 3. script order satisfies load-time dependencies ─────────────────────── */
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const required = ['data/taxonomy.js', 'data/landscape.js', 'data/logos.js', 'data/logo-overrides.js',
  'js/monogram.js', 'js/store.js', 'js/app.js'];
const notLoaded = required.filter((f) => scripts.indexOf(f) === -1);
ok('all required scripts are loaded', notLoaded.length === 0, notLoaded.join(', '));
ok('store.js loads after monogram.js', scripts.indexOf('js/store.js') > scripts.indexOf('js/monogram.js'));
ok('app.js loads last', scripts.indexOf('js/app.js') === scripts.length - 1);

/* ── 4. the store builds from those globals ───────────────────────────────── */
const win = { matchMedia: () => ({ matches: false }) };
for (const f of ['data/taxonomy.js', 'data/landscape.js', 'data/logos.js', 'data/logo-overrides.js',
                 'js/monogram.js', 'js/store.js', 'js/search.js']) {
  new Function('window', R(f))(win);
}
const S = win.Store;
win.SearchIndex.build(S.items);
const dataset = JSON.parse(readFileSync(join(ROOT, 'data/landscape.json'), 'utf8'));
ok(`store builds — ${S.items.length} items / ${Object.keys(S.subById).length} categories`,
   S.items.length === dataset.count && Object.keys(S.subById).length > 0);

/* ── 5. logos resolve and the files are on disk ───────────────────────────── */
const withLogo = S.items.filter((i) => i.logo);
const brokenLogo = withLogo.filter((i) => !has(i.logo)).map((i) => i.id);
const pct = Math.round(withLogo.length / S.items.length * 100);
ok(`logos: ${withLogo.length}/${S.items.length} (${pct}%), all present on disk`, brokenLogo.length === 0, brokenLogo.join(', '));
ok('every item without a logo has a monogram to fall back on',
   S.items.filter((i) => !i.logo && !i.mono).length === 0);

/* ── 5b. no item wears a logo from a denied Simple Icons slug ─────────────── */
const denyMatch = R('tools/fetch-logos.mjs').match(/const SI_DENY = new Set\(\[([^\]]+)\]/);
const deny = denyMatch ? denyMatch[1].split(',').map((x) => x.trim().replace(/['"]/g, '')).filter(Boolean) : [];
const wrongBrand = S.items.filter((i) => {
  if (!i.logo || !i.logo.includes('/si-')) return false;
  return deny.indexOf(i.logo.replace(/.*\/si-/, '').replace('.svg', '')) !== -1;
}).map((i) => i.id + ' → ' + i.logo);
ok(`no item uses a denied Simple Icons slug (${deny.length} on the deny list)`,
   deny.length > 0 && wrongBrand.length === 0, wrongBrand.join(', '));

/* ── 6. filtering and search ──────────────────────────────────────────────── */
S.state.sel.layer = ['L7'];
const nLayer = S.compute().shown;
S.state.sel.openness = ['open-source'];
const nBoth = S.compute().shown;
S.state.sel.layer = []; S.state.sel.openness = [];
ok(`facets AND across groups (L7=${nLayer}, +open-source=${nBoth})`, nBoth > 0 && nBoth < nLayer);

S.state.q = 'memory';
const nQ = S.compute().shown;
S.state.q = '';
ok(`search narrows (memory=${nQ})`, nQ > 0 && nQ < S.items.length);
for (const [q, id] of [['memory', 'mem0'], ['anysphere', 'cursor'], ['agpl', 'firecrawl'],
                       ['vll', 'vllm'], ['cpp', 'llama-cpp']]) {
  const r = win.SearchIndex.query(q);
  ok(`search "${q}" finds ${id}`, !!(r && r[id]));
}

/* ── 7. URL round-trip ────────────────────────────────────────────────────── */
S.state.sel.layer = ['L6', 'L7'];
S.state.sel.maturity = ['established'];
const parts = [];
S.FACETS.forEach((f) => { if (S.state.sel[f.key].length) parts.push(f.key + '=' + S.state.sel[f.key].join(',')); });
win.location = { hash: '#/canvas?' + parts.join('&') };
global.location = win.location;
S.fromHash();
ok('URL round-trips filter state',
   JSON.stringify(S.state.sel.layer) === '["L6","L7"]' &&
   JSON.stringify(S.state.sel.maturity) === '["established"]' &&
   S.state.view === 'canvas');
global.location = { hash: '#/item/vllm' };
S.fromHash();
ok('URL round-trips a deep link', S.state.item === 'vllm');

/* ── 8. cross-references hold ─────────────────────────────────────────────── */
const badSub = S.items.filter((i) => !S.subById[i.subcategory]).map((i) => i.id);
ok('every item resolves to a category', badSub.length === 0, badSub.join(', '));
const badAlso = [];
S.items.forEach((i) => (i.also_in || []).forEach((a) => {
  if (!S.subById[a] || a === i.subcategory) badAlso.push(i.id + '→' + a);
}));
ok('every also_in resolves and is not self-referential', badAlso.length === 0, badAlso.join(', '));

/* ── 9. the protocol overlay can find a spec tile for everything it offers ── */
const specOf = {};
S.items.filter((i) => i.layer === 'L8').forEach((i) => i.ai.protocols.forEach((p) => {
  if (!specOf[p] || i.id.length < specOf[p].length) specOf[p] = i.id;
}));
const counts = {};
S.items.forEach((i) => i.ai.protocols.forEach((p) => { counts[p] = (counts[p] || 0) + 1; }));
const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 10);
const orphans = top.filter((p) => !specOf[p]);
ok(`all ${top.length} overlay protocols resolve to an L8 spec tile`, orphans.length === 0, orphans.join(', '));

/* ── 10. canvas geometry constants agree between CSS and JS ───────────────── */
const colsJs = R('js/view-canvas.js').match(/Math\.min\((\d+), Math\.ceil\(Math\.sqrt\(n \* ([\d.]+)\)\)\)/);
const colsChk = R('tools/check-geometry.mjs').match(/Math\.min\((\d+), Math\.ceil\(Math\.sqrt\(n \* ([\d.]+)\)\)\)/);
ok('canvas colsFor() matches the geometry checker',
   !!colsJs && !!colsChk && colsJs[1] === colsChk[1] && colsJs[2] === colsChk[2],
   colsJs && colsChk ? `js=${colsJs[1]}/${colsJs[2]} check=${colsChk[1]}/${colsChk[2]}` : 'pattern not found');

console.log(fails ? `\n  ✗ ${fails} check(s) failed\n` : `\n  ✓ all checks pass\n`);
process.exit(fails ? 1 : 0);
