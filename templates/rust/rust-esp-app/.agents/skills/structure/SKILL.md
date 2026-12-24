---
name: structure
description: >-
  ESP32 layout for rust-esp-app separating shared pure core logic from no_std
  (esp-hal) and std (esp-idf) feature-gated platform wiring.
---

# ESP32 Embedded Structure (`no_std` / `std`)

## 1. Canonical Directory Layout

```text
src/
  lib.rs            # `#![cfg_attr(all(not(test), not(feature = "std")), no_std)]`
  core.rs           # Shared pure domain logic (zero esp-hal / esp-idf imports)
  main.rs           # Minimal entry skeleton before opting into `esp-no-std` or `std` wiring
  board/            # Optional pin/peripheral/Wi-Fi adapters
sdkconfig.defaults  # ESP-IDF defaults for `std` mode
tests/              # Optional host-side integration tests
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `core` | `core` (Rust corelib) | `esp-hal`, `esp-idf-*`, `board`, `main` |
| `board` | `core`, chosen ESP HAL/SVC crate | `main` |
| `main` | `core`, `board`, chosen runtime crate | — |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** Promote `src/core.rs` to `src/core/mod.rs` and add `src/board/` when exceeding **~250 lines** or supporting multiple ESP32 variants.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Keep `core` allocation-free and `no_std`-compatible so the same business logic compiles cleanly under both `esp-hal` and `esp-idf` and passes host `cargo test --lib`.

## 5. Config & Test Mirroring

- Keep ESP-IDF tunables in `sdkconfig.defaults`; never commit Wi-Fi credentials or signing keys.
- Test `core` on host without requiring attached ESP32 hardware.
