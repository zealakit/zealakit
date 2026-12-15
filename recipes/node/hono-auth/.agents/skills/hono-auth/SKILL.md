---
name: hono-auth
description: >-
  Stateless JWT + scrypt auth conventions for Hono: domain ports, application
  AuthService, node:crypto scrypt/HS256 adapters, and currentUser/requireAuth guards.
---

# Hono Auth (JWT + Scrypt)

## Core Rules

1. **DDD Boundaries:** Keep `AuthUser`, `AuthClaims`, `AuthTokens`, `PasswordHasher`, `TokenService`, and `UserRepository` in `src/domain/auth/`, `createAuthService` in `src/application/auth/`, `node:crypto` scrypt/JWT + repository adapters in `src/infrastructure/`, and `/api/v1/auth/{register,login,me}` + `currentUser(c)` in `src/presentation/http/api/v1/auth/`.
2. **Reuse HTTP Lifecycle Middleware:** Use `validateJson` (`allowedKeys` strict check), `requireAuth` / `requireRole`, and `HttpError` / `ok` from `src/presentation/http/`.
3. **Environment Hygiene:** Load `JWT_SECRET` from `.env` (gitignored); keep `.env.example` key-only (`JWT_SECRET=`). Outside `development`/`test`, missing `JWT_SECRET` fails closed.
