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
