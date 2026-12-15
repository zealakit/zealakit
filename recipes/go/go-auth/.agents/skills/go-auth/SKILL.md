---
name: go-auth
description: >-
  DDD-aligned authentication & authorization conventions for Go APIs (gin-api and
  stdlib-api): PBKDF2-HMAC-SHA256 password hashing, HS256 JWT, CurrentUser, and
  role guards.
---

# Go Auth (JWT + PBKDF2)

## Core Rules

1. **DDD Boundaries:** Keep `UserAccount`, `Actor`, `AuthTokens`, `PasswordHasher`, `TokenIssuer`, `TokenVerifier`, and `UserRepository` in `internal/domain/auth/`, `Service` in `internal/application/auth/`, crypto/JWT/repository implementations in `internal/infrastructure/`, and thin HTTP handlers + `CurrentUser` + `RequireAuth` / `RequireRoles` in `internal/presentation/http/`.
2. **Environment Hygiene:** Load `JWT_SECRET` from `.env` (gitignored); keep `.env.example` key-only (`JWT_SECRET=`). Outside `APP_ENV=development|test`, missing `JWT_SECRET` fails closed.
3. **Never Leak Credentials:** Never log raw passwords, tokens, or `JWT_SECRET`; return `401 UNAUTHORIZED` / `403 FORBIDDEN` via the project's error envelope.
