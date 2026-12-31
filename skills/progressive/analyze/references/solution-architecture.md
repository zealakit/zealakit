# Solution Architecture Checklist (`arch`)

Use lazily during `analyze` / `plan` before scaffolding or cross-boundary refactors.

## Checklist

1. **Module & Service Boundaries:** define domain ownership, allowed dependency directions, and public contracts (default to modular monolith unless scale/isolation earns extraction).
2. **Auth, AuthZ & RBAC:** specify identity source, tenant isolation, role/permission matrix, and fail-closed default deny on every mutating endpoint.
3. **Database & Storage Trade-offs:** record consistency model, migration/backup strategy, indexing targets, retention/PII handling, and object-storage access scope.
4. **Failure & Rollback Playbooks:** identify external timeouts, retries/idempotency keys, circuit breakers, degraded modes, and concrete rollback steps.
5. **NFR & Performance Budgets:** declare concrete targets for p95/p99 latency, DB query budgets, payload/bundle sizes, memory ceilings, and observability signals.
