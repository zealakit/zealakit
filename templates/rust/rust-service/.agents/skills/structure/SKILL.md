---
name: structure
description: >-
  Single-crate module layout and scaling rules for rust-service: config, error,
  routes, services, repositories, clients.
---

# Service Structure

## 1. Canonical Directory Layout

```text
src/
  config.rs         # Centralized env/port/timeout/pool settings
  error.rs          # Typed enum ServiceError mapped at transport edge
  routes/           # HTTP/realtime handlers & request validation (routes.rs initially)
  services/         # Application/use-case logic (services.rs initially)
  repositories/     # Persistence traits & DB pool adapters (repositories.rs initially)
  clients/          # Timeout-bounded outbound HTTP/RPC clients
  main.rs           # Composition root & server startup
tests/              # Integration tests mirroring src/
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `config`, `error` | `std` | `routes`, `services`, `repositories`, `clients` |
| `services` | `config`, `error`, `repositories` (traits), `clients` (traits) | `routes`, raw HTTP request/response types |
| `repositories`, `clients` | `config`, `error` | `routes`, `services` |
| `routes` | `config`, `error`, `services` | direct SQL/external `clients` bypassing `services` |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** Keep a single crate by default. When a module exceeds **~250 lines** or adds **2+ endpoints/repos**, promote `<mod>.rs` into `<mod>/mod.rs` + submodules (e.g., `routes/mod.rs`, `routes/health.rs`, `routes/orders.rs`) preserving public re-exports.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Use owned `struct` DTOs, `trait` repository/client ports, and typed `enum ServiceError` across `routes -> services -> repositories/clients`.

## 5. Config & Test Mirroring

- Centralize env vars, timeouts, and pool sizes in `src/config.rs`.
- Mirror `src/` in `#[cfg(test)]` and `tests/` integration tests.
