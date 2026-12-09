---
name: structure
description: >-
  Module layout and scaling rules for rust-wasm-core: error, core (pure Rust),
  bindings (thin Wasm/FFI boundary).
---

# Wasm & Cross-Target Core Structure

## 1. Canonical Directory Layout

```text
src/
  error.rs          # Typed enum domain errors
  core/             # Pure runtime-agnostic Rust logic (core.rs initially)
  bindings/         # Thin Wasm/FFI boundary adapters (bindings.rs initially)
  lib.rs            # Public crate exports + native unit tests
tests/              # Cross-target integration tests
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `error` | `std` / `core` | `core`, `bindings` |
| `core` | `error` | `bindings`, `wasm-bindgen`, `js-sys`, `web-sys` |
| `bindings` | `error`, `core`, `wasm-bindgen` / FFI | business logic |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When `core.rs` or `bindings.rs` exceeds **~250 lines**, promote to `<mod>/mod.rs` + submodules keeping `lib.rs` exports unchanged.
- **Workspace crates:** Only extract a separate Cargo workspace crate when sharing `core` across multiple independent host crates (e.g., desktop + Wasm).
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- `core/` exposes owned `struct` DTOs and typed `enum` errors; `bindings/` handles serialization/FFI marshaling at the boundary.

## 5. Config & Test Mirroring

- Keep feature flags (`[features] wasm = []`) in `Cargo.toml`.
- Test `core/` natively via `cargo test` without requiring a browser runtime.
