#!/usr/bin/env node
/* AINL — canvas geometry check.
 *
 * Recomputes the strata packing from the real item counts and the real CSS
 * tokens, so a change to tile size, gap or canvas width can't silently turn the
 * poster into a tall ribbon. Reports the natural canvas size, the fit-to-screen
 * scale at common viewports, and how many box-rows each band wraps to.
 *
 * Run: node tools/check-geometry.mjs
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const win = { matchMedia: () => ({ matches: false }) };
for (const f of ['data/taxonomy.js', 'data/landscape.js', 'data/logos.js',
                 'data/logo-overrides.js', 'js/monogram.js', 'js/store.js']) {
  new Function('window', readFileSync(join(ROOT, f), 'utf8'))(win);
}
const S = win.Store;

/* read the geometry straight out of the stylesheet, not from constants here */
const css = readFileSync(join(ROOT, 'assets/css/tokens.css'), 'utf8');
const tok = (name) => {
  const m = css.match(new RegExp('--' + name + ':\\s*(\\d+)px'));
  if (!m) throw new Error('token --' + name + ' not found in tokens.css');
  return Number(m[1]);
};
const TILE = tok('tile'), LABEL = tok('tile-label'), GAP = tok('tile-gap'), CANVAS = tok('canvas-w');

/* must match colsFor() in js/view-canvas.js */
const colsFor = (n) => Math.max(2, Math.min(12, Math.ceil(Math.sqrt(n * 4))));

const PAD = 32 * 2, GUTTER = 210 + 24, BOXGAP = 12;
const BODY = CANVAS - PAD - GUTTER;

console.log(`\n  tile ${TILE}px · label ${LABEL}px · gap ${GAP}px · canvas ${CANVAS}px · usable body ${BODY}px\n`);

let totalH = 64, worstRows = 0, overflow = [];

for (const L of [...S.layers].reverse()) {
  let rowW = 0, rows = 1, rowMaxH = 0, bandH = 0;
  for (const sc of L.subcategories) {
    const n = S.membersOf[sc.id].length;
    const cols = colsFor(n);
    const w = cols * (TILE + GAP) + 10;
    const h = Math.ceil(n / cols) * (TILE + LABEL + GAP) + 32;
    if (w > BODY) overflow.push(`${sc.id} box is ${w}px, wider than the ${BODY}px body`);
    if (rowW && rowW + BOXGAP + w > BODY) { bandH += rowMaxH + BOXGAP; rows++; rowW = w; rowMaxH = h; }
    else { rowW += (rowW ? BOXGAP : 0) + w; rowMaxH = Math.max(rowMaxH, h); }
  }
  bandH += rowMaxH;
  const h = Math.max(bandH, 86) + 24;
  totalH += h + 24;
  worstRows = Math.max(worstRows, rows);
  console.log(`  ${L.id.padEnd(4)} ${String(L.subcategories.length).padStart(2)} cats · ${rows} box-row${rows === 1 ? ' ' : 's'} · ${Math.round(h)}px`);
}

const aspect = CANVAS / totalH;
console.log(`\n  natural canvas   ${CANVAS} × ${Math.round(totalH)}px    aspect ${aspect.toFixed(2)}:1`);

for (const v of ['1280x720', '1440x820', '1920x1000']) {
  const [vw, vh] = v.split('x').map(Number);
  const z = Math.min(vw / CANVAS, vh / totalH) * 0.97;
  const lod = z < 0.5 ? 'far' : z < 1 ? 'mid' : 'near';
  console.log(`    fit @ ${v.padEnd(9)} → ${(z * 100).toFixed(0).padStart(3)}%  tile ${(TILE * z).toFixed(1)}px  (${lod} LOD)`);
}

const problems = [];
if (aspect < 0.7) problems.push(`aspect ${aspect.toFixed(2)}:1 — too tall to read as a poster; widen --canvas-w`);
if (aspect > 3) problems.push(`aspect ${aspect.toFixed(2)}:1 — too wide; narrow --canvas-w`);
if (worstRows > 2) problems.push(`a band wraps to ${worstRows} box-rows; widen --canvas-w`);
problems.push(...overflow);

console.log(`\n  max box-rows in one band: ${worstRows}`);
if (problems.length) { problems.forEach((p) => console.log('  ✗ ' + p)); console.log(); process.exit(1); }
console.log('  ✓ geometry sound — the whole landscape fits one screen at fit-to-screen\n');
