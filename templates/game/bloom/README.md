# Bloom Engine Game Starter (`bloom`)

Text-only TypeScript game starter for Bloom Engine (`@bloomengine/engine`, pre-1.0, MIT) with pure headless simulation (`src/sim/`) separated from the thin native engine adapter (`src/engine/`).

## Prerequisites
- Node.js 22+ and `pnpm`
- Optional native toolchain for `pnpm dev` / `pnpm build`: Perry compiler + platform graphics drivers (check with `zealakit doctor`)

## Install, Run & Verify
```bash
# Install dependencies (review native FFI / prebuilt notices first)
pnpm install

# Headless simulation tests (no GPU or Perry required)
pnpm test

# Typecheck
pnpm typecheck

# Launch / build with Bloom / Perry toolchain
pnpm dev
pnpm build
```

## Upgrade & Cache Hygiene
- `@bloomengine/engine` is pre-1.0; minor bumps (`0.4.x` -> `0.5.x`) can carry breaking changes.
- Always run `rm -rf .perry-cache` before rebuilding after any `@bloomengine/*` upgrade so stale cached FFI bindings do not silently no-op.
- Check `node_modules/@bloomengine/engine/package.json` and exports before writing engine calls.
- Keep `THIRD_PARTY_NOTICES.md` with distributed builds to preserve bundled font/data license notices.
- Web exports are POSIX-oriented and may require manual review before running any build script inside `node_modules/`.

## Localization (`locales/` & `src/core/l10n/`)
- Ships a text-only baseline: `locales/l10n.json`, modular namespace directories `locales/{en-us,vi-vn}/{common,action,field,message,status,dialogue}.json` (canonical lowercase BCP 47 tags; optional `dialogue/<chapter>.json` shards on demand — list shard paths like `"dialogue/ch01"` in `text.namespaces` for deterministic runtime loading), pure zero-`Intl` `src/core/l10n/` (namespace merging, fallback chain, plurals, locale-keyed font registry, WebVTT/SRT cue parser, independent `textLocale`/`audioLocale`), and `src/engine/l10n-adapter.ts` (`0.4.16` / `0.5.x` safe, normalizes OS locale tags).
- Bloom has no native video decoder; use scripted in-engine sequences + VO + external `.vtt`/`.srt` cues.
- Create-on-demand localized media folders: `assets/locales/audio/<locale>/`, `subtitles/<locale>/`, `textures/<locale>/`, `fonts/`.
- `zealakit check --json` hard-fails on invalid `l10n.json`, non-lowercase locale tags, fallback cycles, missing default-locale keys, engine imports in `src/core/l10n/`, or text/locale files in Git LFS, and warns on secondary-locale gaps or missing optional cue overrides (no regex UI-string lint).

## Optional Conventions (Create on Demand)
- `raw-assets/` — uncompiled DCC source files (Blender, PSD, Krita, raw WAV).
- `tools/` — project-specific export or asset validation helpers.
- `builds/` — exported executables (gitignored).
- `docs/` — GDD (`docs/product/gdd.md`), UX/UI spec, asset budgets, and `licenses.json`.
