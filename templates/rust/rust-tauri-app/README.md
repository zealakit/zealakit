# rust-tauri-app

Lean **Tauri v2** desktop starter pairing React + Vite with a decoupled Rust core:

- `src-tauri/src/core/` — pure Rust business logic & typed `enum` errors (zero Tauri/WebView dependencies; `cargo test` runs without UI)
- `src-tauri/src/commands/` — thin `#[tauri::command]` IPC handlers delegating to `core`
- `src-tauri/src/adapters/` — OS/system integrations (`fs`, `dialogs`, `tray`, `shortcuts`, `sidecar`) behind Rust `trait` ports
- `src/lib/desktop-bridge.ts` — single typed frontend bridge with `isDesktopRuntime()` browser fallback

> Note: Because business logic lives in `src-tauri/src/core/`, pure-Rust UI shells (`iced`, `egui`, `dioxus`) can swap in at the shell layer later if needed.

## Run & Verify

```bash
# Launch the Tauri v2 desktop app:
pnpm tauri:dev

# Run pure-Rust core tests without opening a GUI window:
cargo test --manifest-path src-tauri/Cargo.toml
```
