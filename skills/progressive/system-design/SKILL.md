---
name: system-design
description: >-
  Pragmatic system architecture router & quantitative 6-dimension readiness rubric: enforce a Two-Phase Discovery Gate and Scale & Business-Context Gate before scaffolding or upgrading from a Modular Monolith to caching, async queues, or service extraction, with anti-overengineering and anti-hallucination guardrails.
---

# System Design — Decision Router

Use this skill when an application is evolving toward higher load, background processing, caching, multi-service boundaries, or stricter reliability requirements. See [reference.md](reference.md) for the full playbook with scale thresholds.

## 1. Mandatory Scale, Popularity & Business-Context Gate

Never jump straight to distributed architecture. Before proposing Tier B infrastructure (Redis caches, message queues, separate microservices, read replicas), evaluate:

1. **Business Model & Domain Popularity:**
   - **Niche / Specialized B2B** (predictable, low-to-moderate traffic, complex business rules) vs. **Mass-Market B2C / Public API** (high/bursty concurrency).
2. **Actual Load & Verified Bottlenecks:**
   - Concrete QPS, concurrent users, dataset size, and latency/throughput bottlenecks **observed in the repo or stated by the user** — never hypothetical "millions of users".
3. **Operational Budget, Team Size & Refactor ROI:**
   - Extra infra (brokers, cache invalidation, distributed tracing, cross-service deploys) carries ongoing cost.

> **Concrete Rejection & Opt-In Rule:** Even if distributed caching, event buses, or microservices scale to extreme traffic, **explicitly reject them** for small-to-medium apps where a clean Modular Monolith, Tier A `design-patterns` defaults (`Singleton` connection pools/clients, `Repository`, `Strategy`, `Adapter`), and indexed SQL solve the problem cleanly. Multi-service splits and extra protocols (`eventbus`, `eventbus-redis`, `grpc`, `realtime`, `graphql`) are **strictly opt-in**—only adopt them when explicitly requested by the user or a Solution Architect (SA) for verified needs, **or** when explicitly requested for **learning, research, or experimentation** (honor learning requests directly while labeling scope as experimental/learning).

### Two-Phase Discovery Gate ("Grill-Me" Clarification)

Never jump straight to architecture evaluation or scaffolding when the user only gives a vague business idea or drops 1–2 isolated technology buzzwords. Clarify in two phases before scoring or scaffolding:

- **Phase A (Stage 1) — Business & Scope Clarity (2–3 plain, non-technical questions max):**
  - _Business goal & workflows:_ Who uses this, what are the core workflows, and is this a UI prototype/demo or a production system?
  - _Load & audience:_ Is usage predictable and low-to-moderate (e.g., internal/B2B) or high-concurrency mass-market (B2C)?
  - _Data & failure sensitivity:_ Would duplicate actions or brief delays cause real business harm (payments, inventory, order finalization)?
  - **Never lead with technical buzzwords** (e.g., do **not** open with _"Do you want to split this into Go + NestJS microservices behind a load balancer?"_).
- **Phase B (Stage 2) — Technical & Operational Clarity:**
  - Once Phase A business intent is clear, check for missing technical/operational constraints: preferred language/ecosystem, deployment target, team size, expected scale, and existing infra/integrations.
  - For **mobile / React Native** targets, run the 4-question runtime check before picking a template: (1) native depth & custom SDKs lacking Expo Config Plugins, (2) binary size/startup footprint or embedding into an existing native host app, (3) local/CI Xcode + Android Studio capacity vs. lean Expo CNG (`app.json`), and (4) OTA update workflow (`expo-updates` vs. store-only). Default to Expo CNG (`react-native`) for standalone product velocity, recommend Bare RN (or explicit `expo prebuild` with strict `ios/`/`android/` agent guardrails) for unsupported native SDKs or tight binary/Gradle/Podfile control, and recommend `lynx` for lightweight startup, dual-thread isolation, or native host-app embedding.
  - If critical technical choices are unspecified or ambiguous, ask 1–2 targeted follow-up questions calibrated to user fluency (plain options if non-technical; concrete technical trade-offs if technical fluency is signaled) instead of silently guessing.
- **Stop Condition:** Exit `grill-me` and run the **System Design Evaluation Rubric** only when both business scope and technical baseline are clear.

## 2. Upgrade Path Progression & Microservices Readiness (Earn Each Stage)

> **Microservices Scope Note:** **Zealakit does not currently scaffold full microservices topologies.** When future growth is anticipated, structure the monolith with **clear domain module boundaries**, **explicit contracts (`packages/contracts` or `contracts/openapi.yaml`)**, and **stateless service interfaces** so extracting services later does not require a rewrite.

1. **Stage 1 — Clean Modular Monolith (Default):**
   - Domain module boundaries, `Singleton` DB/HTTP clients, `Repository` data access, and targeted SQL indexes inside one deployable unit.
2. **Stage 2 — Caching & Read/Pagination Optimization:**
   - Cursor/keyset pagination, query projection/denormalized reads, and TTL caching only on verified hot/expensive reads.
3. **Stage 3 — Async Background Jobs / Queues + Idempotency:**
   - Offload slow/flaky work (emails, webhooks, media/PDF, batch syncs) with idempotent handlers, bounded retries, and dead-letter handling.
4. **Stage 4 — Shared Contracts & Service Extraction (`monorepo` / `polyrepo`):**
   - Split services only when independent scaling, language/runtime needs, or team ownership boundaries require it, backed by `packages/contracts` or `contracts/openapi.yaml`.

## 3. System Design Evaluation Rubric (Thước đo đánh giá dựng system)

Before running `zealakit create` / `--stack` or applying major structural changes, score the proposed architecture across all **6 dimensions (1–5 scale, 30 points max)** using the anchors and red flags in [reference.md](reference.md) (Section 7):

1. **Requirement & Domain Fit:** Matches real business complexity without over-engineering (YAGNI) or under-engineering.
2. **Data & State Modeling:** Database engine, schema ownership, consistency/transaction boundaries, and caching boundaries are clearly defined.
3. **Scalability & Bottleneck Awareness:** Expected load, concurrency, and growth bottlenecks are identified with realistic mitigation paths.
4. **Maintainability & Modularity (Microservices-Ready Boundaries):** Domain modules, explicit contracts, and inward dependencies are decoupled enough to evolve or extract later.
5. **Operational & Deployment Simplicity:** Topology (`single`, `monorepo`, `polyrepo`, Docker/CI) matches team size and DevOps capacity.
6. **Security & Reliability Baseline:** Authn/authz, edge input validation, `.env`/secret handling, and failure modes (timeouts/idempotency) are accounted for.

### Scoring & Gate Thresholds

- **Hard Per-Dimension Gate (`<= 2`):** Any single dimension scoring **`<= 2`** **blocks** `zealakit create` / `--stack` and triggers targeted refinement (re-entering `grill-me` or revising the architecture) before scaffolding.
- **Total Score Bands (mutually exclusive & exhaustive):**
  - **`24–30` and all dimensions `>= 4`:** **Ready to Scaffold** — proceed to `plan` / `plan_stack`.
  - **`18–28` with all dimensions `>= 3` and at least one dimension `= 3`:** **Conditional Pass** — proceed only after logging explicit `[Unverified — confirm with user]` assumptions and short-term follow-ups for each `3`-scored dimension.
  - **`< 18` or any dimension `<= 2`:** **Blocked — Refine First** — resolve weak dimensions before running any scaffold command.

### Mandatory Pre-Scaffold Evaluation Output Template

Render this compact evaluation after `grill-me` finishes and before running `zealakit plan` / `create` / `--stack`:

```markdown
### Tech & Topology Evaluation

- **Topology & Stack:** `<single | monorepo | polyrepo>` — `<template(s)>` + `<key recipes>`
- **Why It Fits:** <1–2 concise bullets tied to Phase A/B answers>
- **Rejected Alternatives:** <what was ruled out & why>
- **Microservices Readiness:** <module/contract boundary note; Zealakit defaults to a single modular monolith over HTTP and keeps `protocol` recipes (`eventbus`, `eventbus-redis`, `grpc`, `realtime`, `graphql`) and `contracts/` (`openapi-json-schema`, `protobuf-grpc`, `asyncapi-events`, `graphql-sdl`) strictly opt-in for explicit SA/user requests or learning/experimentation>

### System Design Evaluation Rubric

| # | Dimension | Score (1–5) | Key Rationale / Evidence | Risk / Follow-up |
| --- | --- | :-: | --- | --- |
| 1 | Requirement & Domain Fit | X/5 | ... | ... |
| 2 | Data & State Modeling | X/5 | ... | ... |
| 3 | Scalability & Bottleneck Awareness | X/5 | ... | ... |
| 4 | Maintainability & Modularity | X/5 | ... | ... |
| 5 | Operational & Deployment Simplicity | X/5 | ... | ... |
| 6 | Security & Reliability Baseline | X/5 | ... | ... |
|  | **Total** | **XX/30** | **Gate:** `Ready` / `Conditional Pass` / `Blocked (<=2)` |  |
```

## 4. Anti-Overengineering & Anti-Hallucination Rules

- **Ground every recommendation** in actual files, schemas, routes, and dependencies inspected in the repo. Never invent nonexistent metrics or packages.
- **Tag assumptions explicitly:** Mark any unverified traffic/SLA/dataset estimate as `[Unverified — confirm with user]`.
- **Mandatory Pre-Edit Output:** Before modifying architecture, present a concise **Recommendation & Trade-off Summary**:
  1. **Foundational Defaults Preserved** (`Singleton` pools/clients, `Repository`, wrapper boundaries)
  2. **Chosen Architecture Stage / Upgrade (and verified trigger)**
  3. **Intentionally Rejected Alternatives & Why**
  4. **Estimated Refactor & Operational Scope**

## 5. Repo Guardrails & Terse Post-Task Reporting

- Align multi-app splits with `zealakit create --stack ... --mode monorepo|polyrepo`.
- Preserve `.agents/skills/project-structure/SKILL.md` and `.agents/skills/clean-architecture/SKILL.md`, and run `zealakit check --json` after structural changes.
- **Terse reporting:** Strip filler prose after completing work (`Changed:` / `Verified:` / `Notes / Next:`, omitting `Notes / Next:` if none), while keeping Stage 1/2 clarifying questions natural and pre-edit trade-off bullets, file paths, commands, and diagnostics exact.
