# DevOps & deployment

## Do

- Graceful shutdown: listen for signals, stop traffic, flush work (`enableShutdownHooks`), and complete open SSE/streamed connections
- `ConfigModule` / validated config schema — no scattered `process.env` in domain; use async module registration (`forRootAsync` + `ConfigService`) instead of reading `process.env` at import time
- Separate liveness (`/health`, no DB check) from readiness (`/ready`, checks hard dependencies), and exclude probes from global prefix, auth, and throttling
- Behind a load balancer, set HTTP `keepAliveTimeout` / `headersTimeout` above the LB idle timeout to prevent intermittent `502`s
- Structured logs (JSON) with request/correlation ids
- Fail fast on missing required env at bootstrap

## Don't

- Log secrets, interpolate sensitive values into log strings, or dump full PII payloads (redact structured fields instead)
- Ignore open handles (DB pools, timers, open streams) on shutdown
