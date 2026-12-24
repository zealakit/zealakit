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

## Verify
- Headless sim tests: `pnpm test`
- Types: `pnpm typecheck`
- Toolchain probe: `zealakit doctor`
