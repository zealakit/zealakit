---
name: structure
description: >-
  Module layout and scaling rules for rust-file-io: config, error, guards,
  pipeline, codecs, io.
---

# File & Stream I/O Structure

## 1. Canonical Directory Layout

```text
src/
  config.rs         # Centralized limits & runtime config (MAX_INPUT_BYTES, chunk size)
  error.rs          # Typed enum FileIoError
  guards/           # Magic-byte sniffing, path validation, size limits (guards.rs initially)
  pipeline/         # Stream orchestration & transforms
  codecs/           # Optional heavy media/format codecs gated behind Cargo [features]
  io/               # Bounded-memory BufReader/BufWriter stream adapters (stream.rs initially)
  lib.rs            # Public re-exports + unit tests
tests/              # Integration tests & sample binary fixtures
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `config`, `error` | `std` | `guards`, `pipeline`, `codecs`, `io` |
| `guards` | `config`, `error` | `codecs`, `io` |
| `io`, `codecs` | `config`, `error`, `guards` | `pipeline` |
| `pipeline` | `config`, `error`, `guards`, `io`, `codecs` | — |

Never read unbounded files into `Vec<u8>`, and never bypass `guards` before `io`/`codecs`.

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When a `snake_case` `.rs` module exceeds **~250 lines** or adds **2+ codecs/streams**, promote `<mod>.rs` into `<mod>/mod.rs` + focused submodules (e.g., `codecs/mod.rs`, `codecs/png.rs`, `codecs/pdf.rs`) with `pub use` re-exports in `mod.rs`.
- **Workspace crates:** Keep a single crate unless sharing code across separate binaries/targets.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Use owned `struct` DTOs, `trait` stream/codec ports, and typed `enum` errors (`FileIoError`) across module boundaries.
- Enforce native Rust casing: `snake_case` files/modules/fns, `UpperCamelCase` `struct`/`enum`/`trait`, `SCREAMING_SNAKE_CASE` `const`.

## 5. Config & Test Mirroring

- Centralize size limits and feature settings in `src/config.rs`.
- Keep fast unit tests in `#[cfg(test)]` and sample fixture integration tests in `tests/`.
