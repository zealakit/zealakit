# Performance

## Do

- Prefer async lifecycle hooks; don’t block `onModuleInit` with long sync work
- Offload CPU-heavy work off the event loop (worker threads or background queues)
- Configure retries, idempotency, and bounded retention/cleanup on background job queues
- Lazy-load heavy optional modules when cold start matters
- Cache read-heavy, stable data deliberately (TTL + invalidation plan; scope cache keys by user for user-specific responses)
- Push N+1 / query shape guidance to the **ORM recipe** skill

## Don't

- Cache unbounded in-process maps or keep rate-limit/session/SSE state in memory for multi-instance deploys (use a shared store like Redis/DB)
- Run uncoordinated scheduled jobs (`@Cron`) across multiple replicas without distributed locking
- Await independent I/O serially when it can be parallel (`Promise.all`)
- Premature micro-optimizations before measuring
