---
name: structure
description: >-
  Module layout and scaling rules for rust-gpui-app: views, reactive state,
  pure core, and platform adapters.
---

# GPUI App Structure

## 1. Canonical Directory Layout

```text
src/
  main.rs           # Platform boot (`gpui_platform::application()`), window & root view
  views/            # GPUI `Render` views & UI state (`cx.notify()` updates)
  core/             # Pure Rust domain logic & trait ports (zero GPUI imports)
  adapters/         # Filesystem, HTTP, storage, and OS integrations
tests/              # Integration & unit tests mirroring src/
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `core` | `std` | `gpui`, `gpui_platform`, `views`, `adapters` |
| `adapters` | `core` (traits/DTOs) | `views` |
| `views` | `core`, `gpui` | direct blocking FS/HTTP I/O bypassing `adapters` |
| `main` | `gpui`, `gpui_platform`, `views`, `core`, `adapters` | — |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** Start small in `src/main.rs`; once views or state exceed **~250 lines**, split into `src/views/<feature>.rs`, `src/core/`, and `src/adapters/`.
- **Co-upgrade rule:** Keep `gpui` and `gpui_platform` version pins aligned; avoid floating git dependencies.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`.

## 4. Boundary Data Contracts

- Keep view state in owned structs rendered via `Render` and invalidate cleanly with `cx.notify()`.
- Pass typed owned DTOs and enums between `core`, `adapters`, and `views`.

## 5. Config & Test Mirroring

- Keep secrets/env out of source; track active local defaults in `.env` and key-only `.env.example`.
- Unit-test pure `core` logic with `cargo test` without requiring a display server.
