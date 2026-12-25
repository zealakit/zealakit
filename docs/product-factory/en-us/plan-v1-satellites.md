# Migration & Release Plan: Analytic-Core + Satellites (`v1.0.0` MVP)

- **Target Release:** `v1.0.0` (`@latest`) via `1.0.0-rc.1` (`@rc`)
- **Current Baseline:** `zealakit@1.0.0-beta.13` (`1.0.0-beta.12` frozen on `@beta`)
- **Author:** Huy NQ
- **Date:** 2026-12-24
- **Status:** Ready for `1.0.0-rc.1` cutover
- **Companion Docs:** [brd.md](./brd.md) · [spec.md](./spec.md)
- **Language:** English (`en-us`) · [Tiếng Việt](../vi-vn/plan-v1-satellites.md)

Package responsibilities and license splits are defined in [spec.md](./spec.md#2-package--satellite-boundaries). This plan tracks only the migration bridge, packaging guardrails, and release cutover.

---

## 1. Transition Bridge (`beta.12` → `v1.0.0`)

| Install Mode | Packages Installed | Behavior |
| --- | --- | --- |
| **Default (`npm i -g zealakit` / `npx zealakit`)** | `zealakit` + `@zealakit/sdk` + `optionalDependencies` (`@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-uxui`) | Full `beta.12` parity (`create`, `--stack`, `add`, `deps`, `uxui`, 17 MCP tools) |
| **Lean Core (`npm i -g zealakit --omit=optional`)** | `zealakit` + `@zealakit/sdk` only | Pure analytic CLI (`analyze`, `plan`, `review`, `workflow`, Core `check`/MCP); missing packs prompt before install |
| **Opt-in packs (`@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d`)** | Installed explicitly via `npm i -g` or `install.sh --with-*` | Never auto-installed; zero restart required after mid-session install |

**Keep repo-root `templates/` & `recipes/` in git:** `packages/pack-coding/package.json` stages them without symlinks during `prepack` (`scripts/stage-pack-coding.ts add` + `pack-dotfiles.ts add`) and removes staged copies in `postpack`.

---

## 2. Packaging Guardrails

| Hazard | Fix |
| --- | --- |
| `Registry` / `AsyncLocalStorage` split-brain | Keep `@zealakit/sdk` external (never match `/^@zealakit\//` in `tsup.config.ts` `noExternal`). |
| Hardcoded `PACKAGE_ROOT` | Resolve roots with `findNamedPackageRoot(pkgName, import.meta.url)` from `@zealakit/sdk`. |
| `unpkg.com/zealakit@...` 404 | Keep `zealakit.schema.json` & `zealakit-stack.schema.json` in root `zealakit`. |
| `zealakit/api` crash under `--omit=optional` | Use lazy guarded loaders in `zealakit/api`; canonical coding exports live in `@zealakit/zlk-pack-coding/api`. |
| `workspace:*` leak in tarballs | Allow `workspace:^` only in source for in-cohort targets; verify zero `workspace:` in packed `.tgz`. |
| `test:pack` chicken-and-egg 404 | Run dual-mode offline pack test: (1) full multi-tarball + (2) lean `--omit=optional`. |

---

## 3. `beta` → `rc` → `v1.0.0` Choreography

1. **Freeze `@beta`:** Leave `zealakit@1.0.0-beta.12` untouched.
2. **Stage `@rc` (`1.0.0-rc.1`):**
   - Bump all 6 publishable targets to `1.0.0-rc.1` (`"private": false`; `packages/cli` stays `"private": true` and bundled into root `dist/index.js`).
   - Publish bottom-up via `scripts/npm-publish.ts`: `sdk` → `pack-uxui` → `pack-coding` → `pack-multimedia` → `pack-3d` → `cli`.
   - Populate root `optionalDependencies` (`@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-uxui`) at cutover only — never pre-declare unpublished versions.
   - Soak both `npx zealakit@rc create ... --dry-run` and `npm i --omit=optional zealakit@rc`.
3. **Promote `@latest` (`v1.0.0`):**
   - Bump all 6 targets to `1.0.0` and publish with `--provenance`.
   - Attach `install.sh` + `SHA256SUMS` to GitHub Release `v1.0.0`.
   - Deprecate pre-split `zealakit@"<1.0.0"` with pointer to `zealakit@1.0.0` + `@zealakit/zlk-pack-coding`.
   - Ship post-`1.0.0` compatible `protocolVersion: 1` fixes independently as `1.0.x` patches.

---

## 4. Implementation Status (Phases 0–4)

| Phase | Deliverable | Status |
| :-: | --- | --- |
| Phase 0 | `@zealakit/sdk` extraction, cycles `C1`–`C6` broken, Satellite Protocol v1 | Done |
| Phase 1 | `skills/manifest.json`, Thin Router (`<= 1,000` tokens), Host-First Yielding, Lighthouse CLI, `analyze`/`plan`/`review`/`workflow` | Done |
| Phase 2 | `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d` wired | Done |
| Phase 3 | Thin harness adapters (`plugins/{claude-code,gemini,grok,deepseek}`), `scripts/install.sh`, `zealakit setup` | Done |
| Phase 4 | `1.0.0-rc.1` cutover (`optionalDependencies`, dual-mode `test:pack`, `test:integration`, `npm:publish:dry`) | Pending tag |

---

## 5. Release Verification Gate

Run before cutting `@rc` and `@latest` (exact release commands live in [release.en-US.md](../../guide/release/release.en-US.md)):

- `pnpm sync:skills && pnpm check:skills`
- `pnpm check && pnpm check:exports && pnpm catalog:check && pnpm docs:check`
- `pnpm typecheck && pnpm build`
- `pnpm test:security && pnpm test:unit && pnpm test:scaffold`
- `pnpm test:pack` (full multi-tarball + lean `--omit=optional`)
- `pnpm npm:publish:check && pnpm check:test-gate`
