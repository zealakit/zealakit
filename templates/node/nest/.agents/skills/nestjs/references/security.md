# Security

## Do

- AuthN/AuthZ via **guards**; keep controllers free of ad-hoc token parsing; distinguish `401` (unauthenticated) from `403` (forbidden)
- Validate **all** input with DTOs + `ValidationPipe` (whitelist / forbid non-whitelisted)
- JWT: short-lived access tokens, high-entropy signing secrets (>= 32 bytes for HS256), rotate secrets, never log tokens
- Rate-limit public/auth endpoints; order per-user throttling *after* auth guards (`APP_GUARD` follows module import order) and enable `trust proxy` behind reverse proxies
- Revoke or complete open SSE / WebSocket streams when credentials are revoked (streams authenticate only on connect)
- Treat output encoding / CSP as defense in depth for any HTML surfaces

## Don't

- Trust client-supplied roles/ids without server checks
- Cache per-user responses under a URL-only cache key (include user identity or skip caching)
- Return password hashes, tokens, or internal notes in DTOs
- Disable validation “temporarily” on write paths
