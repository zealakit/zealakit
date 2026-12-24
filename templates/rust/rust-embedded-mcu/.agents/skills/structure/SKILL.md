---
name: structure
description: >-
  Layered no_std embedded layout for rust-embedded-mcu separating host-testable
  core logic from HAL, linker, and probe-rs hardware wiring.
---

# Embedded MCU Structure (`no_std`)

## 1. Canonical Directory Layout

```text
src/
  lib.rs            # `#![cfg_attr(not(test), no_std)]` exporting pure core
  core.rs           # Pure domain logic & typed errors (zero HAL/PAC imports)
  main.rs           # Bare-metal `#![no_std]` / `#![no_main]` entry & panic handler
  bsp/              # Optional board/pin mapping & peripheral init (promote as needed)
build.rs            # Linker search path for `memory.x`
memory.x            # FLASH/RAM linker script (verify per datasheet)
Embed.toml          # probe-rs / RTT configuration
tests/              # Optional host-side integration tests
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `core` | `core` (Rust corelib) | `std`, HAL/PAC crates, `bsp`, `main` |
| `bsp` | `core`, `embedded-hal`, HAL/PAC crates | `main` |
| `main` | `core`, `bsp`, runtime/panic crate | — |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** Promote `src/core.rs` to `src/core/mod.rs` and add `src/bsp/` or `src/drivers/` only when exceeding **~250 lines** or supporting multiple boards.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Keep domain functions allocation-free (`Copy`/fixed buffers, typed `enum` errors) so they remain deterministic on constrained MCUs and testable on host via `cargo test --lib`.

## 5. Config & Test Mirroring

- Keep chip-specific memory regions in `memory.x` and probe config in `Embed.toml`.
- Test pure `core` logic on host without requiring attached hardware.
