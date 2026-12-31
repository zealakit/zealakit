---
name: bloom
description: Bloom Engine (TypeScript + native FFI) invariants, version guardrails, and verification commands.
---

# Bloom Engine Conventions

## Strict Compliance (Rule 0)
- Follow Rule 0 of `.agents/skills/game-architecture/SKILL.md` as a binding hard gate before editing `src/`.

## Core Loop & Architecture
- Keep deterministic state, rules, math, and fixed-timestep updates in `src/sim/` with zero `@bloomengine/*` imports so `pnpm test` runs headless on Node.
- Keep shared helpers under `src/core/`, gameplay feature helpers under `src/features/<name>/`, scenes/shaders under `src/scenes/` and `src/shaders/` (create on demand, no `.gitkeep` stubs), optional plugins under `plugins/`, and isolate all `@bloomengine/engine` calls inside `src/engine/` and `src/main.ts`.
- Path alias: `@/*` → `src/*`. Keep `.js` extensions under `nodenext` (e.g. `@/features/player/player.js`). Prefer `@/` over parent-relative imports such as `../../sim/*`.
- Use right-handed Y-up world coordinates in meters for 3D scenes; match `runGame((dt) => ...)` with clamped `dt` steps.
- Minimal 0.4/0.5 loop surface: `initWindow`, `runGame`, `clearBackground`, `drawText`, `drawRect`, `Colors.*`.

## Version Grounding & Pre-1.0 Watchlist
- Always inspect `node_modules/@bloomengine/engine/package.json` and exported `.d.ts` files before assuming API signatures or subpath exports.
- Known `0.4.x -> 0.5.x` breaking changes to verify after upgrading:
  - Surface/material colors shifted from `0–1` floats to `0–255` channels.
  - User-facing rotation angles shifted from radians to degrees.
  - `Texture.id` renamed to `Texture.handle`.
  - Async asset loading (`loadModelAsync`) requires `await` and updated return handling.
- Delete `.perry-cache/` (`rm -rf .perry-cache`) after every `@bloomengine/*` upgrade; stale caches can cause silent FFI no-ops.

## Security & Licensing Guardrails
- Keep `package.json` `perry.allow.nativeLibrary` tightly scoped to `["@bloomengine/engine", "@bloomengine/engine/*"]`.
- Treat `@bloomengine/jolt-prebuilt`, postinstall hooks, and any web build shell script inside `node_modules/` as untrusted code requiring user review.
- Retain `THIRD_PARTY_NOTICES.md` in distributed builds (Noto Sans SIL OFL-1.1, `ltc-sheen` Apache-2.0, ICU Unicode-3.0).

## Localization
- Use canonical lowercase BCP 47 tags (`en-us`, `vi-vn`) for `locales/l10n.json`, namespace directories (`locales/<tag>/{common,action,field,message,status,dialogue}.json`; optional `dialogue/<chapter>.json` shards on demand — declare shard paths such as `"dialogue/ch01"` in `text.namespaces` for deterministic runtime loading), and media directories; normalize incoming OS tags via `getPreferredLanguages()` (`vi_VN` / `vi-VN` -> `vi-vn`).
- Enforce Rule 9 of `.agents/skills/game-architecture/SKILL.md`: place each key in its owning namespace (`field` for form/column/stat labels — never dump `field` keys into `common`; keep `common` for shared cross-surface primitives such as app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`; omit `field` when none exist rather than adding empty stubs or stuffing `common`). Do not reintroduce the fixed legacy FE "everything in `common`" regression.
- Keep `src/core/l10n/` pure and headless (zero `@bloomengine/*`, zero `Intl.*`, zero `node:*`) so `pnpm test` runs on Node and Perry AOT stays safe.
- Resolve one concrete `Font` handle per draw call via `FontRegistry` (`src/core/l10n/fonts.ts`); do not assume a native `Font.fallbacks` array. Bloom `0.5.x` shapes Vietnamese/CJK/RTL via `rustybuzz`, `unicode-bidi`, and `drawTextWrappedEx`.
- Bloom has no native video decoder: build cutscenes as scripted in-engine sequences with VO (`loadMusicRaw`/`loadSound`) and external `.vtt`/`.srt` cues (`src/core/l10n/subtitles.ts`).
- Isolate `kvGet`/`kvSet`, `getPreferredLanguages`, font caching, and optional `assetPackDeclare` (`packs[]`) inside `src/engine/l10n-adapter.ts` (dual `0.4.16` / `0.5.x` safe).

## Verify
- Headless sim tests: `pnpm test`
- Types: `pnpm typecheck`
- Structure & l10n checks: `zealakit check --json`
- Toolchain probe: `zealakit doctor`
