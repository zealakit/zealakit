---
name: structure
description: >-
  Module layout and scaling rules for rust-cli-worker: config, error, cli,
  core, adapters.
---

# CLI & Worker Structure

## 1. Canonical Directory Layout

```text
src/
  config.rs         # Centralized env/CLI defaults & timeouts
  error.rs          # Typed enum WorkerError
  cli/              # Argument parsing & stdout/stderr presentation (cli.rs initially)
  core/             # Pure testable domain logic & trait ports (core.rs initially)
  adapters/         # Filesystem, HTTP, subprocess, config adapters (adapters.rs initially)
  main.rs           # Composition root & signal/cancellation handling
tests/              # Integration tests mirroring src/
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `config`, `error` | `std` | `cli`, `core`, `adapters` |
| `core` | `config`, `error` | `cli`, `adapters`, terminal/HTTP/FS SDKs |
| `adapters` | `config`, `error`, `core` (traits/DTOs) | `cli` |
| `cli` | `config`, `error`, `core` | direct `adapters` I/O bypassing `core` |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When `core.rs`, `cli.rs`, or `adapters.rs` exceeds **~250 lines** or holds **2+ commands/adapters**, promote it to `<mod>/mod.rs` + submodules (e.g., `adapters/mod.rs`, `adapters/fs.rs`, `adapters/http.rs`) keeping `mod.rs` re-exports stable.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Define `trait` ports in `core/` and pass owned `struct` DTOs + typed `enum` errors (`TaskStatus`, `WorkerError`) across `cli -> core <- adapters`.

## 5. Config & Test Mirroring

- Centralize timeouts, env vars, and defaults in `src/config.rs`.
- Test `core` with mock `trait` implementations via `cargo test` (`#[cfg(test)]` + `tests/`).
