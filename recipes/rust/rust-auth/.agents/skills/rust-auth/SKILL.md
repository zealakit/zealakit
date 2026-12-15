---
name: rust-auth
description: >-
  DDD-aligned authentication & authorization conventions for Rust APIs: Argon2
  password hashing, HS256 JWT signing/verification, CurrentUser extractor, and
  role/permission guards.
---

# Rust Auth (Argon2 + JWT)

## Core Rules

1. **DDD Boundaries:** Keep `AuthActor`, `UserAccount`, `PasswordHasher`, `TokenIssuer`, `TokenVerifier`, and `UserRepository` in `src/domain/`, use-case orchestration in `src/application/auth_service.rs`, Argon2/JWT/store implementations in `src/infrastructure/auth_jwt.rs`, and `CurrentUser` / role / permission guards + `/api/v1/auth/{register,login,me}` in `src/presentation/http/`.
2. **Fail-Closed Secrets:** Load `JWT_SECRET` from `.env` (gitignored); keep `.env.example` key-only (`JWT_SECRET=`). Outside `APP_ENV=development`, missing `JWT_SECRET` fails startup.
3. **Never Leak Credentials:** Never log raw passwords, tokens, or `JWT_SECRET`; return `401 UNAUTHORIZED` / `403 FORBIDDEN` via `AppError`.
