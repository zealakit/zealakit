# rust-gpui-app

Minimal, opt-in native GPU desktop app starter built with **GPUI** (`gpui` + `gpui_platform`).

## Status & Compatibility

- **License:** Apache-2.0 (matching upstream GPUI crates and Zealakit core).
- **Pre-1.0:** `gpui` and `gpui_platform` are pre-1.0 and ship breaking API changes. Always upgrade both crates **together** to matching versions (do not bump one independently).
- **Rust toolchain:** Track latest stable Rust (`rustup update stable`). Edition 2024 is enabled in `Cargo.toml`.

## Features (`gpui_platform`)

- `font-kit` — font discovery and text rasterization (required on macOS; recommended cross-platform).
- `wayland` / `x11` — display backends for Linux/FreeBSD (enable at least one on Linux).
- See commented `[patch.crates-io]` notes in `Cargo.toml` for Linux, Windows, or experimental Web edge cases. Always pin exact commits/tags if patching and confirm before running network installs.

## Platform System Dependencies

- **macOS:** Xcode Command Line Tools (`xcode-select --install`).
- **Linux (Debian/Ubuntu):** `pkg-config`, Wayland/X11 headers, `libxkbcommon-dev`, `libfontconfig1-dev`, and Vulkan/Mesa development libraries (e.g., `libwayland-dev`, `libx11-dev`, `libxcb1-dev`, `libvulkan-dev`).
- **Windows:** MSVC Build Tools (Desktop development with C++ workload).

## Structure

- `src/main.rs` — window setup, root `AppView` entity state, and `cx.notify()` reactive updates.
- Split domain logic into `src/core/` and OS/network adapters into `src/adapters/` as the app grows.

## Prerequisites

- **Rust toolchain:** Track latest stable Rust (`rustup update stable`, Rust `>= 1.85` for `edition = "2024"`). Confirm before running commands that modify global toolchains or fetch crates from crates.io.

## Verify

On first run, `cargo check`, `cargo clippy`, `cargo test`, and `cargo run` fetch `gpui` and `gpui_platform` from crates.io — ask for confirmation before running them.

```bash
# Static checks (no window opened):
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test

# Launch the desktop window manually:
cargo run
```
