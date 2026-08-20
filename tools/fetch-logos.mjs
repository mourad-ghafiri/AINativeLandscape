#!/usr/bin/env node
/* AINL logo pipeline — run once, output committed, ZERO network at runtime.
 *
 * Four tiers, tried in order per item, falling through on rejection:
 *   1. Simple Icons SVG   — matched strictly on product id/name, never on org
 *   2. GitHub org avatar  — github.com/{owner}.png?size=128
 *   3. Google S2 favicon  — ?domain={host}&sz=128
 *   4. generated monogram — handled at render time by js/monogram.js
 *
 * Usage:  node tools/fetch-logos.mjs [--verify] [--force]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets/logos');
const VERIFY = process.argv.includes('--verify');
const FORCE = process.argv.includes('--force');

const DATA = JSON.parse(readFileSync(join(ROOT, 'data/landscape.json'), 'utf8'));
const SI_URL = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/data/simple-icons.json';
const MIN_PX = 32;

/* Google S2 serves one fixed generic-globe PNG when it knows nothing about a
 * domain. Verified identical across three nonsense domains, so reject on hash. */
const S2_PLACEHOLDER_BYTES = 726;

/* Simple Icons slugs whose brand is a DIFFERENT product that merely shares a
 * name with something in this landscape. Verified by comparing the icon's
 * source domain with the item's homepage:
 *   max → Max/MSP · vespa → the scooter · swarm → Foursquare · ada → the
 *   language · helm → Kubernetes Helm · falcon → the Python web framework ·
 *   amp → Google AMP · composer → PHP Composer · graphite → the vector editor ·
 *   pi → pi.dev · rime → the RIME input method editor.
 * Never auto-match these; assign by hand in data/logo-overrides.js instead. */
const SI_DENY = new Set(['max', 'vespa', 'swarm', 'ada', 'helm', 'falcon', 'amp',
  'composer', 'graphite_editor', 'graphite', 'pi', 'rime', 'hermes']);

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const safe = (s) => String(s).toLowerCase().replace(/[^a-z0-9.-]/g, '-').replace(/\.+/g, '-');

/* ── PNG dimensions straight from the IHDR chunk — no image library ───────── */
function pngSize(buf) {
  if (buf.length < 24) return null;
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;         // PNG signature
  if (buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}
function kind(buf) {
  if (buf.length < 8) return null;
  if (buf.readUInt32BE(0) === 0x89504e47) return 'png';
  const head = buf.toString('ascii', 0, 300).trim();
  if (head.startsWith('<svg') || head.includes('<svg')) return 'svg';
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'jpg';
  if (buf.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  if (buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function get(url, timeout = 12000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow',
      headers: { 'user-agent': 'ainl-landscape-logo-fetcher/0.1 (+https://github.com/)' } });
    if (!r.ok) return null;
    return Buffer.from(await r.arrayBuffer());
  } catch { return null; } finally { clearTimeout(t); }
}

/* ── build the per-item candidate chain ──────────────────────────────────── */
async function loadSimpleIcons() {
  const buf = await get(SI_URL, 30000);
  if (!buf) { console.log('  ! simple-icons index unreachable — tier 1 skipped'); return new Map(); }
  const idx = new Map();
  JSON.parse(buf.toString('utf8')).forEach((i) => {
    const rec = { slug: i.slug, hex: i.hex, title: i.title };
    idx.set(norm(i.slug), rec);
    idx.set(norm(i.title), rec);
    ((i.aliases && i.aliases.aka) || []).forEach((a) => idx.set(norm(a), rec));
  });
  return idx;
}

function candidates(item, si) {
  const out = [];
  /* STRICT: id or full name only. Matching on `org` collapses CUDA, NCCL,
   * NVLink and InfiniBand onto the NVIDIA mark, which is wrong-granularity. */
  let hit = si.get(norm(item.id)) || si.get(norm(item.name));
  if (hit && SI_DENY.has(hit.slug)) hit = null;
  if (hit) out.push({ tier: 1, key: 'si-' + hit.slug, url: `https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${hit.slug}.svg`, hex: hit.hex });

  if (item.repo_url && /github\.com/.test(item.repo_url)) {
    const owner = item.repo_url.split('github.com/')[1].split('/')[0];
    if (owner) out.push({ tier: 2, key: 'gh-' + safe(owner), url: `https://github.com/${owner}.png?size=128` });
  }
  try {
    const host = new URL(item.homepage_url).hostname.replace(/^www\./, '');
    out.push({ tier: 3, key: 's2-' + safe(host), url: `https://www.google.com/s2/favicons?domain=${host}&sz=128` });
  } catch {}
  return out;
}

/* ── fetch + validate one candidate, cached by key ───────────────────────── */
const cache = new Map();
const stats = { hit: [0, 0, 0, 0], rejected: { placeholder: 0, tooSmall: 0, notImage: 0, network: 0 }, bytes: 0, files: 0 };

async function resolve(c) {
  if (cache.has(c.key)) return cache.get(c.key);
  const p = (async () => {
    const existing = readdirSync(OUT).find((f) => f.replace(/\.[a-z]+$/, '') === c.key);
    if (existing && !FORCE) return 'assets/logos/' + existing;

    const buf = await get(c.url);
    if (!buf || !buf.length) { stats.rejected.network++; return null; }

    const k = kind(buf);
    if (!k) { stats.rejected.notImage++; return null; }

    if (c.tier === 3 && buf.length === S2_PLACEHOLDER_BYTES) { stats.rejected.placeholder++; return null; }
    if (k === 'png') {
      const d = pngSize(buf);
      if (!d || d.w < MIN_PX || d.h < MIN_PX) { stats.rejected.tooSmall++; return null; }
    }

    let out = buf, ext = k;
    if (k === 'svg') {
      /* Simple Icons paths inherit currentColor; bake in the official brand hex
       * so the mark is correct without any runtime styling. */
      ext = 'svg';
      out = Buffer.from(buf.toString('utf8').replace(/<path/g, `<path fill="#${c.hex}"`), 'utf8');
    }
    const file = c.key + '.' + ext;
    writeFileSync(join(OUT, file), out);
    stats.bytes += out.length; stats.files++;
    return 'assets/logos/' + file;
  })();
  cache.set(c.key, p);
  return p;
}

/* ── run ─────────────────────────────────────────────────────────────────── */
async function pool(jobs, n) {
  const it = jobs[Symbol.iterator]();
  await Promise.all(Array.from({ length: n }, async () => {
    for (let j = it.next(); !j.done; j = it.next()) await j.value();
  }));
}

async function main() {
  if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });

  if (VERIFY) {
    const man = {};
    new Function('window', readFileSync(join(ROOT, 'data/logos.js'), 'utf8'))(man);
    if (existsSync(join(ROOT, 'data/logo-overrides.js')))
      new Function('window', readFileSync(join(ROOT, 'data/logo-overrides.js'), 'utf8'))(man);
    /* verify what the page actually renders: manifest with overrides applied */
    const logos = Object.assign({}, man.AINL_LOGOS || {}, man.AINL_LOGO_OVERRIDES || {});
    let missing = 0, mono = 0, tiers = { 1: 0, 2: 0, 3: 0 };
    DATA.items.forEach((i) => {
      const p = logos[i.id];
      if (!p) { mono++; return; }
      if (!existsSync(join(ROOT, p))) { console.log('  MISSING FILE ' + p + ' (' + i.id + ')'); missing++; return; }
      tiers[p.includes('/si-') ? 1 : p.includes('/gh-') ? 2 : 3]++;
    });
    const files = readdirSync(OUT);
    const bytes = files.reduce((a, f) => a + statSync(join(OUT, f)).size, 0);
    console.log(`\n  verify — ${DATA.items.length} items`);
    console.log(`    tier 1 simple-icons : ${tiers[1]}`);
    console.log(`    tier 2 github       : ${tiers[2]}`);
    console.log(`    tier 3 favicon      : ${tiers[3]}`);
    console.log(`    tier 4 monogram     : ${mono}`);
    console.log(`    real-logo coverage  : ${Math.round((DATA.items.length - mono) / DATA.items.length * 100)}%`);
    console.log(`    files on disk       : ${files.length}  (${(bytes / 1048576).toFixed(2)} MB)`);
    console.log(missing ? `\n  ✗ ${missing} referenced file(s) missing\n` : `\n  ✓ every referenced file exists\n`);
    process.exit(missing ? 1 : 0);
  }

  console.log('  loading simple-icons index…');
  const si = await loadSimpleIcons();
  console.log(`  ${si.size} lookup keys`);

  const manifest = {};
  let done = 0;
  const jobs = DATA.items.map((item) => async () => {
    for (const c of candidates(item, si)) {
      const path = await resolve(c);
      if (path) { manifest[item.id] = path; stats.hit[c.tier - 1]++; break; }
    }
    if (!manifest[item.id]) stats.hit[3]++;
    if (++done % 60 === 0) process.stdout.write(`  ${done}/${DATA.items.length}\r`);
  });

  await pool(jobs, 8);

  const ordered = {};
  Object.keys(manifest).sort().forEach((k) => { ordered[k] = manifest[k]; });
  writeFileSync(join(ROOT, 'data/logos.js'),
    '/* GENERATED by tools/fetch-logos.mjs — do not edit by hand.\n' +
    ' * Hand corrections belong in data/logo-overrides.js, which is merged on top. */\n' +
    'window.AINL_LOGOS = ' + JSON.stringify(ordered, null, 0) + ';\n');

  console.log(`\n\n  AINL logos — ${DATA.items.length} items`);
  console.log(`    tier 1 simple-icons : ${stats.hit[0]}`);
  console.log(`    tier 2 github org   : ${stats.hit[1]}`);
  console.log(`    tier 3 favicon      : ${stats.hit[2]}`);
  console.log(`    tier 4 monogram     : ${stats.hit[3]}`);
  console.log(`    coverage            : ${Math.round((DATA.items.length - stats.hit[3]) / DATA.items.length * 100)}%`);
  console.log(`    rejected            : placeholder ${stats.rejected.placeholder} · <${MIN_PX}px ${stats.rejected.tooSmall} · not-an-image ${stats.rejected.notImage} · network ${stats.rejected.network}`);
  console.log(`    written             : ${stats.files} files, ${(stats.bytes / 1048576).toFixed(2)} MB\n`);
}

main().catch((e) => { console.error('FAILED', e); process.exit(1); });
