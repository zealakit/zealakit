# rust-embedded-mcu

Minimal, host-testable **`no_std`** Rust embedded MCU baseline supporting **STM32**, **RP2040 / RP2350**, **nRF**, and **RISC-V** targets.

## Architecture

- `src/core.rs` — pure `no_std` domain logic (zero HAL/PAC dependencies; host-testable via `cargo test --lib`).
- `src/lib.rs` — `#![cfg_attr(not(test), no_std)]` library root exposing `core`.
- `src/main.rs` — minimal bare-metal `#![no_std]` / `#![no_main]` entry skeleton.
- `build.rs`, `memory.x`, `Embed.toml` — linker script wiring and `probe-rs` / RTT (Real-Time Transfer) config placeholders.

Note: Requires Rust `>= 1.85` (`edition = "2024"`).

## Target Reference (Manual Opt-In Only)

Do **not** install toolchains, targets, or flash hardware automatically. Always confirm exact commands with the user first.

| MCU Family | Example Rust Target | Typical HAL Ecosystem |
| --- | --- | --- |
| STM32 | `thumbv7em-none-eabihf` | `embassy-stm32` / `stm32*-hal` |
| RP2040 | `thumbv6m-none-eabi` | `embassy-rp` / `rp2040-hal` |
| RP2350 | `thumbv8m.main-none-eabihf` | `embassy-rp` |
| nRF52/nRF53 | `thumbv7em-none-eabihf` | `embassy-nrf` / `nrf*-hal` |
| RISC-V | `riscv32imac-unknown-none-elf` | `riscv-rt` + SoC PAC/HAL |

## Verify (Host) & Flash (Human-Confirmed Only)

```bash
# Safe host-side unit tests (no hardware or network download required once crates are cached)
cargo test --lib

# Optional manual firmware commands (require explicit user confirmation):
# rustup target add <target-triple>
# cargo build --release --target <target-triple>
# probe-rs run --chip <PART_NUMBER> target/<target-triple>/release/<bin>
```

Route any external crate, probe tool, or skill addition through Zealakit's pre-install security gate before installing.
