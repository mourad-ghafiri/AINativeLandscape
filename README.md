# AI Native Landscape

An open, layered taxonomy and **zoomable canvas** of the AI-native stack — from
silicon to agents to applications — plus **AINL**, a proposed standard for
describing that stack in a machine-readable way.

**1,327 projects · 11 layers · 86 categories · 99% with real logos · zero dependencies · zero runtime network calls.**

Open `index.html` in a browser. That is the whole install step.

---

## Why

The CNCF Landscape works because it is not a poster — it is a *taxonomy with a
schema and a governance process*, rendered by a thin viewer over a data file.
Nothing equivalent exists for AI-native systems: the CNCF AI Native Landscape is
deliberately cloud-native-centric, the LF AI & Data Landscape is organised around
open source membership, and the MAD Landscape is an annual image with no data
behind it.

So this repository is two things, and the first is the point:

1. **The AINL specification** — an 11-layer taxonomy with stable IDs and two-sided
   inclusion tests, an item schema that is a strict superset of the CNCF
   `landscape2` format, orthogonal facets, placement rules, objective openness and
   maturity rubrics, and a governance model. See [`spec/AINL-SPEC.md`](spec/AINL-SPEC.md)
   or the **Spec** tab.
2. **A reference implementation** — a dependency-free HTML/CSS/JS site that renders
   the dataset as a pannable, zoomable poster.

## The eleven layers

The canvas is laid out as **strata**: L0 at the bottom, L10 at the top, dependency
flowing upward. The poster *is* the architecture — position encodes the stack, so
the map teaches it just by being looked at.

```
L10  AI-Native Applications          delivery · search · support · GTM · vertical · commerce · media · assistants · builders · analytics
L9   Trust: Eval, Obs & Safety       eval frameworks · eval platforms · benchmarks · observability · guardrails · red teaming · policy · GRC · confidential AI
L8   Interop Protocols & Standards   model/tool context · agent-to-agent · identity · payments · discovery · telemetry · provenance · documentation
L7   Agent Runtime & Harness         frameworks · coding harnesses · general harnesses · skills · multi-agent · control plane · tool servers · registries · browser infra · voice
L6   Context, Memory & Retrieval     vector DBs · search · RAG · knowledge graphs · agent memory · context engineering · semantic caching
L5   Inference & Serving             engines · disaggregated · serving platforms · managed · edge · structured output · batch
L4   Training & Post-Training        pretraining · distributed · fine-tuning · RL post-training · RL environments · tracking · HPO
L3   Models & Model Supply Chain     frontier · open-weight · generative media · speech · embeddings · world models · hubs · optimization · supply chain
L2   Data & Knowledge                ingestion · parsing · lakehouse · curation · labeling · feature pipelines · governance
L1   AI-Native Infrastructure        orchestration · accelerator mgmt · gateways · sandboxes · durable execution · KV cache · storage · FinOps
L0   Compute & Accelerators          silicon · kernels & compilers · interconnect · neoclouds
```

**L6, L7 and L8** are what make this AI-native rather than cloud-native-with-GPUs.
L7 in particular separates *frameworks* (LangGraph, ADK) from *harnesses*
(Claude Code, Cursor, Devin) from *control planes* (AgentCore, kagent) — CNCF's own
AI-Native restructure gives agents two subcategories; this gives them ten.

## The four views

| | |
|---|---|
| **Canvas** | The whole landscape as one 5200 × 2866 poster. Pan, zoom, trace a protocol. |
| **List** | The reading index — every project with its description and the facets that placed it. |
| **Spec** | The AINL standard. Section 3 is generated from the taxonomy, so it cannot drift. |
| **Data** | Corpus statistics, the item schema, the CNCF projection table, JSON download. |

### What the canvas does that other landscapes don't

- **Semantic zoom.** Three levels of detail: structure when zoomed out, a dense
  logo poster in the middle, names when zoomed in. Crucially the **geometry is
  constant** — every tile permanently reserves its label strip, so zooming only
  changes visibility and the map never reflows under your cursor. Layer labels
  counter-scale so they stay readable when everything else shrinks.
- **Filters dim, they don't remove.** Non-matches desaturate in place. The shape of
  the map never changes, so you keep your spatial memory of it *and* you can see
  where matches concentrate across layers. Removing tiles, as CNCF does, throws
  that information away.
- **Protocol overlay.** Every item declares which L8 specs it speaks, so selecting
  MCP ignites all 247 implementers across all eleven layers and draws arcs from the
  spec tile to each category containing one. Arcs go to *category* centroids, not
  individual tiles — 30 arcs read as structure, 161 would read as spaghetti. The
  static poster becomes a live dependency graph. This only works because the schema
  has the field.
- **Minimap**, wheel-pan, ⌘/ctrl-wheel zoom, double-click to zoom, `0` to fit.

## Design

**The logos are the colour.** With 738 real brand marks on one canvas, any
layer-colour scheme fights them — so the chrome is ink on warm paper and a single
vermilion accent is spent *only* on state the user caused: hover, selection, filter
matches, the overlay. Nothing is decorative. Selection works by **desaturating
everything else**, which is unmissable regardless of what colour a given logo is.
Layers are told apart by position, a display numeral, a heavy rule and whitespace.

Logo chips stay light in both themes, because brand marks are designed for a light
ground and a black wordmark on a dark canvas is invisible.

## Layout

```
index.html                 the whole site: four views, semantic markup
assets/css/                tokens · base · list · canvas · spec
assets/logos/            1050 files, 3.5 MB — committed, never fetched at runtime
js/                        store · search · rail · view-canvas · minimap · overlay
                           view-list · view-spec · view-data · detail · monogram · app
data/
  taxonomy.js              layers, categories, definitions, inclusion tests
  _src/L0..L10.psv         the authoring source — one pipe-separated row per project
  landscape.json           generated · the machine-readable dataset
  landscape.js             generated · the same data as a global, so file:// works
  logos.js                 generated · id → logo path
  logo-overrides.js        hand corrections, merged on top; never regenerated
  schema.json              JSON Schema (draft 2020-12) for one item
spec/AINL-SPEC.md          generated · the portable specification
tools/
  build.mjs                validate _src/*.psv → landscape.json + landscape.js
  fetch-logos.mjs          the four-tier logo pipeline (+ --verify)
  check-geometry.mjs       recompute the canvas packing from the real CSS tokens
  gen-spec.mjs             regenerate spec/AINL-SPEC.md
  sync.sh                  run all of the above
```

### Why the data ships as `.js` as well as `.json`

`fetch()` is blocked by CORS on `file://`, so a JSON-fetching page only works
behind a server. `data/landscape.js` assigns the same payload to a global via a
plain `<script>` tag, which means **double-clicking `index.html` works**. The
`.json` file is the machine-readable artifact; `tools/build.mjs` writes both from
one source and they cannot drift.

## Logos

Fetched once by `tools/fetch-logos.mjs`, committed, never requested at runtime:

| Tier | Source | Items |
|---|---|---|
| 1 | Simple Icons SVG, matched strictly on product name — never on `org` | 126 |
| 2 | GitHub organisation avatar at 128px | 673 |
| 3 | Google S2 favicon at 128px | 511 |
| 4 | Generated monogram | 17 |

Two rejection rules stop bad logos shipping silently: Google S2 returns a fixed
726-byte generic globe when it knows nothing about a domain, and some sites return
a 16×16 icon that looks terrible upscaled. Both fall through to the next tier.

Matching Simple Icons on `org` is deliberately disabled — it collapsed CUDA, NCCL,
NVLink and InfiniBand onto the NVIDIA mark, which is the wrong granularity. Where
an org mark genuinely *is* the product's mark, it is assigned by hand in
`data/logo-overrides.js`.

**Some logos repeat, honestly.** Around twenty items carry the NVIDIA mark and a
similar number Hugging Face. Those projects really are from those organisations. Brand marks
remain the property of their owners; Simple Icons paths are CC0.

## Working on it

```bash
./tools/sync.sh               # validate, regenerate, geometry-check
node tools/build.mjs          # data only
node tools/fetch-logos.mjs --verify
node tools/check-geometry.mjs # does the poster still fit one screen?
```

`build.mjs` is the gate: unique kebab-case ids, every `subcategory` and `also_in`
resolving against the taxonomy, legal enum values, descriptions ≤220 characters,
`governance: foundation` naming a foundation, and **no empty category**. It exits
non-zero on any error.

### Adding a project

Append one row to the right `@subcategory` block in `data/_src/L*.psv`:

```
id|name|homepage|repo|org|license|openness|deployment|maturity|governance|foundation|modality|protocols|accelerator|pricing|year|also_in|description
```

Then run `./tools/sync.sh`. Leave a field blank rather than guessing — the build
reports gaps, and an honest blank beats a plausible invention (principle P7).

Read §5 of the spec before choosing a category, and §7.1 before opening a pull
request.

## Keyboard

`/` search · `1`–`4` views · `0` fit · `+` `−` zoom · `Esc` close panel / clear
overlay · click a layer numeral to filter to it.

## Status

Version 0.1, dated 2026-08-20. This is a proposal, offered for critique — the
taxonomy is the part worth arguing about.
