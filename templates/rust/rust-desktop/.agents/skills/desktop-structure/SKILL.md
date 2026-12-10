---
name: desktop-structure
description: >-
  Tauri v2 desktop boundaries and scaling rules: src-tauri/src/{config,error,
  core,commands,adapters} + frontend src/lib/desktop-bridge.ts.
---

# Desktop Structure (`desktop-structure`)

## 1. Canonical Directory Layout

```text
src/
  main.tsx                           # Bootstrap entry
  app/
    index.tsx                        # Thin app shell (renders router; never PascalCase App.tsx)
    router/index.tsx                 # Route tree using CONSTANTS.ROUTES
    features/<feature>/              # Feature screens, components/, hooks/, types/ (no api.ts)
  layouts/<name>-layout/index.tsx    # App chrome shells (.tsx, never index.ts)
  lib/
    apis/models/<name>.model.ts      # Typed models + API modules (barrel index.ts)
    constants/routes/<area>.ts       # Route constants (as const)
    desktop-bridge.ts                # Single typed IPC adapter with isDesktopRuntime() fallback
src-tauri/
  Cargo.toml              # Tauri Rust crate manifest
  tauri.conf.json         # Points devUrl/frontendDist at existing or Vite web app
  src/
    config.rs             # Centralized desktop/app settings
    error.rs              # Typed enum DesktopError
    core/                 # Pure UI-independent Rust logic (core/mod.rs)
    commands/             # Thin #[tauri::command] IPC handlers (commands/mod.rs)
    adapters/             # OS/fs/dialogs/tray/shortcuts/sidecar trait ports (adapters/mod.rs)
    lib.rs                # Crate root + native unit tests (`cargo test` without UI)
```

## 2. Dependency Direction Matrix

| Layer | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `core` | `config`, `error` | `commands`, `adapters`, Tauri/WebView crates |
| `adapters` | `config`, `error`, `core` (traits/DTOs), OS/Tauri plugins | `commands` |
| `commands` | `config`, `error`, `core`, `adapters` | business logic, direct WebView state mutation |
| `src/lib/desktop-bridge.ts` | Tauri runtime check + browser fallback | scattered UI components |

UI components must call `src/lib/desktop-bridge.ts` — never scatter raw `invoke(...)` strings across pages.

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When `core/mod.rs`, `commands/mod.rs`, or `adapters/mod.rs` exceeds **~250 lines** or adds **2+ OS integrations**, split into focused `snake_case` submodules (e.g., `adapters/fs.rs`, `adapters/tray.rs`, `commands/workspace.rs`) re-exported from `mod.rs`.
- **Workspace crates:** Only extract `crates/core/` when sharing pure Rust core with a separate CLI or server binary.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Rust side uses owned `struct` DTOs, `trait` OS ports, and serializable typed `enum` errors (`DesktopError`).
- Frontend `desktop-bridge.ts` exposes typed TypeScript functions (`type` aliases) with `isDesktopRuntime()` browser fallback.

## 5. Config & Test Mirroring

- Centralize desktop/app config in `src-tauri/src/config.rs` and `tauri.conf.json`.
- Test `src-tauri/src/core/` natively with `cargo test --manifest-path src-tauri/Cargo.toml` (zero WebView required).
