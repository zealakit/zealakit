---
name: nest-auth
description: Authenticate Nest routes with JWT bearer tokens. Use when protecting endpoints, changing token settings, or replacing the demo user store.
---

# Nest auth (JWT)

## What is wired

- `POST /api/v1/auth/login` → `{ accessToken }` for a valid email/password.
- `GET /api/v1/auth/me` — example route protected by `JwtAuthGuard`.
- `AuthModule` (in `src/bootstrap/modules/auth.module.ts`) is imported by `AppModule` and exports `AuthService` and `JwtAuthGuard`.

## Conventions

- Protect a route with `@UseGuards(JwtAuthGuard)` (import `AuthModule` in the module that owns the controller). Extract `request.user` (`sub`, `email`) in the controller and pass an explicit actor DTO into application handlers rather than passing HTTP `request` objects inward.
- Set `JWT_SECRET` in every non-local environment (at least 32 random bytes for HS256; never silently hash or pad a short secret). The built-in fallback is for development only.
- `AuthService` keeps a demo in-memory user (`DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD`). Replace `users` with a repository port; as auth grows past the demo stub, place password hashing (`bcryptjs`) and token signing behind domain/application ports implemented in `infrastructure/`.
- Keep sign-in timing-safe: always run password verification (against a dummy hash when the user is absent) so unknown emails do not respond faster than wrong passwords, and return `200` (not `201`) from non-creating `POST` login/auth endpoints.
- Keep tokens short-lived (`expiresIn`); rotate refresh tokens and revoke the token family on reuse. Load current user/roles from the store when authorization depends on mutable state rather than trusting stale token claims alone.
- Distinguish `401` (unauthenticated) from `403` (forbidden), and revoke or close open SSE/WebSocket streams when credentials are revoked.
- This recipe uses `@nestjs/jwt` directly rather than Passport: the template runs on Nest's native Node adapter, so the guard reads the `Authorization` header itself.
