# System Design — Architecture Playbook

Detailed reference for each system-design capability, paired with its **Minimum Scale Threshold** and **When NOT to Use**.

---

## 1. Data Modeling, Indexing & Pagination

- **Targeted Composite Indexes:**
  - _Minimum scale threshold:_ Any table exceeding ~10k rows or serving latency-sensitive filtered/sorted queries.
  - _When NOT to use:_ Write-heavy append-only logs on unqueried columns (every index slows writes).
  - _Practice:_ Match index column order to equality predicates first, range/sort columns second (`(tenant_id, status, created_at DESC)`).
- **Cursor / Keyset Pagination:**
  - _Minimum scale threshold:_ Tables >50k rows or infinite-scroll/feed endpoints where deep `OFFSET` degrades linearly.
  - _When NOT to use:_ Small admin tables (<5k rows) needing arbitrary page-number jumps.
- **Short Transactions:**
  - _Always apply:_ Never hold DB transactions open across outbound HTTP/AI/payment calls; perform external I/O before or after the transaction (or via idempotent worker jobs).
- **Distributed / Microservice DBs:** See Section 8 (`Microservice & Distributed Database Checklist`) for opt-in Stage 4 architectures.

---

## 2. Caching & Invalidation

- **In-Process Bounded TTL / LRU Cache:**
  - _Minimum scale threshold:_ Single-instance app with repeated expensive reads (config, small lookup tables, computed aggregates).
  - _When NOT to use:_ Multi-instance deployments requiring strict cross-node consistency, or unbounded maps that leak memory.
- **Distributed Cache (Redis):**
  - _Minimum scale threshold:_ Multi-instance backend with verified read/DB-CPU bottleneck (>70% DB CPU on repeatable reads or >500–1,000 req/s hot-key traffic).
  - _When NOT to use:_ Niche B2B apps with <50 req/s where a single indexed Postgres/SQLite instance serves reads in <5ms; caching adds stale-data bugs and infra cost.
- **Cache-Aside + Stampede Protection:**
  - Always set explicit TTLs, invalidate on write where staleness is unacceptable, and ensure graceful fallback to DB if Redis is unreachable.

---

## 3. Async Workers, Queues & Dead-Letter Queues (DLQ)

- **Background Job Queue:**
  - _Minimum scale threshold:_ Any user request triggering slow (>300–500ms) or failure-prone external work (emails, webhooks, PDF/media processing, bulk imports).
  - _When NOT to use:_ Fast, transactional DB mutations where the client needs the immediate committed result.
- **Idempotency & Retries:**
  - Pair every job/webhook consumer with an idempotency key (`job_id` or `event_id`), exponential backoff with jitter, bounded `maxAttempts`, and a DLQ for manual inspection/replay.

---

## 4. Rate Limiting & Resilience

- **Token Bucket / Sliding Window Rate Limiter:**
  - _Minimum scale threshold:_ Public-facing APIs, auth/OTP endpoints (brute-force protection), or expensive AI/export routes.
  - _When NOT to use:_ Internal service-to-service endpoints behind private networking with trusted callers.
- **Timeouts, Retries & Circuit Breakers:**
  - _Timeouts:_ Always set explicit connect + request timeouts on every outbound HTTP/DB/RPC call (`Singleton` configured client).
  - _Retries:_ Retry only idempotent operations (`GET`, or mutations with an `Idempotency-Key`) on transient `429`/`5xx`/network errors.
  - _Circuit Breakers:_ Add only when an unreliable downstream dependency can exhaust worker threads/connections under outage.

---

## 5. API Contracts (`monorepo` / `polyrepo`)

- **Shared Contract Boundary:**
  - _Minimum scale threshold:_ 2+ apps/services (`web` + `api`, or cross-ecosystem Node/Go/Python services).
  - _Practice:_
    - `monorepo`: Share TypeScript DTO/validation schemas in `packages/contracts/`.
    - `polyrepo`: Version OpenAPI / JSON Schema specs in `contracts/openapi.yaml` and validate at ingress.
  - _When NOT to use:_ Single-repo full-stack app (`next`, `nuxt`, `vite-react` local-only) with no external service boundary.

---

## 6. Observability

- **Structured Logging + Correlation IDs:**
  - _Always apply (zero infra overhead):_ Attach `requestId` / `traceId` to logs via a `Singleton` logger and log errors with context (never log secrets/tokens/PII).
- **Metrics & Distributed Tracing (OpenTelemetry):**
  - _Minimum scale threshold:_ Multi-service architectures or production SLAs requiring p95/p99 latency, error rate, and queue depth alerting.
  - _When NOT to use:_ Early-stage single-service apps where structured logs + healthcheck endpoint (`/health`) are sufficient.

---

## 7. System Design Evaluation Rubric — Scoring Anchors & Red Flags

Use these anchors when scoring each of the 6 dimensions (`1–5`). Any dimension at `1–2` **blocks** scaffolding until refined.

### 1. Requirement & Domain Fit

- **1–2 (Blocked / Red Flag):** Over-engineered distributed infra (Kafka, Redis cluster, microservices) for a low-concurrency production app or UI demo without explicit SA/user justification or an explicit learning/experimentation goal; blindly defaulting to Expo CNG when custom native SDKs (without config plugins), strict binary-size limits, or native host-app embedding require Bare RN; or frontend-only SPA chosen for multi-user/server-authoritative workflows.
- **3 (Conditional):** Core workflows fit the chosen template, with 1–2 minor scope assumptions tagged `[Unverified — confirm with user]`.
- **4–5 (Strong):** Stack directly matches verified business workflows, delivery target (prototype vs. production), and YAGNI principles.
- _Remediation:_ Re-run Phase A `grill-me` questions; downgrade to `vite-react`/`next` or modular monolith if infra is premature.

### 2. Data & State Modeling

- **1–2 (Blocked / Red Flag):** Persistent multi-user app with no DB/ORM decision, unclear schema ownership, or long-running DB transactions held across external HTTP/AI calls.
- **3 (Conditional):** Primary DB/ORM chosen (`drizzle-orm`, `prisma`, `sqlalchemy`, `sqlc`) with basic schema boundaries; caching/migration strategy noted as follow-up.
- **4–5 (Strong):** Clear schema ownership, transaction boundaries, composite index plan for hot filters, and explicit caching/state boundaries.
- _Remediation:_ Define primary store, entity ownership, and short-transaction boundaries before `zealakit create`.

### 3. Scalability & Bottleneck Awareness

- **1–2 (Blocked / Red Flag):** Unbounded `OFFSET` pagination or synchronous >500ms external I/O on hot paths, or speculative "millions of users" scaling without verified load numbers.
- **3 (Conditional):** Expected load/concurrency estimated (`[Unverified — confirm with user]` where needed) with a clear Stage 1–3 upgrade trigger.
- **4–5 (Strong):** Concrete QPS/dataset expectations, identified hot paths, and proportional mitigations (cursor pagination, bounded TTL cache, or idempotent async jobs).
- _Remediation:_ Clarify expected load/latency in Phase B; document concrete upgrade triggers instead of premature infra.

### 4. Maintainability & Modularity (Microservices-Ready Boundaries)

- **1–2 (Blocked / Red Flag):** Cross-module direct DB table coupling, business logic mixed into HTTP handlers/UI components, or no shared contract boundary across FE/BE.
- **3 (Conditional):** Uses Zealakit's `clean-architecture` / `project-structure` boundaries; contract schema (`packages/contracts` or `contracts/openapi.yaml`) planned.
- **4–5 (Strong):** Strict inward dependency direction, narrow consumer-owned ports, stateless service interfaces, and explicit contract boundaries ready for future service extraction without a rewrite.
- _Remediation:_ Enforce `domain/` / `application/` / `infrastructure/` separation and add `packages/contracts` or `contracts/openapi.yaml` via `--stack`.

### 5. Operational & Deployment Simplicity

- **1–2 (Blocked / Red Flag):** Choosing `polyrepo` or multi-service Docker/orchestration for a solo/small team iterating rapidly on a single Node stack; or choosing `--mode monorepo` for non-Node backends (unsupported).
- **3 (Conditional):** Topology (`single`, `monorepo`, `polyrepo`) matches team size and ecosystem constraints; basic `.env` and dev scripts wired.
- **4–5 (Strong):** Topology, package manager, linter (`oxc` default for Node), and optional `--docker` / CI match team DevOps capacity with zero unnecessary moving parts.
- _Remediation:_ Consolidate to `single` or Node `monorepo` for small teams, or switch to `--mode polyrepo` when mixing Node + Go/Python/Rust.

### 6. Security & Reliability Baseline

- **1–2 (Blocked / Red Flag):** Multi-user app with no authn/authz plan, secrets hardcoded outside `.env`, missing edge input validation, or outbound HTTP/payment webhooks lacking timeouts and idempotency keys.
- **3 (Conditional):** Auth recipe (`better-auth`, `nest-auth`, or JWT guard) and `.env.example` planned; retry/timeout defaults noted.
- **4–5 (Strong):** Edge DTO validation, auth verified at transport boundary, `.env` gitignored, explicit outbound timeouts, and idempotency keys on non-idempotent mutations/webhooks.
- _Remediation:_ Add auth recipe/boundary, Zod/Pydantic/validator edge parsing, and `Singleton` client timeouts before scaffolding.

---

## 8. Microservice & Distributed Database Checklist (Opt-In Stage 4 Only)

Apply only when moving to `distributed-microservices` (Stage 4):

- **Database-per-service ownership:** Each service owns its private schema/store exclusively — zero cross-service foreign keys and zero shared write tables; reference foreign records via opaque IDs, contracts, or domain events.
- **Saga & compensation boundaries:** Replace distributed transactions (2PC) with explicit transactional outbox + choreography/orchestration sagas and compensating actions for partial failures.
- **Read-replica lag tolerance:** Explicitly declare which reads tolerate eventual replica lag vs. require primary routing (read-your-own-writes immediately after mutation).
- **DLQ & replay idempotency:** Pair every async consumer with `event_id` / `idempotency_key` deduplication, bounded retries with jitter, and a dead-letter queue for manual inspection and safe replay.
