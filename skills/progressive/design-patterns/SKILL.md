---
name: design-patterns
description: >-
  Two-tier software design pattern router: apply Tier A foundational defaults
  (Singleton, Adapter/Facade, Repository/Mapper, Strategy/Factory) by default,
  and gate Tier B heavy/situational patterns behind scale, business-context,
  anti-overengineering, and anti-hallucination checks.
---

# Design Patterns — Decision Router

Use this skill when designing, refactoring, or scaling domain logic, infrastructure clients, or module boundaries. See [reference.md](reference.md) for the full 23-pattern GoF + Backend Architecture catalog.

## 1. Two-Tier Pattern Policy

### Tier A — Foundational Defaults (Apply When Their Role Exists)

Apply these low-overhead patterns automatically whenever their technical role clearly exists — including in small or niche B2B apps — without creating empty wrapper files for trivial tasks:

- **Singleton (Resource & Client Reuse):** Always reuse shared infrastructure/resource instances (DB connection pools, Redis clients, config loaders, HTTP/fetcher clients, loggers, DI-scoped services) via module-level singletons or the framework's DI container (e.g., NestJS default singleton scope). Avoid repeated heavy instantiation per request, avoid unsafe mutable request/user state in module globals, and avoid hiding test isolation where unneeded.
- **Adapter / Facade Wrappers:** Always isolate third-party SDKs, UI primitives (`components/ui`), shared utilities (`utils/index.ts` barrel), and HTTP clients (`fetcher/` / `lib/apis`) behind project-owned wrapper APIs so vendor details do not leak into feature/UI layers.
- **Repository / Mapper:** Whenever a SQL/ORM layer (`drizzle-orm`, `prisma`, `sqlalchemy`, `sqlc`) is used for real domain persistence, isolate queries and row-to-domain mapping behind repository/data-access modules.
- **Strategy / Factory:** Once 2–3+ concrete behavioral variants exist (e.g., payment providers, notification channels, export formats), replace growing `if/else` or `switch` chains with a typed handler map (`Record<Key, Handler>`) or focused factory.

### Tier B — Heavy / Situational Patterns (Require Assessment Gate)

Complex or high-overhead patterns (Flyweight, Visitor, Interpreter, deep Abstract Factory hierarchies, distributed CQRS + Event Sourcing, Transactional Outbox, Saga/Orchestration) **must pass Section 2** before being proposed or implemented.

## 2. Mandatory Scale, Popularity & Business-Context Gate (Tier B)

Before proposing any Tier B pattern or structural refactor, evaluate all three axes:

1. **Business Model & Domain Popularity:** Is this a niche/specialized B2B product with predictable low-to-moderate traffic and complex domain rules, or a mass-market B2C product with high/bursty concurrency?
2. **Actual Load & Bottlenecks:** What concrete QPS, concurrency, data volume, or coupling pain is **verified in the repository** right now?
3. **Refactor Cost vs. ROI:** Does the operational/maintenance burden justify the engineering effort compared to business value?

> **Concrete Rejection Rule:** Even if a Tier B pattern scales to extreme traffic, **explicitly reject it** for a niche B2B domain with low concurrency where a clean Modular Monolith, Tier A defaults (`Singleton` for connections/clients, `Repository`, `Strategy`, `Adapter`), and indexed SQL solve the problem at a fraction of the cost.

### Adaptive Two-Stage "Grill-Me" Clarification

When expected load, business model, or refactor tolerance is unclear from the codebase/prompt, clarify in two stages:

- **Stage 1 — Plain, Non-Technical Questions First (2–3 questions max):**
  - _Load & audience:_ Is usage predictable and low-to-moderate (e.g., internal tool or B2B) or high-concurrency mass-market (B2C)?
  - _Data & failure sensitivity:_ Would duplicate actions or brief delays cause real business harm (payments, inventory, order finalization)?
  - _Delivery vs. investment:_ Is the priority staying lean and easy to maintain right now, and are there any specific tools or technologies you already want to use?
  - **Never lead with technical buzzwords** (e.g., do **not** open with _"Do you want to split this into Go + NestJS microservices behind a load balancer?"_).
- **Stage 2 — Fluency-Gated Technical Follow-Up (Only If Signaled):**
  - Inspect the user's prompt and Stage 1 replies for technical signals (naming frameworks, queues/workers, caching layers, DB locking/transactions, QPS/latency targets, monorepo/polyrepo boundaries, or specific patterns).
  - **No technical signals:** Keep the conversation in plain language, select the right patterns automatically (applying Tier A defaults and rejecting unjustified Tier B complexity), and present a clear, jargon-light summary before editing.
  - **Technical fluency signaled:** Ask 1–2 targeted technical follow-up questions tailored to their stack and bottleneck (e.g., idempotency/consistency guarantees, sync vs. async boundaries, cache invalidation, or module/contract interfaces) before finalizing the plan.

## 3. Anti-Overengineering, Anti-Hallucination & Harness Non-Interference Rules

- **Anti-Overengineering:** Require concrete codebase evidence before introducing abstractions; prefer plain functions, composition, discriminated unions (`type` aliases), and typed maps over deep inheritance.
- **Anti-Hallucination:** Ground every recommendation in verified file paths, dependencies, schemas, and routes inspected in the repo. Never invent nonexistent bottlenecks, metrics, packages, or framework APIs. Tag any unverified assumption (e.g., traffic/SLA not stated by user) as `[Unverified — confirm with user]`.
- **Harness Non-Interference:** Stay strictly within requested scope without overwriting unrelated agent harness configurations (`.agents/skills/*`, `.cursor/rules/*`, `.claude/*`, or custom hooks).
- **Mandatory Pre-Edit Output:** Before modifying code for a pattern refactor, present a concise **Recommendation & Trade-off Summary**:
  1. **Foundational Patterns Applied (Tier A)**
  2. **Chosen Upgrade Pattern / Design (and why)**
  3. **Intentionally Rejected Patterns & Why**
  4. **Estimated Refactor Scope (files/layers affected)**

## 4. Symptom-to-Pattern Quick Mapping

| Layer        | Observed Symptom in Repo                                                                | Recommended Pattern                                              |  Tier  |
| :----------- | :-------------------------------------------------------------------------------------- | :--------------------------------------------------------------- | :----: |
| **Frontend** | Direct external UI/util/HTTP imports in pages/features                                  | **Adapter / Facade** (`components/ui`, `utils`, `fetcher`)       | Tier A |
| **Frontend** | Growing `switch(type)` rendering or formatting variants                                 | **Strategy** (`Record<Kind, Component/Fn>`)                      | Tier A |
| **Frontend** | Multi-step form/wizard with tangled boolean flags (`isLoading`, `isEditing`, `isError`) | **State** (discriminated union transition table)                 | Tier B |
| **Backend**  | New DB/Redis/HTTP client instantiated inside every route/handler                        | **Singleton** (module-scoped or DI container)                    | Tier A |
| **Backend**  | ORM/SQL queries mixed inside controllers/routes/use-cases                               | **Repository / Mapper**                                          | Tier A |
| **Backend**  | Webhook/retry/payment endpoints risking duplicate side effects                          | **Idempotency Key**                                              | Tier B |
| **Backend**  | Need guaranteed event publish alongside DB commit across services                       | **Transactional Outbox** (only when broker/multi-service exists) | Tier B |

## 5. Repo Guardrails & Terse Post-Task Reporting

- Align with `.agents/skills/solid/SKILL.md`, `.agents/skills/clean-architecture/SKILL.md`, and `.agents/skills/project-structure/SKILL.md`.
- Use TypeScript `type` aliases over `interface`, `kebab-case` filenames, and run `zealakit check --json` after structural changes.
- **Terse reporting:** Strip filler prose after completing work (`Changed:` / `Verified:` / `Notes / Next:`, omitting `Notes / Next:` if none), while keeping Stage 1/2 clarifying questions natural and pre-edit trade-off bullets, file paths, commands, and diagnostics exact.
