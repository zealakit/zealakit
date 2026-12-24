# rust-edge-linux

Minimal **`std`** Linux gateway / edge service baseline with lightweight ports & adapters separating pure domain logic from hardware/network I/O.

## Architecture

- `src/lib.rs` — library root exporting `core` and `adapters`.
- `src/core.rs` — pure `std` domain logic and `TelemetrySink` trait port (zero OS/SDK imports; host-testable via `cargo test`).
- `src/adapters.rs` — concrete transport/hardware adapters (`StdoutSink` default stub).
- `src/main.rs` — composition root wiring adapters into `core`.

Note: Requires Rust `>= 1.85` (`edition = "2024"`).

## Cross-Compilation & Deployment Notes (Manual Opt-In Only)

- Common edge targets: `aarch64-unknown-linux-gnu` (Raspberry Pi 64-bit / ARM64 gateways), `armv7-unknown-linux-gnueabihf`.
- Keep systemd units, device permissions (`/dev/tty*`, `/dev/i2c-*`), and TLS credentials outside source control.
- Never auto-install toolchains, crates, or deploy/SSH to edge devices without explicit user confirmation and pre-install security review.

## Verify

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```
