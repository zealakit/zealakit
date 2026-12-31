---
name: system-design
description: Pragmatic architecture router & 6-dimension readiness rubric (Two-Phase Discovery Gate, Scale Gate, anti-overengineering).
---

# System Design — Decision Router

Load [reference.md](reference.md) only when detailed scale thresholds or rubric anchors are needed.

## 1. Scale & Business-Context Gate

Before proposing Tier B infra (Redis cache, queues, microservices, read replicas), verify:

1. **Business model:** Niche B2B (predictable, low-to-moderate traffic) vs. mass-market B2C/public API (bursty/high concurrency).
2. **Verified load:** Actual QPS, concurrency, dataset size, and bottlenecks observed in repo or stated by user — never hypothetical "millions of users".
3. **ROI:** Ongoing infra cost (brokers, cache invalidation, tracing, cross-service deploys) vs. value.

> **Rejection & Opt-In Rule:** Reject distributed caches, event buses, and microservices for small-to-medium apps where a Modular Monolith + Tier A defaults (`Singleton`, `Repository`, `Strategy`, `Adapter`) + indexed SQL suffice. Multi-service splits and `protocol` recipes (`eventbus`, `eventbus-redis`, `grpc`, `realtime`, `graphql`) are **strictly opt-in** (explicit SA/user request, or learning/experimentation labeled accordingly).

### Two-Phase Discovery Gate (`grill-me`)

On vague ideas or isolated buzzwords, clarify in two phases before scoring/scaffolding:

- **Phase A (2–3 plain questions, no jargon):** Users/core workflows (prototype vs. prod), audience/load (B2B vs. B2C), failure sensitivity (payments/inventory/orders).
- **Phase B (1–2 targeted follow-ups calibrated to user fluency):** Language/ecosystem, deploy target, team size, scale, integrations. For **mobile/React Native**, run the 4-question check: (1) native SDKs lacking Expo Config Plugins, (2) binary size/startup or host-app embedding, (3) local/CI Xcode+Android Studio vs. Expo CNG (`app.json`), (4) OTA (`expo-updates` vs. store-only). Default Expo CNG (`react-native`); recommend Bare RN / `expo prebuild` (with strict `ios/`/`android/` guardrails) when required.
- **Stop Condition:** Exit into the rubric only when both business scope and tech baseline are clear.

## 2. Upgrade Stages (Monolith-First)

> **Scope note:** Zealakit does not currently scaffold full microservices topologies; use clear module boundaries + `contracts/` (`packages/contracts` or `contracts/openapi.yaml`) for future extraction.

1. **Stage 1 — Modular Monolith (default):** Module boundaries, `Singleton` clients/pools, `Repository`, indexed SQL.
2. **Stage 2 — Read/Cache:** Keyset pagination, projections, TTL cache only on verified hot reads.
3. **Stage 3 — Async Jobs:** Queues + idempotency + bounded retries + DLQ for slow/flaky work (email, webhooks, media/PDF, syncs).
4. **Stage 4 — Service Extraction (`monorepo`/`polyrepo`):** Only for independent scaling, runtime needs, or team ownership backed by shared contracts.

## 3. 6-Dimension Readiness Rubric (1–5 each, max 30)

Score before `zealakit create` / `--stack` (anchors in [reference.md](reference.md) §7):

1. Requirement & Domain Fit (no YAGNI bloat or under-engineering)
2. Data & State Modeling (DB, ownership, transactions, cache bounds)
3. Scalability & Bottleneck Awareness (realistic load & mitigations)
4. Maintainability & Modularity (inward deps, microservices-ready contracts)
5. Operational & Deployment Simplicity (`single`/`monorepo`/`polyrepo`, Docker/CI vs. team)
6. Security & Reliability Baseline (auth, edge validation, `.env`/secrets, timeouts/idempotency)

- **Hard Gate (`<= 2`):** Any dimension `<= 2` **blocks** scaffolding — refine first.
- **Bands:** `24–30` (all `>= 4`): **Ready**; `18–28` (all `>= 3`, any `= 3`): **Conditional Pass** (log `[Unverified — confirm with user]` assumptions + follow-ups); `< 18` or any `<= 2`: **Blocked**.

```markdown
### Tech & Topology Evaluation

- **Topology & Stack:** `<single | monorepo | polyrepo>` — `<template(s)>` + `<recipes>`
- **Why It Fits:** <1–2 bullets tied to Phase A/B>
- **Rejected Alternatives:** <ruled out & why>
- **Microservices Readiness:** <module/contract boundary; `protocol` recipes strictly opt-in>

### System Design Evaluation Rubric

| # | Dimension | Score | Rationale / Evidence | Risk / Follow-up |
| --- | --- | :-: | --- | --- |
| 1–6 | <6 dimensions above> | X/5 | ... | ... |
|  | **Total** | **XX/30** | **Gate:** `Ready` / `Conditional Pass` / `Blocked (<=2)` |  |
```

## 4. Guardrails & Reporting

- Ground recommendations in inspected files/schemas/deps; never invent metrics or packages; tag estimates `[Unverified — confirm with user]`.
- Pre-edit output: (1) Tier A defaults preserved, (2) chosen stage + verified trigger, (3) rejected alternatives, (4) refactor/ops scope.
- Keep `.agents/skills/{project-structure,clean-architecture}/SKILL.md` intact; run `zealakit check --json` after structural edits.
- **Terse reporting:** `Changed:` / `Verified:` / `Notes / Next:` (omit if none); full prose for file writes, security warnings, P0 blockers, and approval prompts; keep clarifying questions, trade-offs, paths, commands, and diagnostics exact.
