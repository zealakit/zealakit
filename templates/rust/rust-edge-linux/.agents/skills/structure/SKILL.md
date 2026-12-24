---
name: structure
description: >-
  Lightweight std Linux edge gateway layout for rust-edge-linux separating pure
  core logic and trait ports from hardware/network adapters.
---

# Edge Linux Structure (`std`)

## 1. Canonical Directory Layout

```text
src/
  lib.rs            # Exposes `core` and `adapters`
  core.rs           # Pure domain logic & trait ports (`TelemetrySink`)
  adapters.rs       # Concrete hardware/network adapters (GPIO, serial, MQTT, HTTP)
  main.rs           # Composition root & shutdown handling
tests/              # Optional integration tests mirroring src/
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `core` | `std` | hardware/serial/MQTT/HTTP SDKs, `adapters`, `main` |
| `adapters` | `std`, `core` (traits/DTOs), platform crates | `main` |
| `main` | `core`, `adapters` | — |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** Promote `core.rs` or `adapters.rs` to `<mod>/mod.rs` + submodules when exceeding **~250 lines** or holding **2+ transports/protocols**.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Define narrow `trait` ports in `core` and pass owned DTOs + typed `enum` errors (`EdgeError`) across `core <- adapters`.

## 5. Config & Test Mirroring

- Keep runtime defaults in `.env` and key-only `.env.example`; never commit device keys or broker credentials.
- Test `core` with fake trait implementations via `cargo test` on any host OS.
