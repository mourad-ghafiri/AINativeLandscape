#!/usr/bin/env node
/* AINL build + validate.
 * Reads the pipe-separated authoring sources in data/_src/*.psv,
 * validates every row against the taxonomy and the AINL enums,
 * and emits data/landscape.json (machine-readable) + data/landscape.js (file:// runtime).
 * Zero dependencies. Run: node tools/build.mjs [--quiet]
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const QUIET = process.argv.includes('--quiet');

// ── load taxonomy by evaluating the browser file in a fake window ────────────
const win = {};
new Function('window', readFileSync(join(ROOT, 'data/taxonomy.js'), 'utf8'))(win);
const TAX = win.AINL_TAXONOMY;
const SUBCATS = new Map();
for (const layer of TAX.layers)
  for (const sc of layer.subcategories) SUBCATS.set(sc.id, { ...sc, layer: layer.id });

// ── enums ────────────────────────────────────────────────────────────────────
const E = {
  openness: ['open-source', 'open-weights', 'open-weights-restricted', 'source-available', 'proprietary', 'specification'],
  deployment: ['self-hosted', 'saas', 'hybrid', 'on-device', 'specification'],
  maturity: ['emerging', 'growing', 'established', 'de-facto-standard', 'archived'],
  governance: ['vendor', 'foundation', 'community', 'consortium'],
  foundation: ['cncf', 'lf-ai-data', 'agentic-ai-foundation', 'linux-foundation', 'apache', 'pytorch', 'eclipse', 'owasp', 'w3c', 'ietf', 'oasis', 'nist', 'iso', 'mlcommons', 'openssf', 'jcp'],
  modality: ['text', 'code', 'image', 'audio', 'video', 'embedding', 'multimodal', '3d', 'robotics', 'tabular', 'any'],
  protocols: ['mcp', 'a2a', 'acp', 'ap2', 'x402', 'oasf', 'otel-genai', 'openai-api', 'openinference', 'c2pa', 'openapi', 'agents-md', 'llms-txt', 'spiffe', 'oauth', 'a2ui', 'agent-card', 'model-cards', 'sbom', 'croissant', 'oci'],
  accelerator: ['nvidia', 'amd', 'tpu', 'trainium', 'intel', 'cpu', 'apple-silicon', 'npu', 'cerebras', 'groq', 'sambanova', 'tenstorrent', 'ascend', 'other', 'any', 'n-a'],
  pricing: ['free', 'freemium', 'usage-based', 'paid', 'enterprise', 'n-a'],
};

const FIELDS = ['id', 'name', 'homepage_url', 'repo_url', 'org', 'license', 'openness', 'deployment',
  'maturity', 'governance', 'foundation', 'modality', 'protocols', 'accelerator', 'pricing',
  'first_release', 'also_in', 'description'];

const errors = [], warnings = [], items = [];
const seenIds = new Map();

const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);
const one = (s) => ((s || '').trim() || null);

// ── parse ────────────────────────────────────────────────────────────────────
const files = readdirSync(join(ROOT, 'data/_src')).filter((f) => f.endsWith('.psv')).sort(
  (a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));

for (const file of files) {
  const lines = readFileSync(join(ROOT, 'data/_src', file), 'utf8').split('\n');
  let subcat = null;
  lines.forEach((raw, i) => {
    const where = `${file}:${i + 1}`;
    const line = raw.trimEnd();
    if (!line.trim() || line.startsWith('#')) return;
    if (line.startsWith('@')) {
      subcat = line.slice(1).trim();
      if (!SUBCATS.has(subcat)) errors.push(`${where}: unknown subcategory "${subcat}"`);
      return;
    }
    if (!subcat) { errors.push(`${where}: row before any @subcategory header`); return; }

    const parts = line.split('|');
    if (parts.length < FIELDS.length) {
      errors.push(`${where}: ${parts.length} fields, expected ${FIELDS.length} — "${line.slice(0, 60)}…"`);
      return;
    }
    // description is the last field and may legally contain "|"
    const head = parts.slice(0, FIELDS.length - 1).map((p) => p.trim());
    const description = parts.slice(FIELDS.length - 1).join('|').trim();
    const r = Object.fromEntries(FIELDS.map((f, k) => [f, k === FIELDS.length - 1 ? description : head[k]]));

    const bad = (msg) => errors.push(`${where} [${r.id || '?'}]: ${msg}`);

    if (!/^[a-z0-9][a-z0-9-]*$/.test(r.id)) bad(`id "${r.id}" must be kebab-case`);
    if (seenIds.has(r.id)) bad(`duplicate id (also ${seenIds.get(r.id)})`);
    else seenIds.set(r.id, where);
    if (!r.name) bad('missing name');
    if (!/^https?:\/\//.test(r.homepage_url)) bad(`homepage_url "${r.homepage_url}" is not a URL`);
    if (r.repo_url && !/^https?:\/\//.test(r.repo_url)) bad('repo_url is not a URL');
    if (!r.description) bad('missing description');
    else if (r.description.length > 220) bad(`description ${r.description.length} chars (max 220)`);

    const chkOne = (f) => { if (!E[f].includes(r[f])) bad(`${f}="${r[f]}" not in enum`); };
    const chkMany = (f) => {
      const v = list(r[f]);
      if (!v.length) bad(`${f} is empty`);
      v.forEach((x) => { if (!E[f].includes(x)) bad(`${f} value "${x}" not in enum`); });
      return v;
    };
    chkOne('openness'); chkOne('maturity'); chkOne('governance'); chkOne('pricing');
    const deployment = chkMany('deployment');
    const modality = chkMany('modality');
    const accelerator = chkMany('accelerator');
    const protocols = list(r.protocols);
    protocols.forEach((p) => { if (!E.protocols.includes(p)) bad(`protocol "${p}" not in enum`); });
    if (r.foundation && !E.foundation.includes(r.foundation)) bad(`foundation "${r.foundation}" not in enum`);
    if (r.governance === 'foundation' && !r.foundation) bad('governance=foundation requires a foundation');
    if (r.first_release && !/^(19|20)\d{2}$/.test(r.first_release)) bad(`first_release "${r.first_release}" not a year`);

    const alsoIn = list(r.also_in);
    if (alsoIn.length > 2) bad('also_in may list at most 2 subcategories');
    alsoIn.forEach((s) => {
      if (!SUBCATS.has(s)) bad(`also_in "${s}" is not a subcategory`);
      if (s === subcat) bad('also_in repeats the primary subcategory');
    });
    if (['proprietary'].includes(r.openness) && r.repo_url)
      warnings.push(`${where} [${r.id}]: has repo_url but openness=proprietary`);
    if (r.openness === 'open-source' && !r.license) bad('open-source requires a license');

    items.push({
      id: r.id, name: r.name, homepage_url: r.homepage_url, repo_url: one(r.repo_url),
      description: r.description, org: one(r.org), license: one(r.license),
      subcategory: subcat, layer: SUBCATS.get(subcat)?.layer ?? null,
      also_in: alsoIn, aliases: [], logo: null,
      ai: {
        openness: r.openness, deployment, maturity: r.maturity, governance: r.governance,
        foundation: one(r.foundation), modality, protocols, accelerator, pricing: r.pricing,
        first_release: one(r.first_release),
      },
    });
  });
}

// ── coverage checks ──────────────────────────────────────────────────────────
const counts = new Map([...SUBCATS.keys()].map((k) => [k, 0]));
items.forEach((it) => counts.set(it.subcategory, counts.get(it.subcategory) + 1));
for (const [id, n] of counts) {
  if (n === 0) errors.push(`subcategory ${id} has no items — every subcategory must be populated`);
  else if (n < 4) warnings.push(`subcategory ${id} has only ${n} item(s)`);
}

// ── report ───────────────────────────────────────────────────────────────────
const bar = (n, max, w = 24) => '█'.repeat(Math.max(1, Math.round((n / max) * w)));
if (!QUIET) {
  const perLayer = TAX.layers.map((l) => [l.id, items.filter((i) => i.layer === l.id).length]);
  const max = Math.max(...perLayer.map((p) => p[1]), 1);
  console.log('\n  AINL build — %d items across %d layers / %d subcategories\n', items.length, TAX.layers.length, SUBCATS.size);
  for (const [id, n] of perLayer) {
    const l = TAX.layers.find((x) => x.id === id);
    console.log(`  ${id.padEnd(4)} ${String(n).padStart(3)}  ${bar(n, max).padEnd(24)} ${l.name}`);
  }
  const tally = (fn) => items.reduce((a, i) => { const k = fn(i); (Array.isArray(k) ? k : [k]).forEach((x) => a.set(x, (a.get(x) || 0) + 1)); return a; }, new Map());
  const show = (label, m) => console.log(`\n  ${label}: ` + [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join('  ·  '));
  show('openness  ', tally((i) => i.ai.openness));
  show('governance', tally((i) => i.ai.governance));
  show('deployment', tally((i) => i.ai.deployment));
  const proto = tally((i) => i.ai.protocols);
  if (proto.size) show('protocols ', proto);
}
if (warnings.length && !QUIET) {
  console.log(`\n  ${warnings.length} warning(s):`);
  warnings.slice(0, 40).forEach((w) => console.log('    ! ' + w));
  if (warnings.length > 40) console.log(`    … ${warnings.length - 40} more`);
}
if (errors.length) {
  console.error(`\n  ✗ ${errors.length} error(s):`);
  errors.slice(0, 60).forEach((e) => console.error('    ✗ ' + e));
  if (errors.length > 60) console.error(`    … ${errors.length - 60} more`);
  process.exit(1);
}

// ── emit ─────────────────────────────────────────────────────────────────────
const payload = {
  $schema: './schema.json',
  spec: 'AINL', version: TAX.version, updated: TAX.updated,
  count: items.length,
  items: items.sort((a, b) => a.subcategory.localeCompare(b.subcategory, 'en', { numeric: true }) || a.name.localeCompare(b.name)),
};
writeFileSync(join(ROOT, 'data/landscape.json'), JSON.stringify(payload, null, 2) + '\n');
writeFileSync(join(ROOT, 'data/landscape.js'),
  '/* GENERATED by tools/build.mjs from data/_src/*.psv — do not edit by hand. */\n' +
  'window.AINL_LANDSCAPE = ' + JSON.stringify(payload) + ';\n');
if (!QUIET) console.log(`\n  ✓ wrote data/landscape.json and data/landscape.js (${items.length} items)\n`);
