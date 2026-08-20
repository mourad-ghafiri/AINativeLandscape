# The AI Native Landscape Specification

**Version 0.1.0 · 2026-08-20**

A proposed open standard for describing the AI-native ecosystem: an eleven-layer
taxonomy with stable identifiers, an item schema that is a strict superset of the
CNCF `landscape2` format, orthogonal facets, placement rules, objective rubrics,
and a governance model. This is a proposal, offered for critique.

The reference implementation — 1327 projects across 11 layers and 86
categories — is in `data/landscape.json`, rendered by `index.html`.

---

## 1. Why this exists

The CNCF Landscape works, and it does not work because it is a poster. It works
because it is **a taxonomy with a schema and a governance process**. `landscape.yml`
defines `category → subcategory → item`; every item carries structured metadata; the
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
| **P3** | Exactly one primary placement | One `subcategory` per item; cross-listing uses `also_in` (max 2). Double-counting is what makes market maps unfalsifiable. |
| **P4** | Facets are filters, not categories | Licence, deployment, modality, maturity and protocol support are orthogonal to placement. This single rule removes most taxonomy fights. |
| **P5** | Stable identifiers, permanently | `L7.agent-frameworks` and `ainl:item/langgraph` never change meaning. Renames add an alias; dead projects are marked `archived`, never deleted. |
| **P6** | A CNCF-compatible superset | Every AINL item projects losslessly onto a `landscape2` item. Compatibility is a design constraint, not an afterthought. |
| **P7** | Evidence over vibes | Every openness and maturity value has an objective test. Unknown facts are `null` and reported, not filled with a plausible guess. |
| **P8** | Protocols are first-class | Specifications get their own layer and every item declares which it speaks. Without this a landscape is a vendor directory; with it, it is an architecture. |

## 3. The taxonomy

11 layers ordered by dependency, subdividing into 86 categories. Each category
carries a definition and a two-sided inclusion test, because a category without an
exclusion rule will absorb everything adjacent to it within a year.

*Generated from `data/taxonomy.js`.*

### L0 — Compute & Accelerators  ·  73 projects

The physical substrate. Silicon that runs tensor math, the compilers that target it, the fabric that binds it into a cluster, and the markets that rent it by the hour.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L0.accelerators`<br>**Accelerators & Silicon** | Physical processors whose primary purpose is executing neural-network math: GPUs, TPUs, NPUs and dedicated inference ASICs.<br>*Include if:* It is a chip, board or system you can physically deploy.<br>*Exclude if:* Cloud services that rent the chip (→ L0.neoclouds). | 24 |
| `L0.kernels-compilers`<br>**Kernels & Compilers** | Toolchains that lower model graphs and hand-written kernels onto accelerators: CUDA-class platforms, kernel DSLs, graph compilers and attention kernels.<br>*Include if:* It emits or hand-writes device code, or transforms a graph before execution.<br>*Exclude if:* Training frameworks that call into it (→ L4.pretraining). | 20 |
| `L0.interconnect`<br>**Interconnect & Fabric** | Links and collective-communication stacks that turn many accelerators into one machine.<br>*Include if:* It moves tensors between devices or nodes, or standardises how that happens.<br>*Exclude if:* General datacentre networking with no AI-specific collective path. | 12 |
| `L0.neoclouds`<br>**Neoclouds & GPU Markets** | Providers whose core product is rented accelerator capacity, plus the marketplaces that broker it.<br>*Include if:* You buy GPU-hours, not a model endpoint.<br>*Exclude if:* Providers selling token-metered model access (→ L5.managed-inference). | 17 |

### L1 — AI-Native Infrastructure  ·  109 projects

The platform layer, rebuilt for workloads that are long-running, GPU-bound, stateful and non-deterministic. Schedulers that understand gangs, gateways that meter tokens, sandboxes that contain agents.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L1.orchestration`<br>**Cluster Orchestration & Scheduling** | Systems that place AI jobs onto a cluster: gang scheduling, queueing, quota, topology awareness and multi-cloud placement.<br>*Include if:* It decides which job runs on which hardware, when.<br>*Exclude if:* Application-level agent workflow engines (→ L1.durable-execution). | 21 |
| `L1.accelerator-management`<br>**Accelerator Management** | Drivers, operators and partitioning layers that expose accelerators to the orchestrator and slice them safely between tenants.<br>*Include if:* It manages device lifecycle, allocation, partitioning or health.<br>*Exclude if:* The scheduler that consumes those resources (→ L1.orchestration). | 12 |
| `L1.ai-gateways`<br>**AI Gateways & Routing** | Single entry points for model traffic that reason in AI terms: token budgets, provider failover, model routing, key management, prompt/response inspection.<br>*Include if:* It sits between an application and one or more model endpoints.<br>*Exclude if:* General API gateways with no token-aware or model-routing behaviour. | 17 |
| `L1.sandboxes`<br>**Agent Sandboxes & Isolation** | Ephemeral, isolated execution environments where an agent can run untrusted code, install packages and touch a filesystem without touching yours.<br>*Include if:* It provisions a disposable compute environment on an agent's behalf.<br>*Exclude if:* Long-lived dev environments not driven by an agent API. | 15 |
| `L1.durable-execution`<br>**Durable Execution & Workflow** | Engines that make long-running, failure-prone, human-in-the-loop processes resumable: durable state, retries, compensation, versioning.<br>*Include if:* It guarantees a workflow survives process death.<br>*Exclude if:* In-memory agent loops with no persistence (→ L7.agent-frameworks). | 16 |
| `L1.kv-cache`<br>**KV Cache & Offload** | Systems that store, share, tier and transfer attention KV state across requests, replicas and memory hierarchies.<br>*Include if:* Its unit of work is the KV cache.<br>*Exclude if:* Response-level caches keyed on prompt text (→ L6.semantic-caching). | 5 |
| `L1.storage`<br>**Storage for AI** | Filesystems and object stores tuned for checkpoint writes, dataset streaming and model-weight distribution at cluster scale.<br>*Include if:* It is optimised for AI-shaped IO: huge sequential reads, bursty parallel writes.<br>*Exclude if:* Databases whose primary index is a vector (→ L6.vector-databases). | 13 |
| `L1.finops`<br>**AI FinOps** | Cost attribution, budgeting and optimisation for GPU capacity and token spend.<br>*Include if:* Its primary output is a cost figure attributable to a team, model or request.<br>*Exclude if:* Observability tools where cost is one metric among many (→ L9.observability). | 10 |

### L2 — Data & Knowledge  ·  112 projects

Turning the world's documents, events and human judgement into training corpora and retrievable knowledge. The layer where most production AI quality is actually won or lost.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L2.ingestion`<br>**Ingestion & Connectors** | Pipelines and connectors that move data from source systems and the open web into AI-reachable storage.<br>*Include if:* It reads from a source you do not control and lands the result somewhere you do.<br>*Exclude if:* Runtime tool calls made by an agent (→ L7.tool-servers). | 18 |
| `L2.parsing`<br>**Document Parsing & Extraction** | Converting PDFs, scans, slides and HTML into structured, LLM-ready text with layout, tables and reading order preserved.<br>*Include if:* Its input is a document and its output is structured text or markup.<br>*Exclude if:* Chunking-and-embedding pipelines built on top of it (→ L6.rag-frameworks). | 19 |
| `L2.lakehouse`<br>**Lakehouse & Table Formats** | Open table formats, columnar engines and dataframe runtimes that hold the training and feature data.<br>*Include if:* It defines or queries a table format at analytical scale.<br>*Exclude if:* Stores whose primary access path is nearest-neighbour search (→ L6.vector-databases). | 19 |
| `L2.curation`<br>**Curation & Synthetic Data** | Deduplication, filtering, quality scoring and synthetic generation that shape a raw corpus into a training set.<br>*Include if:* It decides what data survives into training, or manufactures new data.<br>*Exclude if:* Human annotation workflows (→ L2.labeling). | 11 |
| `L2.labeling`<br>**Labeling & Human Feedback** | Tooling and marketplaces for human annotation, preference collection and expert data.<br>*Include if:* A human judgement is the product.<br>*Exclude if:* Automated LLM-as-judge scoring (→ L9.eval-frameworks). | 17 |
| `L2.feature-pipelines`<br>**Feature & Vector Pipelines** | Stream and batch systems that compute, materialise and serve features and embeddings with consistent online/offline semantics.<br>*Include if:* It guarantees the same transformation at training and serving time.<br>*Exclude if:* The index the vectors land in (→ L6.vector-databases). | 11 |
| `L2.governance`<br>**Data Governance & Lineage** | Catalogs, lineage graphs and access policy for the datasets and tables feeding AI systems.<br>*Include if:* It answers “where did this data come from and who may use it”.<br>*Exclude if:* Model-level risk and compliance programmes (→ L9.grc). | 17 |

### L3 — Models & Model Supply Chain  ·  160 projects

The weights themselves — frontier and open, text and multimodal — plus the hubs that distribute them, the compressors that shrink them, and the provenance chain that proves what you are running.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L3.frontier-models`<br>**Frontier Models** | Closed-weight general-purpose model families served primarily through a vendor API.<br>*Include if:* Weights are not distributed; capability sits at or near the state of the art.<br>*Exclude if:* The serving platform selling access to many vendors (→ L5.managed-inference). | 13 |
| `L3.open-weight-llms`<br>**Open-Weight LLMs** | Language and reasoning model families whose weights are downloadable and self-hostable.<br>*Include if:* You can obtain the weights and run them on your own hardware.<br>*Exclude if:* Weights available only through a hosted endpoint (→ L3.frontier-models). | 28 |
| `L3.generative-media`<br>**Multimodal & Generative Media** | Models that generate or reason over images, video and 3D.<br>*Include if:* Its primary output or input modality is visual.<br>*Exclude if:* Editing applications built on top of such models (→ L10.creative-media). | 24 |
| `L3.speech-audio`<br>**Speech & Audio Models** | Speech recognition, speech synthesis, speech-to-speech and music generation models.<br>*Include if:* Its primary modality is audio.<br>*Exclude if:* Realtime pipelines that orchestrate them (→ L7.voice-agents). | 24 |
| `L3.embedding-models`<br>**Embedding & Reranking Models** | Models whose output is a vector representation or a relevance score rather than generated text.<br>*Include if:* Its output feeds a retrieval system, not a user.<br>*Exclude if:* The database storing the vectors (→ L6.vector-databases). | 20 |
| `L3.world-robotics`<br>**World & Robotics Models** | Models that perceive, simulate or act in physical or simulated environments: world models, VLAs, robot foundation models.<br>*Include if:* It is trained to act in or predict an environment, not just describe it.<br>*Exclude if:* Pure vision-language models with no action head (→ L3.generative-media). | 16 |
| `L3.model-hubs`<br>**Model Hubs & Registries** | Catalogs that distribute, version and govern model artifacts.<br>*Include if:* Its primary object is a model artifact you can pull.<br>*Exclude if:* Catalogs of agents or tools (→ L7.registries). | 10 |
| `L3.model-optimization`<br>**Model Optimization & Quantization** | Post-training compression: quantization, sparsity, distillation, pruning and the formats that carry them.<br>*Include if:* It changes the weights' numeric representation or size without retraining from scratch.<br>*Exclude if:* The runtime that executes the compressed model (→ L5.inference-engines). | 13 |
| `L3.model-supply-chain`<br>**Model Supply-Chain Security** | Signing, scanning, packaging and bill-of-materials for model artifacts.<br>*Include if:* It establishes provenance or integrity of weights and their dependencies.<br>*Exclude if:* Runtime prompt-injection defence (→ L9.guardrails). | 12 |

### L4 — Training & Post-Training  ·  91 projects

Making the weights. Pretraining at cluster scale, then the post-training loop — SFT, preference optimisation and RL against verifiable environments — that is now where most capability gains come from.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L4.pretraining`<br>**Pretraining Frameworks** | Frameworks used to train foundation models from scratch at scale.<br>*Include if:* It is designed for runs measured in GPU-months.<br>*Exclude if:* Adapter-based fine-tuning tools (→ L4.fine-tuning). | 17 |
| `L4.distributed-training`<br>**Distributed Training & Parallelism** | Libraries implementing data, tensor, pipeline, context and expert parallelism plus sharded optimiser state.<br>*Include if:* Its job is splitting one model or batch across many devices.<br>*Exclude if:* The cluster scheduler placing the job (→ L1.orchestration). | 11 |
| `L4.fine-tuning`<br>**Fine-Tuning & Alignment** | Supervised fine-tuning, LoRA/QLoRA adapters and preference optimisation over existing base models.<br>*Include if:* It starts from someone else's checkpoint.<br>*Exclude if:* Reinforcement learning against an environment (→ L4.rl-post-training). | 14 |
| `L4.rl-post-training`<br>**RL & Reasoning Post-Training** | Reinforcement-learning frameworks for reasoning and agentic capability: PPO, GRPO, RLVR, rollout infrastructure.<br>*Include if:* It runs a generate-score-update loop against a reward signal.<br>*Exclude if:* The environments supplying the reward (→ L4.rl-environments). | 15 |
| `L4.rl-environments`<br>**RL Environments & Gyms** | Task environments and verifiable-reward suites that agents are trained against.<br>*Include if:* It defines tasks and returns a reward, not a model.<br>*Exclude if:* Static evaluation suites used only for scoring (→ L9.benchmarks). | 11 |
| `L4.experiment-tracking`<br>**Experiment Tracking** | Recording runs, metrics, hyperparameters, artifacts and lineage across training experiments.<br>*Include if:* Its primary object is a training run.<br>*Exclude if:* Tracing of production inference traffic (→ L9.observability). | 12 |
| `L4.hpo-automl`<br>**HPO & AutoML** | Automated hyperparameter search, scheduling and model selection.<br>*Include if:* It searches a configuration space on your behalf.<br>*Exclude if:* Prompt optimisation over a fixed model (→ L6.context-engineering). | 11 |

### L5 — Inference & Serving  ·  97 projects

Executing weights under production pressure. Paged and radix attention, prefill/decode disaggregation, edge runtimes, and the grammars that force a model's output into a shape your code can parse.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L5.inference-engines`<br>**Inference Engines** | Single-node runtimes that execute LLM forward passes efficiently: batching, KV paging, prefix reuse, quantized kernels.<br>*Include if:* It owns the token generation loop.<br>*Exclude if:* Control planes that route between engine replicas (→ L5.disaggregated-inference). | 16 |
| `L5.disaggregated-inference`<br>**Distributed & Disaggregated Inference** | Control planes that split prefill from decode, route on KV-cache affinity and scale engine fleets.<br>*Include if:* It coordinates multiple inference engine instances.<br>*Exclude if:* Provider-level routing between vendors (→ L1.ai-gateways). | 10 |
| `L5.serving-platforms`<br>**Model Serving Platforms** | General model-serving frameworks covering deployment, autoscaling, versioning and multi-framework support.<br>*Include if:* It packages and exposes arbitrary models as services.<br>*Exclude if:* LLM-specific token loops (→ L5.inference-engines). | 11 |
| `L5.managed-inference`<br>**Serverless & Managed Inference** | Hosted, token-metered model endpoints operated by someone else.<br>*Include if:* You pay per token or per second, not per GPU-hour.<br>*Exclude if:* Raw GPU rental (→ L0.neoclouds). | 22 |
| `L5.edge-runtimes`<br>**Edge & On-Device Runtimes** | Runtimes that execute models on laptops, phones, browsers and embedded hardware.<br>*Include if:* It targets a device the end user owns.<br>*Exclude if:* Datacentre-class serving (→ L5.inference-engines). | 19 |
| `L5.structured-output`<br>**Structured Output & Constrained Decoding** | Grammar-constrained decoding and typed-output libraries that make model output machine-parseable by construction.<br>*Include if:* It constrains or validates token generation against a schema or grammar.<br>*Exclude if:* Post-hoc output validation with no decoding control (→ L9.guardrails). | 11 |
| `L5.batch-inference`<br>**Batch & Async Inference** | High-throughput offline inference over large datasets, and asynchronous job APIs.<br>*Include if:* Latency does not matter; throughput and cost do.<br>*Exclude if:* Interactive serving paths (→ L5.inference-engines). | 8 |

### L6 — Context, Memory & Retrieval  ·  102 projects

Deciding what goes in the context window. Retrieval over your corpus, memory that persists across sessions, and the emerging discipline of context engineering — the highest-leverage layer in most AI products.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L6.vector-databases`<br>**Vector Databases & Indexes** | Stores and libraries whose primary access path is approximate nearest-neighbour search over embeddings.<br>*Include if:* Vector search is a first-class query type, not an afterthought.<br>*Exclude if:* Systems that only call an external vector store (→ L6.rag-frameworks). | 22 |
| `L6.search-retrieval`<br>**Search & Hybrid Retrieval** | Lexical, hybrid and multi-stage retrieval engines combining BM25, filters and vectors.<br>*Include if:* It ranks documents and supports lexical scoring as a core capability.<br>*Exclude if:* Pure ANN libraries (→ L6.vector-databases). | 15 |
| `L6.rag-frameworks`<br>**RAG Frameworks** | Libraries and platforms that assemble ingest → chunk → embed → retrieve → synthesise pipelines.<br>*Include if:* It orchestrates retrieval components rather than being one.<br>*Exclude if:* Agent loop frameworks where retrieval is one tool (→ L7.agent-frameworks). | 18 |
| `L6.knowledge-graphs`<br>**Knowledge Graphs & GraphRAG** | Graph stores and graph-construction pipelines used to give retrieval structure, relationships and time.<br>*Include if:* Its retrieval unit is a node or subgraph, not a chunk.<br>*Exclude if:* Memory products that happen to use a graph internally (→ L6.agent-memory). | 15 |
| `L6.agent-memory`<br>**Agent Memory** | Services that give an agent persistent, evolving recall across sessions: extraction, consolidation, decay, temporal validity.<br>*Include if:* It decides what to remember and when to surface it, autonomously.<br>*Exclude if:* Passive stores you query explicitly (→ L6.vector-databases). | 14 |
| `L6.context-engineering`<br>**Context Engineering & Prompt Ops** | Programmatic prompt construction, optimisation, versioning and context-window management.<br>*Include if:* Its object of study is the prompt or context window itself.<br>*Exclude if:* Evaluation of the resulting outputs (→ L9.eval-platforms). | 12 |
| `L6.semantic-caching`<br>**Semantic Caching** | Caches keyed on meaning rather than exact string match, returning stored completions for equivalent prompts.<br>*Include if:* Cache hits are decided by embedding similarity or learned equivalence.<br>*Exclude if:* KV-state reuse inside the engine (→ L1.kv-cache). | 6 |

### L7 — Agent Runtime & Harness  ·  181 projects

Agent = model + harness. This layer separates the libraries you build loops with, the finished harnesses you actually run, the control planes that deploy them, and the tools they reach for.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L7.agent-frameworks`<br>**Agent Frameworks** | Libraries and SDKs for constructing agent loops: state, planning, tool dispatch, control flow, handoffs.<br>*Include if:* You import it and write code to get an agent.<br>*Exclude if:* Finished products you run as-is (→ L7.coding-harnesses / L7.general-harnesses). | 26 |
| `L7.coding-harnesses`<br>**Coding Harnesses** | Finished agent products whose primary workload is software engineering: they own the loop, the context assembly, the tool set and the permission model.<br>*Include if:* A developer can run it and ship code without writing agent code.<br>*Exclude if:* Autocomplete-only assistants, and libraries for building your own (→ L7.agent-frameworks). | 33 |
| `L7.general-harnesses`<br>**General & Computer-Use Harnesses** | Finished agent products for non-coding work: research, operations, and GUI/computer control.<br>*Include if:* It is an end-user-runnable agent whose domain is not primarily code.<br>*Exclude if:* The browser infrastructure it drives (→ L7.browser-infra). | 23 |
| `L7.skills`<br>**Skills & Capability Packaging** | Formats and runtimes for packaging reusable agent capability — skills, subagents, prompt bundles, action manifests.<br>*Include if:* It defines a portable unit of agent capability separate from the agent itself.<br>*Exclude if:* Tool transport protocols (→ L8.model-tool-context). | 9 |
| `L7.multi-agent`<br>**Multi-Agent Orchestration** | Patterns and runtimes for coordinating several agents: supervisors, swarms, group chat, role decomposition, debate.<br>*Include if:* Coordination between agents is its core abstraction.<br>*Exclude if:* Single-agent loops with subroutines (→ L7.agent-frameworks). | 11 |
| `L7.agent-control-plane`<br>**Agent Control Plane & Deployment** | Managed runtimes and Kubernetes-native platforms for deploying, scaling, versioning and governing agents in production.<br>*Include if:* It operates agents as a fleet, with identity, quota and rollout.<br>*Exclude if:* Local dev frameworks (→ L7.agent-frameworks). | 14 |
| `L7.tool-servers`<br>**Tool Servers & Integrations** | Hosted and self-hosted servers exposing external capability to agents, plus the auth plumbing behind them.<br>*Include if:* Its product is a set of callable tools or an integration fabric.<br>*Exclude if:* The wire protocol they speak (→ L8.model-tool-context). | 22 |
| `L7.registries`<br>**Registries & Discovery** | Catalogs where agents, MCP servers, skills and tools are published, discovered and governed.<br>*Include if:* Its primary object is a listing of agent-reachable capability.<br>*Exclude if:* Model artifact catalogs (→ L3.model-hubs). | 13 |
| `L7.browser-infra`<br>**Browser & Computer-Use Infra** | Headless browser fleets, remote desktops and automation SDKs built for agent control of real UIs.<br>*Include if:* It provisions or drives a browser/desktop session on an agent's behalf.<br>*Exclude if:* The agent product using it (→ L7.general-harnesses). | 14 |
| `L7.voice-agents`<br>**Voice & Realtime Agents** | Realtime orchestration for spoken and multimodal interaction: transport, turn-taking, interruption, telephony.<br>*Include if:* It manages a live bidirectional media session with a model.<br>*Exclude if:* The underlying STT/TTS models (→ L3.speech-audio). | 16 |

### L8 — Interop Protocols & Standards  ·  56 projects

The specifications that let components from different vendors compose. A landscape without this layer is a vendor directory; with it, it is an architecture.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L8.model-tool-context`<br>**Model & Tool Context** | Specifications governing how models receive context and invoke tools.<br>*Include if:* It is a published wire format or API contract, not an implementation.<br>*Exclude if:* Servers implementing it (→ L7.tool-servers). | 7 |
| `L8.agent-to-agent`<br>**Agent-to-Agent** | Protocols for delegation, negotiation and messaging between independently operated agents.<br>*Include if:* Both endpoints are agents, potentially across an organisational boundary.<br>*Exclude if:* Intra-process multi-agent patterns (→ L7.multi-agent). | 5 |
| `L8.agent-identity`<br>**Agent Identity & Authorization** | Standards for authenticating agents and delegating scoped, revocable authority to them.<br>*Include if:* It defines how a non-human actor proves who it is and what it may do.<br>*Exclude if:* Products enforcing those policies at runtime (→ L9.agent-policy). | 9 |
| `L8.payments`<br>**Payments & Commerce** | Protocols for agent-initiated transactions: mandates, authorization, settlement, machine-to-machine payment.<br>*Include if:* It defines how value moves under agent control.<br>*Exclude if:* Shopping applications built on it (→ L10.agentic-commerce). | 7 |
| `L8.discovery`<br>**Discovery & Description** | Formats for describing and locating agents, tools and machine-readable site capability.<br>*Include if:* It answers “what is here and how do I call it” in a standard shape.<br>*Exclude if:* Hosted catalogs (→ L7.registries). | 8 |
| `L8.telemetry`<br>**Telemetry Semantics** | Semantic conventions for GenAI traces, spans, metrics and evaluation records.<br>*Include if:* It standardises attribute names and span shapes, not the backend.<br>*Exclude if:* Observability products consuming them (→ L9.observability). | 6 |
| `L8.provenance`<br>**Content Provenance** | Standards for asserting and verifying the origin of generated media.<br>*Include if:* It attaches or detects provenance metadata or watermarks.<br>*Exclude if:* Model weight signing (→ L3.model-supply-chain). | 5 |
| `L8.documentation`<br>**Model & Data Documentation** | Structured disclosure formats for models, datasets and AI bills of materials.<br>*Include if:* It prescribes what must be documented and in what schema.<br>*Exclude if:* Compliance platforms that produce the documents (→ L9.grc). | 9 |

### L9 — Trust: Eval, Observability & Safety  ·  159 projects

Non-deterministic systems need a different assurance stack. Evals as CI, traces as the primary debugging object, guardrails that assume the model will be fooled, and containment of blast radius over prevention.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L9.eval-frameworks`<br>**Evaluation Frameworks** | Libraries for defining, running and scoring evaluations, including LLM-as-judge and rubric grading.<br>*Include if:* You write evals in code with it.<br>*Exclude if:* Hosted experiment management around those evals (→ L9.eval-platforms). | 16 |
| `L9.eval-platforms`<br>**Eval & Experiment Platforms** | Products combining datasets, experiments, human review, regression tracking and production scoring.<br>*Include if:* It stores eval history and compares versions over time.<br>*Exclude if:* Pure tracing backends (→ L9.observability). | 18 |
| `L9.benchmarks`<br>**Benchmarks & Leaderboards** | Standardised task suites and public rankings used to compare models and agents.<br>*Include if:* It publishes a comparable score across systems.<br>*Exclude if:* Training environments with reward signals (→ L4.rl-environments). | 23 |
| `L9.observability`<br>**LLM Observability & Tracing** | Trace, span, cost and quality telemetry for LLM and agent traffic in production.<br>*Include if:* The LLM or agent trace is its primary object.<br>*Exclude if:* Infrastructure-only APM with no GenAI span model. | 15 |
| `L9.guardrails`<br>**Guardrails & Content Safety** | Runtime input/output controls: safety classifiers, policy rails, PII redaction, injection detection.<br>*Include if:* It inspects or blocks traffic in the request path.<br>*Exclude if:* Offline adversarial testing (→ L9.red-teaming). | 20 |
| `L9.red-teaming`<br>**AI Security & Red Teaming** | Offensive testing, vulnerability scanning and posture management for models, agents and their tool surface.<br>*Include if:* It attacks the system to find failures before an adversary does.<br>*Exclude if:* In-line blocking (→ L9.guardrails). | 21 |
| `L9.agent-policy`<br>**Agent Policy & Permissions** | Authorization enforcement for agent actions: least privilege, approval gates, egress control, tool allowlists.<br>*Include if:* It decides whether a specific agent action is permitted.<br>*Exclude if:* The identity standards it enforces (→ L8.agent-identity). | 14 |
| `L9.grc`<br>**Governance, Risk & Compliance** | Frameworks and platforms for AI risk management, regulatory conformity and model inventory.<br>*Include if:* Its output is evidence for an auditor or regulator.<br>*Exclude if:* Technical policy enforcement (→ L9.agent-policy). | 15 |
| `L9.confidential-ai`<br>**Privacy & Confidential AI** | Confidential computing, federated learning and privacy-preserving techniques for models and data.<br>*Include if:* It protects data from the party running the computation.<br>*Exclude if:* PII redaction in the prompt path (→ L9.guardrails). | 17 |

### L10 — AI-Native Applications  ·  187 projects

Products that could not exist without the ten layers beneath them — where the buyer is an end user or a business, not an engineer assembling a stack.

| Category | Definition and inclusion test | n |
|---|---|---|
| `L10.software-delivery`<br>**AI-Native Software Delivery** | Agentic products across the SDLC beyond authoring: review, testing, migration, incident response, release.<br>*Include if:* It acts on a codebase or production system as a participant in delivery.<br>*Exclude if:* The coding agent itself (→ L7.coding-harnesses). | 20 |
| `L10.enterprise-search`<br>**Knowledge & Enterprise Search** | Assistants that answer over an organisation's internal knowledge across connected systems.<br>*Include if:* It is sold as a search or knowledge product to an organisation.<br>*Exclude if:* The RAG framework it is built with (→ L6.rag-frameworks). | 16 |
| `L10.support-agents`<br>**Customer & Support Agents** | Agents that resolve customer issues across chat, email and voice.<br>*Include if:* It handles external customer interactions end to end.<br>*Exclude if:* Voice transport infrastructure (→ L7.voice-agents). | 18 |
| `L10.gtm-agents`<br>**GTM & Revenue Agents** | Agents for prospecting, outbound, research, marketing content and revenue operations.<br>*Include if:* Its user is a go-to-market team.<br>*Exclude if:* General content tools with no agentic workflow. | 17 |
| `L10.vertical-agents`<br>**Vertical Agents** | Domain-specific agents for legal, healthcare, finance, science and other regulated professions.<br>*Include if:* Domain expertise and workflow are the product.<br>*Exclude if:* Horizontal assistants applied to a vertical. | 23 |
| `L10.agentic-commerce`<br>**Agentic Commerce** | Shopping, checkout and marketplace experiences where an agent transacts on a user's behalf.<br>*Include if:* An agent completes a purchase or negotiation.<br>*Exclude if:* The payment protocol enabling it (→ L8.payments). | 12 |
| `L10.creative-media`<br>**Creative & Media Production** | Applications for generating and editing video, image, audio and design.<br>*Include if:* It is a production tool for creative output.<br>*Exclude if:* The generative model beneath it (→ L3.generative-media). | 22 |
| `L10.personal-assistants`<br>**Personal Assistants** | General-purpose consumer and prosumer assistant products.<br>*Include if:* It is a broad assistant sold directly to individuals.<br>*Exclude if:* Task-specific agents (→ L10.vertical-agents). | 19 |
| `L10.app-builders`<br>**App Builders & Agent Studios** | Low-code and prompt-to-app environments for assembling AI applications and agent workflows visually.<br>*Include if:* Non-engineers can produce a working AI application with it.<br>*Exclude if:* Code-first SDKs (→ L7.agent-frameworks). | 26 |
| `L10.analytics-agents`<br>**Data & Analytics Agents** | Agents that query, analyse and narrate business data — text-to-SQL, notebook copilots, semantic-layer assistants.<br>*Include if:* Its workload is analytical questions over structured data.<br>*Exclude if:* The lakehouse it queries (→ L2.lakehouse). | 14 |


## 4. The item schema

Five required fields plus the placement; everything AI-specific namespaced under
`ai`. The machine-readable definition is `data/schema.json`.

| Field | Req. | Meaning |
|---|---|---|
| `id` | yes | Stable kebab-case identifier. Never reused, never repurposed. |
| `name` | yes | The project's own preferred spelling and capitalisation. |
| `homepage_url` | yes | Canonical entry point. |
| `description` | yes | At most 220 characters. What it does and what distinguishes it. No marketing adjectives. |
| `subcategory` | yes | Exactly one, from the taxonomy above. |
| `also_in[]` | — | At most two secondary placements. Renders as a ghost tile. |
| `repo_url`, `license`, `org`, `aliases[]`, `logo` | — | Provenance. `license` is an SPDX id or the literal `Proprietary`. A null `logo` means the renderer generates a monogram. |
| `ai.openness` | yes | One of six values — §6.1. |
| `ai.deployment[]` | yes | `self-hosted` · `saas` · `hybrid` · `on-device` · `specification` |
| `ai.maturity` | yes | One of five values — §6.2. |
| `ai.governance`, `ai.foundation` | yes / — | Who decides the roadmap. `foundation` governance requires naming the foundation. |
| `ai.modality[]` | yes | text, code, image, audio, video, embedding, 3d, robotics, tabular, multimodal, any. |
| `ai.protocols[]` | — | L8 specifications it implements. The field that turns the landscape into a graph. |
| `ai.accelerator[]` | yes | Hardware it targets, or `n-a` for specifications. |
| `ai.pricing`, `ai.first_release` | yes / — | Commercial model, and the year it first shipped publicly. |

### 4.1 Projection to CNCF `landscape.yml`

| AINL field | landscape2 field | Note |
|---|---|---|
| `name`, `homepage_url`, `repo_url`, `description` | same | direct |
| `license` | `license` | SPDX; `Proprietary` is dropped on export |
| `subcategory` | `category` / `subcategory` | the layer becomes the category |
| `also_in[]` | `second_path[]` | formatted as `Category / Subcategory` |
| `ai.maturity` | `project` | only for foundation-hosted items |
| `ai.*` (all) | `extra.annotations` | flattened to string values |
| `logo` | `logo` | omit to fall back to the generated monogram |

## 5. Placement rules

Applied in order; the first rule that resolves the question wins.

1. **Dependency rule.** Place at the highest layer where the item *provides* value, not at the layers it consumes. A gateway that calls models is infrastructure (L1), not a model (L3).
2. **Harness rule.** If an end user can run it and get work done without writing agent code, it is a harness. If you import it and write the loop yourself, it is a framework. If it deploys and governs a fleet of them, it is a control plane. Conflating these three is the most common error in existing AI maps.
3. **Model versus runtime rule.** Weights go to L3. The thing that executes weights goes to L5.
4. **Specification versus implementation rule.** The document goes to L8. Implementations go to their functional layer and declare it in `ai.protocols`.
5. **Buyer rule.** If the buyer is a business user rather than an engineer assembling a stack, it belongs in L10.
6. **Tie-break.** When two placements are equally defensible, choose the one where a person searching for that *job* would look first, and record the runner-up in `also_in`. A taxonomy that cannot tolerate an imperfect placement will never be finished.

## 6. Rubrics

### 6.1 Openness

"Open" is the most abused word in this ecosystem. AINL replaces it with six
testable values, adapted from the LF AI & Data
[Model Openness Framework](https://isitopen.ai/).

| Value | Test | Example |
|---|---|---|
| `open-source` | All shipped code under an OSI-approved licence. | vLLM (Apache-2.0) |
| `open-weights` | Weights downloadable under a licence with no field-of-use restriction. | Qwen (Apache-2.0) |
| `open-weights-restricted` | Weights downloadable, but the licence restricts use, scale, or downstream naming. | Llama (Community Licence) |
| `source-available` | Source readable, licence not OSI-approved. | Restate (BUSL-1.1) |
| `proprietary` | Neither source nor weights distributed. | Claude, Cursor |
| `specification` | The item is a document, not software. | MCP, A2A, C2PA |

### 6.2 Maturity

Maturity measures adoption reality, not quality and not age alone. There is no
"leader" value, by design.

| Value | Test |
|---|---|
| `emerging` | Less than about a year public, or pre-1.0 with breaking changes expected. |
| `growing` | Stable release line, named production users, active maintenance cadence. |
| `established` | Multiple years in production across many organisations, or hosted by a neutral foundation. |
| `de-facto-standard` | Competitors implement compatibility *with it*. The OpenAI API shape, MCP, PyTorch, Kubernetes and GGUF pass; merely popular projects do not. |
| `archived` | No longer maintained. Retained in the dataset, hidden by default, never deleted. |

## 7. Governance

### 7.1 Contributing an item

- One item is one pull request against `data/_src/L*.psv`. `node tools/build.mjs` must pass with zero errors before review.
- The proposer states which placement rule (§5) puts the item where they put it.
- `ai.openness` must cite the licence file. `ai.maturity` must cite evidence — a release history, a foundation listing, or a named production user.
- Self-nomination is welcome and carries no penalty. Marketing language in `description` is the most common reason a submission is sent back.

### 7.2 Lifecycle

- **Nothing is deleted.** Dead projects become `maturity: archived`. Acquisitions update `org` and keep the `id`.
- **Categories are added, never renamed.** A rename is an alias; a merge requires a redirect entry so old links survive.
- **Quarterly taxonomy review.** A category holding fewer than four items across two consecutive reviews is a merge candidate; one above about fifteen is a split candidate.
- **Layers are the stable part.** Adding or removing a layer is a major version change.

## 8. Conformance

| Level | Name | Requirement |
|---|---|---|
| **1** | Structural | Items carry all required fields, placed against published AINL subcategory identifiers. |
| **2** | Faceted | Additionally populates the complete `ai` block, so the dataset is filterable and comparable across publishers. |
| **3** | Interoperable | Additionally publishes a valid CNCF `landscape.yml` projection consumable by existing landscape tooling unchanged. |

This landscape is **Level 2 conformant** today.

## 9. Known limitations

- **It is a snapshot with a timestamp.** A layer like L7 turns over faster than any quarterly review cycle. Treat category structure as durable and item membership as perishable.
- **Coverage is uneven by construction.** Layers where the author has less direct exposure — vertical applications especially — are shallower than L5 through L9. The per-category counts make this visible rather than hiding it.
- **Some facts are inherently contested.** "First release" for a renamed project, or the openness class of a licence still being litigated, are judgement calls, and are recorded as such.
- **The L7 harness / framework / control-plane split is the most opinionated thing here.** It is also the part most likely to be proven right or wrong quickly, which is why it is stated as a rule rather than left implicit.
