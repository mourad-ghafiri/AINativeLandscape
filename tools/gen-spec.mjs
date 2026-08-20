#!/usr/bin/env node
/* Generates spec/AINL-SPEC.md — the portable mirror of the Spec tab.
 * Section 3 is generated from data/taxonomy.js so the prose and the deployed
 * classifier cannot drift apart. Run: node tools/gen-spec.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const win = {};
new Function('window', readFileSync(join(ROOT, 'data/taxonomy.js'), 'utf8'))(win);
const TAX = win.AINL_TAXONOMY;
const DATA = JSON.parse(readFileSync(join(ROOT, 'data/landscape.json'), 'utf8'));

const countBy = (fn) => DATA.items.reduce((m, i) => (m[fn(i)] = (m[fn(i)] || 0) + 1, m), {});
const perLayer = countBy((i) => i.layer);
const perSub = countBy((i) => i.subcategory);
const nSubs = TAX.layers.reduce((n, L) => n + L.subcategories.length, 0);

const taxonomy = TAX.layers.map((L) => {
  const rows = L.subcategories.map((S) =>
    `| \`${S.id}\`<br>**${S.name}** | ${S.def}<br>*Include if:* ${S.include}<br>*Exclude if:* ${S.exclude} | ${perSub[S.id] || 0} |`
  ).join('\n');
  return `### ${L.id} — ${L.name}  ·  ${perLayer[L.id] || 0} projects\n\n${L.blurb}\n\n` +
         `| Category | Definition and inclusion test | n |\n|---|---|---|\n${rows}\n`;
}).join('\n');

const md = `# The AI Native Landscape Specification

**Version ${TAX.version} · ${TAX.updated}**

A proposed open standard for describing the AI-native ecosystem: an eleven-layer
taxonomy with stable identifiers, an item schema that is a strict superset of the
CNCF \`landscape2\` format, orthogonal facets, placement rules, objective rubrics,
and a governance model. This is a proposal, offered for critique.

The reference implementation — ${DATA.count} projects across ${TAX.layers.length} layers and ${nSubs}
categories — is in \`data/landscape.json\`, rendered by \`index.html\`.

---

## 1. Why this exists

The CNCF Landscape works, and it does not work because it is a poster. It works
because it is **a taxonomy with a schema and a governance process**. \`landscape.yml\`
defines \`category → subcategory → item\`; every item carries structured metadata; the
interactive site is a thin renderer over that file. Anyone can fork the data,
validate it, and argue about a placement in a pull request.

Nothing equivalent exists for AI-native systems:

| Prior art | What it is | Why it is not sufficient |
|---|---|---|
| **CNCF AI Native Landscape** | A 2026 restructure of the CNAI landscape into four workload categories — AI Agents, Inference, Training, Data — plus an AI Native Infra layer. | Cloud-native-centric and deliberately narrow. No room for harnesses, memory, context engineering, interop protocols, evaluation, or applications. Agents get two subcategories. |
| **LF AI & Data Landscape** | An open-source project map for AI and data, built on the same landscape tooling. | Organised around open source projects and foundation membership, not the agentic stack. Proprietary components that dominate production are structurally out of scope. |
| **MAD Landscape** | An annual investor market map of ML, AI and data companies. | Company-centric and editorial. Published as an image, with no machine-readable data, no schema, no placement rules, and no way to contribute a correction. |
| **Vendor "AI stack" diagrams** | Blog-post layer cakes — models, tools, memory, frameworks, evals. | Useful mental models, but each is a snapshot with no identifiers, no criteria, and no mechanism for anyone else to build on it. |

The field has plenty of maps and no *map format*. AINL is an attempt at the format.

> **What AINL is not.** Not a ranking, a quadrant, a buyer's guide, or an
> endorsement. There is no leader tier. Every claim in this dataset can be checked
> against a licence file, a repository, or a public specification.

## 2. Design principles

| # | Principle | Consequence |
|---|---|---|
| **P1** | Layered by dependency, not by hype | Layer *n* consumes layer *n−1*. An item's layer is decided by what it provides, never by what it markets itself as. This is why "AI platform" is not a category. |
| **P2** | Placement by job-to-be-done | An item is placed by the problem it solves, not the technology it is built on. Mem0 is Agent Memory, not a vector database, even though it uses one. |
| **P3** | Exactly one primary placement | One \`subcategory\` per item; cross-listing uses \`also_in\` (max 2). Double-counting is what makes market maps unfalsifiable. |
| **P4** | Facets are filters, not categories | Licence, deployment, modality, maturity and protocol support are orthogonal to placement. This single rule removes most taxonomy fights. |
| **P5** | Stable identifiers, permanently | \`L7.agent-frameworks\` and \`ainl:item/langgraph\` never change meaning. Renames add an alias; dead projects are marked \`archived\`, never deleted. |
| **P6** | A CNCF-compatible superset | Every AINL item projects losslessly onto a \`landscape2\` item. Compatibility is a design constraint, not an afterthought. |
| **P7** | Evidence over vibes | Every openness and maturity value has an objective test. Unknown facts are \`null\` and reported, not filled with a plausible guess. |
| **P8** | Protocols are first-class | Specifications get their own layer and every item declares which it speaks. Without this a landscape is a vendor directory; with it, it is an architecture. |

## 3. The taxonomy

${TAX.layers.length} layers ordered by dependency, subdividing into ${nSubs} categories. Each category
carries a definition and a two-sided inclusion test, because a category without an
exclusion rule will absorb everything adjacent to it within a year.

*Generated from \`data/taxonomy.js\`.*

${taxonomy}

## 4. The item schema

Five required fields plus the placement; everything AI-specific namespaced under
\`ai\`. The machine-readable definition is \`data/schema.json\`.

| Field | Req. | Meaning |
|---|---|---|
| \`id\` | yes | Stable kebab-case identifier. Never reused, never repurposed. |
| \`name\` | yes | The project's own preferred spelling and capitalisation. |
| \`homepage_url\` | yes | Canonical entry point. |
| \`description\` | yes | At most 220 characters. What it does and what distinguishes it. No marketing adjectives. |
| \`subcategory\` | yes | Exactly one, from the taxonomy above. |
| \`also_in[]\` | — | At most two secondary placements. Renders as a ghost tile. |
| \`repo_url\`, \`license\`, \`org\`, \`aliases[]\`, \`logo\` | — | Provenance. \`license\` is an SPDX id or the literal \`Proprietary\`. A null \`logo\` means the renderer generates a monogram. |
| \`ai.openness\` | yes | One of six values — §6.1. |
| \`ai.deployment[]\` | yes | \`self-hosted\` · \`saas\` · \`hybrid\` · \`on-device\` · \`specification\` |
| \`ai.maturity\` | yes | One of five values — §6.2. |
| \`ai.governance\`, \`ai.foundation\` | yes / — | Who decides the roadmap. \`foundation\` governance requires naming the foundation. |
| \`ai.modality[]\` | yes | text, code, image, audio, video, embedding, 3d, robotics, tabular, multimodal, any. |
| \`ai.protocols[]\` | — | L8 specifications it implements. The field that turns the landscape into a graph. |
| \`ai.accelerator[]\` | yes | Hardware it targets, or \`n-a\` for specifications. |
| \`ai.pricing\`, \`ai.first_release\` | yes / — | Commercial model, and the year it first shipped publicly. |

### 4.1 Projection to CNCF \`landscape.yml\`

| AINL field | landscape2 field | Note |
|---|---|---|
| \`name\`, \`homepage_url\`, \`repo_url\`, \`description\` | same | direct |
| \`license\` | \`license\` | SPDX; \`Proprietary\` is dropped on export |
| \`subcategory\` | \`category\` / \`subcategory\` | the layer becomes the category |
| \`also_in[]\` | \`second_path[]\` | formatted as \`Category / Subcategory\` |
| \`ai.maturity\` | \`project\` | only for foundation-hosted items |
| \`ai.*\` (all) | \`extra.annotations\` | flattened to string values |
| \`logo\` | \`logo\` | omit to fall back to the generated monogram |

## 5. Placement rules

Applied in order; the first rule that resolves the question wins.

1. **Dependency rule.** Place at the highest layer where the item *provides* value, not at the layers it consumes. A gateway that calls models is infrastructure (L1), not a model (L3).
2. **Harness rule.** If an end user can run it and get work done without writing agent code, it is a harness. If you import it and write the loop yourself, it is a framework. If it deploys and governs a fleet of them, it is a control plane. Conflating these three is the most common error in existing AI maps.
3. **Model versus runtime rule.** Weights go to L3. The thing that executes weights goes to L5.
4. **Specification versus implementation rule.** The document goes to L8. Implementations go to their functional layer and declare it in \`ai.protocols\`.
5. **Buyer rule.** If the buyer is a business user rather than an engineer assembling a stack, it belongs in L10.
6. **Tie-break.** When two placements are equally defensible, choose the one where a person searching for that *job* would look first, and record the runner-up in \`also_in\`. A taxonomy that cannot tolerate an imperfect placement will never be finished.

## 6. Rubrics

### 6.1 Openness

"Open" is the most abused word in this ecosystem. AINL replaces it with six
testable values, adapted from the LF AI & Data
[Model Openness Framework](https://isitopen.ai/).

| Value | Test | Example |
|---|---|---|
| \`open-source\` | All shipped code under an OSI-approved licence. | vLLM (Apache-2.0) |
| \`open-weights\` | Weights downloadable under a licence with no field-of-use restriction. | Qwen (Apache-2.0) |
| \`open-weights-restricted\` | Weights downloadable, but the licence restricts use, scale, or downstream naming. | Llama (Community Licence) |
| \`source-available\` | Source readable, licence not OSI-approved. | Restate (BUSL-1.1) |
| \`proprietary\` | Neither source nor weights distributed. | Claude, Cursor |
| \`specification\` | The item is a document, not software. | MCP, A2A, C2PA |

### 6.2 Maturity

Maturity measures adoption reality, not quality and not age alone. There is no
"leader" value, by design.

| Value | Test |
|---|---|
| \`emerging\` | Less than about a year public, or pre-1.0 with breaking changes expected. |
| \`growing\` | Stable release line, named production users, active maintenance cadence. |
| \`established\` | Multiple years in production across many organisations, or hosted by a neutral foundation. |
| \`de-facto-standard\` | Competitors implement compatibility *with it*. The OpenAI API shape, MCP, PyTorch, Kubernetes and GGUF pass; merely popular projects do not. |
| \`archived\` | No longer maintained. Retained in the dataset, hidden by default, never deleted. |

## 7. Governance

### 7.1 Contributing an item

- One item is one pull request against \`data/_src/L*.psv\`. \`node tools/build.mjs\` must pass with zero errors before review.
- The proposer states which placement rule (§5) puts the item where they put it.
- \`ai.openness\` must cite the licence file. \`ai.maturity\` must cite evidence — a release history, a foundation listing, or a named production user.
- Self-nomination is welcome and carries no penalty. Marketing language in \`description\` is the most common reason a submission is sent back.

### 7.2 Lifecycle

- **Nothing is deleted.** Dead projects become \`maturity: archived\`. Acquisitions update \`org\` and keep the \`id\`.
- **Categories are added, never renamed.** A rename is an alias; a merge requires a redirect entry so old links survive.
- **Quarterly taxonomy review.** A category holding fewer than four items across two consecutive reviews is a merge candidate; one above about fifteen is a split candidate.
- **Layers are the stable part.** Adding or removing a layer is a major version change.

## 8. Conformance

| Level | Name | Requirement |
|---|---|---|
| **1** | Structural | Items carry all required fields, placed against published AINL subcategory identifiers. |
| **2** | Faceted | Additionally populates the complete \`ai\` block, so the dataset is filterable and comparable across publishers. |
| **3** | Interoperable | Additionally publishes a valid CNCF \`landscape.yml\` projection consumable by existing landscape tooling unchanged. |

This landscape is **Level 2 conformant** today.

## 9. Known limitations

- **It is a snapshot with a timestamp.** A layer like L7 turns over faster than any quarterly review cycle. Treat category structure as durable and item membership as perishable.
- **Coverage is uneven by construction.** Layers where the author has less direct exposure — vertical applications especially — are shallower than L5 through L9. The per-category counts make this visible rather than hiding it.
- **Some facts are inherently contested.** "First release" for a renamed project, or the openness class of a licence still being litigated, are judgement calls, and are recorded as such.
- **The L7 harness / framework / control-plane split is the most opinionated thing here.** It is also the part most likely to be proven right or wrong quickly, which is why it is stated as a rule rather than left implicit.
`;

writeFileSync(join(ROOT, 'spec/AINL-SPEC.md'), md);
console.log(`  ✓ spec/AINL-SPEC.md — ${(md.length / 1024).toFixed(0)} KB, ${TAX.layers.length} layers, ${nSubs} categories, ${DATA.count} items`);
