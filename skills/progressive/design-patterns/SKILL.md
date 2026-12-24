---
name: design-patterns
description: Two-tier design pattern router (Tier A defaults: Singleton/Adapter/Repository/Strategy; Tier B gated by scale & ROI).
---

# Design Patterns — Decision Router

Full 23-pattern GoF + Backend catalog: [reference.md](reference.md) (lazy-load only when needed).

## 1. Two-Tier Policy

- **Tier A (defaults when role exists; no empty wrappers):**
  - **Singleton:** Reuse DB pools, Redis/HTTP clients, config, loggers, DI singletons. No mutable per-request globals.
  - **Adapter / Facade:** Wrap third-party SDKs, UI primitives (`components/ui`), utils (`utils/index.ts`), and HTTP clients (`fetcher/` / `lib/apis`).
  - **Repository / Mapper:** Isolate SQL/ORM queries (`drizzle-orm`, `prisma`, `sqlalchemy`, `sqlc`) and row-to-domain mapping.
  - **Strategy / Factory:** Replace growing `if/else` or `switch` (2–3+ variants) with `Record<Key, Handler>` or focused factory.
- **Tier B (gated by Section 2):** Flyweight, Visitor, Interpreter, deep Abstract Factory hierarchies, CQRS + Event Sourcing, Transactional Outbox, Saga/Orchestration.

## 2. Tier B Assessment Gate

Evaluate before proposing Tier B patterns: (1) niche B2B vs. bursty B2C, (2) concrete repo-verified load/coupling pain, (3) refactor/ops cost vs. ROI.

> **Rejection rule:** Reject Tier B for low-concurrency B2B where Modular Monolith + Tier A + indexed SQL suffice.

When scope/load/tech is unclear, run `grill-me` (Phase A / Stage 1: 2–3 plain business questions — **Never lead with technical buzzwords**; Phase B / Stage 2: 1–2 targeted technical follow-ups) and stop until both are clear.

## 3. Guardrails & Pre-Edit Summary

- **Anti-overengineering:** Prefer plain functions, composition, `type` unions, and typed maps over inheritance.
- **Anti-hallucination:** Cite inspected files/deps/routes only; tag unverified estimates `[Unverified — confirm with user]`.
- **Non-interference:** Never overwrite unrelated harness files (`.agents/skills/*`, `.cursor/rules/*`, `.claude/*`).
- **Pre-edit summary:** (1) Tier A applied, (2) chosen upgrade & trigger, (3) rejected patterns & why, (4) affected files/layers.

## 4. Symptom Mapping

| Layer | Symptom | Pattern | Tier |
| :-- | :-- | :-- | :-: |
| FE | Direct external UI/util/HTTP imports in features | Adapter / Facade (`components/ui`, `utils`, `fetcher`) | A |
| FE | Growing `switch(type)` variants | Strategy (`Record<Kind, Component/Fn>`) | A |
| FE | Tangled wizard boolean flags | State (discriminated union table) | B |
| BE | Per-request DB/Redis/HTTP client creation | Singleton (module/DI) | A |
| BE | ORM/SQL mixed into controllers/use-cases | Repository / Mapper | A |
| BE | Webhook/retry/payment duplicate side effects | Idempotency Key | B |
| BE | Atomic event publish + DB commit across services | Transactional Outbox (broker required) | B |

## 5. Conventions

- Align with `.agents/skills/{solid,clean-architecture,project-structure}/SKILL.md`; prefer `type` over `interface`, `kebab-case`, and `zealakit check --json`.
- **Terse reporting:** `Changed:` / `Verified:` / `Notes / Next:` (omit if none); full prose for file writes, security warnings, P0 blockers, and approval prompts; keep questions, trade-offs, paths, commands, and diagnostics exact.
