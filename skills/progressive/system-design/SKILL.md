---
name: system-design
description: >-
  Pragmatic system architecture router: enforce a Scale & Business-Context Gate
  before upgrading from a Modular Monolith to caching, async queues, or service
  extraction, with anti-overengineering and anti-hallucination guardrails.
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

> **Concrete Rejection Rule:** Even if distributed caching, event buses, or microservices scale to extreme traffic, **explicitly reject them** for a niche B2B app with low concurrency where a clean Modular Monolith, Tier A `design-patterns` defaults (`Singleton` connection pools/clients, `Repository`, `Strategy`, `Adapter`), and indexed SQL solve the problem cleanly.

### Adaptive Two-Stage "Grill-Me" Clarification

When expected traffic, data volume, SLA, or operational tolerance is unclear, clarify in two stages:

- **Stage 1 — Plain, Non-Technical Questions First (2–3 questions max):**
  - _Load & audience:_ Is usage predictable and low-to-moderate (e.g., internal/B2B) or high-concurrency mass-market (B2C)?
  - _Data & failure sensitivity:_ Would duplicate actions or brief delays cause real business harm (payments, inventory, order finalization)?
  - _Delivery vs. investment:_ Is the priority staying lean and easy to maintain now, and are there any specific tools or technologies you already want to use?
  - **Never lead with technical buzzwords** (e.g., do **not** open with _"Do you want to split this into Go + NestJS microservices behind a load balancer?"_).
- **Stage 2 — Fluency-Gated Technical Follow-Up (Only If Signaled):**
  - Inspect the user's prompt and Stage 1 answers for concrete technical signals (frameworks, queues/workers, caching layers, DB locking/transactions, QPS/latency targets, monorepo/polyrepo boundaries, or architecture patterns).
  - **No technical signals:** Keep the conversation in plain language, pick the right stage automatically (defaulting to a clean Modular Monolith + Tier A defaults and rejecting heavy Tier B infra when unjustified), and present a clear, jargon-light summary before editing.
  - **Technical fluency signaled:** Ask 1–2 targeted technical follow-ups tailored to their stack and bottleneck (e.g., consistency/idempotency guarantees, sync vs. async worker boundaries, cache invalidation strategy, or service/contract interfaces) before finalizing the plan.

## 2. Upgrade Path Progression (Earn Each Stage)

1. **Stage 1 — Clean Modular Monolith (Default):**
   - Domain module boundaries, `Singleton` DB/HTTP clients, `Repository` data access, and targeted SQL indexes inside one deployable unit.
2. **Stage 2 — Caching & Read/Pagination Optimization:**
   - Cursor/keyset pagination, query projection/denormalized reads, and TTL caching only on verified hot/expensive reads.
3. **Stage 3 — Async Background Jobs / Queues + Idempotency:**
   - Offload slow/flaky work (emails, webhooks, media/PDF, batch syncs) with idempotent handlers, bounded retries, and dead-letter handling.
4. **Stage 4 — Shared Contracts & Service Extraction (`monorepo` / `polyrepo`):**
   - Split services only when independent scaling, language/runtime needs, or team ownership boundaries require it, backed by `packages/contracts` or `contracts/openapi.yaml`.

## 3. Anti-Overengineering & Anti-Hallucination Rules

- **Ground every recommendation** in actual files, schemas, routes, and dependencies inspected in the repo. Never invent nonexistent metrics or packages.
- **Tag assumptions explicitly:** Mark any unverified traffic/SLA/dataset estimate as `[Unverified — confirm with user]`.
- **Mandatory Pre-Edit Output:** Before modifying architecture, present a concise **Recommendation & Trade-off Summary**:
  1. **Foundational Defaults Preserved** (`Singleton` pools/clients, `Repository`, wrapper boundaries)
  2. **Chosen Architecture Stage / Upgrade (and verified trigger)**
  3. **Intentionally Rejected Alternatives & Why**
  4. **Estimated Refactor & Operational Scope**

## 4. Repo Guardrails & Terse Post-Task Reporting

- Align multi-app splits with `zealakit create --stack ... --mode monorepo|polyrepo`.
- Preserve `.agents/skills/project-structure/SKILL.md` and `.agents/skills/clean-architecture/SKILL.md`, and run `zealakit check --json` after structural changes.
- **Terse reporting:** Strip filler prose after completing work (`Changed:` / `Verified:` / `Notes / Next:`, omitting `Notes / Next:` if none), while keeping Stage 1/2 clarifying questions natural and pre-edit trade-off bullets, file paths, commands, and diagnostics exact.
