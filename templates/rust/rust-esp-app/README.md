# rust-esp-app

Minimal **ESP32** Rust baseline with a clear **`no_std` vs. `std`** separation and a host-testable `core` module.

## Choosing `no_std` (`esp-hal`) vs. `std` (`esp-idf`)

| Dimension | `no_std` (`esp-hal`) | `std` (`esp-idf-svc` + `sdkconfig.defaults`) |
| --- | --- | --- |
| Runtime | Bare-metal (optional Embassy async) | FreeRTOS via ESP-IDF |
| Binary size / control | Smaller, deterministic | Larger; full POSIX/std networking & TLS |
| Networking / Wi-Fi | `esp-wifi` / `embassy-net` | Built-in ESP-IDF Wi-Fi, BLE, TLS, HTTP |
| Config file | Cargo features + `esp-hal` APIs | `sdkconfig.defaults` |

## Architecture

- `src/core.rs` — pure domain logic shared by both `no_std` and `std` (host-testable via `cargo test --lib`).
- `src/lib.rs` — `#![cfg_attr(all(not(test), not(feature = "std")), no_std)]`.
- `src/main.rs` — minimal entry point skeleton.
- `sdkconfig.defaults` — ESP-IDF stack/tick defaults for `std` builds.

Note: Requires Rust `>= 1.85` (`edition = "2024"`).

## Chip Family & Toolchain Notes (Manual Opt-In Only)

- **Xtensa targets (ESP32, ESP32-S2, ESP32-S3):** require the `esp` toolchain (`espup install`).
- **RISC-V targets (ESP32-C3, ESP32-C6, ESP32-H2):** work with Rust stable (`riscv32imc-unknown-none-elf` / `riscv32imac-unknown-none-elf` for `no_std`).
- Never auto-install `espup`, `ldproxy`, `espflash`, or auto-flash devices without explicit user confirmation and pre-install security review.

## Verify (Host)

```bash
cargo test --lib
```
