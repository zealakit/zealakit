# Migration & Release Plan: Analytic-Core + 4 Satellite Packages (`v1.0.0` MVP)

- **Target Release:** `v1.0.0` (`@latest`) via `1.0.0-rc.1` (`@rc`)
- **Baseline:** `zealakit@1.0.0-beta.13` (prior `1.0.0-beta.12` frozen on `@beta`)
- **Author:** Huy NQ
- **Date:** 2026-12-24
- **Status:** In Progress (ready for `1.0.0-rc.1`)
- **Companion Docs:** [brd.md](./brd.md) · [spec.md](./spec.md)
- **Language:** English (`en-us`) · [Tiếng Việt](../vi-vn/plan-v1-satellites.md)

---

## 1. Target Package Topology & License Split

`pnpm-workspace.yaml` separates npm-publishable **`packages/*`** (`packages/pack-coding/ecosystems/*`), private non-published **`internal/*`**, and independently packaged thin harness adapters **`plugins/*`**. The obsolete `apps/` directory is removed.

| Package | Workspace Path | License | `v1.0.0` Publish Role | Tarball Contents |
| --- | --- | --- | --- | --- |
| `@zealakit/sdk` | `packages/sdk/` | `Apache-2.0` | Target 1 `[Planned MVP]` | Pure kernel: path safety, security rules/scanner, `preinstall-gate`, `run-process`, generic frontmatter parser, Satellite Protocol v1 types |
| `@zealakit/pack-uxui` | `packages/pack-uxui/` | `Apache-2.0` | Target 2 (canary) `[Implemented]` -> Extract `[Planned MVP]` | Text-only `uxui` skill, `ux-system`/`ux-spec` analyzer, `/zlk-uxui` |
| `@zealakit/pack-coding` | `packages/pack-coding/` | `Apache-2.0 AND MIT` | Target 3 `[Implemented]` -> Extract `[Planned MVP]` | 5 ecosystems (`ecosystems/{go,node,python,rust,godot}/`), staged `templates/` + `recipes/` + MIT `LICENSE` files, coding CLI/API |
| `zealakit` (Analytic Core) | `.` (root) + `packages/cli/` | `Apache-2.0 AND MIT` (target `Apache-2.0` post-extraction) | Target 4 `[Planned MVP]` | `bin.zealakit`, Lighthouse router, `manifest.json`, Thin Router, `ba`/analytic stages, Host-First Yielding, Core `check`/MCP, `schema/zealakit*.schema.json`, `optionalDependencies` bridge |
| `@zealakit/pack-multimedia` | `packages/pack-multimedia/` | `Apache-2.0` | `[Implemented]` | Offline specs, storyboard/cue-sheet schemas, dry-run FFmpeg plans & R/Y/G QA gate (`image`/`video`/`audio`) |
| `@zealakit/pack-3d` | `packages/pack-3d/` | `Apache-2.0` | `[Implemented]` | Offline 3D scene specs, PBR/UV/LOD budgets, WebGL/glTF/Godot 4 profiles & audit (`3d`) |
| `@zealakit/core`, `discipline-product`, `api`, `mcp` | `internal/*` | `Apache-2.0` | Private (`"private": true`) | Never published directly to npm; bundled into root `dist/` as needed |
| Thin harness adapters | `plugins/{claude-code,gemini,grok,deepseek}/` | `Apache-2.0` | Independent host publish | Zero-duplication plugin manifests, `zealakit info --protocol --json`, & `/zlk-*` guidance (editors use MCP + repo rules) |

---

## 2. Solving the `beta.12` -> `v1.0.0` Transition Trap

Because `zealakit@1.0.0-beta.12` bundles coding templates, recipes, 4 ecosystems, and `zealakit/api` inside one package, extracting `@zealakit/pack-coding` abruptly breaks `npx zealakit create` and existing callers.

| Install Mode | Packages Installed | Behavior |
| --- | --- | --- |
| **Default (`npm i -g zealakit` / `npx zealakit`)** | `zealakit` + `@zealakit/sdk` + `optionalDependencies` (`@zealakit/pack-coding`, `@zealakit/pack-uxui`) | 100% `beta.12` parity (`create`, `create --stack`, `add --dry-run`, `deps`, `uxui`, all 17 MCP tools) while root `zealakit` tarball stays pure Analytic Core |
| **Lean Analytic Core (`npm i -g zealakit --omit=optional`)** | `zealakit` + `@zealakit/sdk` only | Pure analytic CLI (`analyze --focus brd\|prd\|gdd\|all`, `plan`, `review`, Core `check`/MCP); missing satellites trigger the 3-option grilling prompt (`npm i -g @zealakit/pack-*` / host yield / continue analytic-only) |
| **On-demand satellite add** | Add `@zealakit/pack-coding` or `@zealakit/pack-uxui` mid-session | Next dispatch call detects and runs it with zero IDE restart (no negative caching) |

### Keeping Repo-Root `templates/` & `recipes/` Intact

- Do **not** `git mv` `templates/` or `recipes/` out of repo root. That preserves `pnpm-workspace.yaml` (`templates/node/*`), `scripts/sync-shared-skills.ts`, `pnpm test:scaffold`, `pnpm test:go`, `pnpm test:python`, and `pnpm catalog:check`.
- `packages/pack-coding/package.json` runs `scripts/stage-pack-coding.ts add` + `pack-dotfiles.ts add` in `prepack` (copying assets without symlinks to avoid npm HTTP 415) and cleans up in `postpack`.

---

## 3. Packaging, `bin`/`exports`, & `tsup` Guardrails

| Hazard | Root Cause in `beta.12` | Mandatory Fix |
| --- | --- | --- |
| `Registry` / `AsyncLocalStorage` split-brain | `tsup.config.ts` `noExternal: [/^@zealakit\//]` would bundle `@zealakit/sdk` twice | Narrow `noExternal` to private internal packages only; keep `@zealakit/sdk` external |
| Hardcoded `PACKAGE_ROOT` | `scaffold/paths.ts` searches for `"name": "zealakit"` | Replace with `findNamedPackageRoot(pkgName, import.meta.url)` in `@zealakit/sdk` |
| `unpkg.com/zealakit@...` 404 | `project-manifest.ts` writes `$schema` URLs pointing at `zealakit/schema/` | Keep `zealakit.schema.json` & `zealakit-stack.schema.json` in root `zealakit` |
| `zealakit/api` crash under `--omit=optional` | Static top-level imports of `@zealakit/ecosystem-*` in `internal/api/src/index.ts` | Lazy guarded loader in `zealakit/api` + canonical exports in `@zealakit/pack-coding/api` |
| `npm-publish.ts` `workspace:` rejection | `validateManifestForPublish()` rejects `workspace:` in source `dependencies` | Allow `workspace:^` in source for in-cohort targets; verify zero `workspace:` inside packed `.tgz` `package/package.json` |
| `test:pack` chicken-and-egg 404 | Packs only root `.tgz` and installs against npmjs | Run dual-mode offline pack test: (1) full multi-tarball install + (2) lean `--omit=optional` install |

---

## 4. `beta` -> `rc` -> `v1.0.0` npm `dist-tag` Choreography

1. **Freeze `beta`:** Leave `zealakit@1.0.0-beta.12` untouched on `@beta` so existing beta users are not broken mid-channel.
2. **Stage on `rc` (`1.0.0-rc.1`, `--tag rc`):**
   - Lockstep all 6 publishable manifests (`@zealakit/sdk`, `@zealakit/pack-uxui`, `@zealakit/pack-coding`, `@zealakit/pack-multimedia`, `@zealakit/pack-3d`, `zealakit`) to `1.0.0-rc.1` with `"private": false` (while `packages/cli` stays `"private": true` and bundled into root `zealakit`).
   - `PUBLISH_TARGETS` in `scripts/npm-publish.ts` follows bottom-up order: `sdk` -> `pack-uxui` -> `pack-coding` -> `pack-multimedia` -> `pack-3d` -> `cli`, with cohort `dist-tag` verification and per-target license checks.
   - Populate root `package.json` `optionalDependencies` (`@zealakit/pack-coding`, `@zealakit/pack-uxui`) at `1.0.0-rc.1` cutover only — never pre-declare unpublished versions in root `optionalDependencies` so local installs and dry-runs never 404.
   - Run live registry soak: `npx zealakit@rc create ... --dry-run` (default) AND `npm i --omit=optional zealakit@rc` (lean Analytic Core).
3. **Cut `v1.0.0` (`@latest`):**
   - Bump all 6 publishable packages to `1.0.0`, publish atomically bottom-up (`sdk` -> `pack-uxui` -> `pack-coding` -> `pack-multimedia` -> `pack-3d` -> `cli`) with `--provenance` OIDC in CI.
   - Attach `install.sh` + `SHA256SUMS` to GitHub Release `v1.0.0`.
   - Deprecate pre-split `zealakit@"<1.0.0"` with a clear migration pointer to `zealakit@1.0.0` + `@zealakit/pack-coding`.
   - After `v1.0.0`, compatible `protocolVersion: 1` fixes ship independently as `1.0.x` patches to the affected package without lockstep releases.

---

## 5. Plugin Auto-Update & Reload Behavior

- **Satellite patch/minor updates:** Thin plugins carry zero templates, recipes, or tool catalogs; upgrading a satellite requires zero plugin reinstall.
- **Mid-session satellite install:** Core MCP never negatively caches missing satellites and advertises `capabilities: { tools: { listChanged: true } }`; installing `@zealakit/pack-coding` mid-session activates on the next call.
- **Update & local status check:** `zealakit doctor --check-tools` checks Lighthouse external tools (`graphify`, `archify`, `dify`) via TTL cache; `loadedSatellites` reports local `@zealakit/pack-*` install resolution (`ready`/`not-installed`/`error`).
- **Claude Code plugin wrapper update:** Bump SemVer in `.claude-plugin/plugin.json` and marketplace manifest when slash shims change; instruct users to run `/reload-plugins`.

---

## 6. Incremental Migration Sequence (Phase 0–4 -> `plans-02/01`–`07`)

| Phase | Plan File | Deliverable | Risk / Rollback |
| :-: | --- | --- | --- |
| Phase 0 | `plans-02/01-extract-sdk-kernel-and-satellite-spi.md` | Extract `@zealakit/sdk` (`packages/sdk/`), break cycles `C1`–`C6`, add Satellite Protocol v1 + `findNamedPackageRoot`, additive 9-type `product-doc-frontmatter.schema.json`, narrow `tsup.config.ts` `noExternal`, exempt `plans-02/` | Zero runtime change to `beta.12` CLI/API/MCP; single-commit revert |
| Phase 1 | `plans-02/02-analytic-core-thin-router-and-manifest.md` | `skills/manifest.json` + `schema/skill-manifest.schema.json`, Thin Router Safety Kernel (`<= 1,000` tokens combined upfront), `ba` graduation, `analyze`/`plan`/`review` capsules, `<= 20`-line `/zlk-*` shims | Additive skill split; restores monolithic `SKILL.md` on revert |
| Phase 1 | `plans-02/03-host-first-yielding-and-config-policy.md` | `loadYieldPolicy()`, `resolveYieldDecision()`, Plan 30 non-escalation, non-yieldable security gates, symlink/audit-hardened `inspectCompanionHarness()` | Isolated module; revert removes yield layer cleanly |
| Phase 1 | `plans-02/04-lighthouse-cli-router-and-grilling-dispatch.md` | Zero-LLM Analytic-Core stage commands, Lighthouse `--help`, CWD-immune subprocess Satellite Router, Example A grilling fallback, `ZEALAKIT_DEBUG=satellites`, `info --protocol` | Additive CLI routes; `beta.12` commands remain untouched |
| Phase 2 | `plans-02/05-extract-pack-uxui-and-pack-coding-satellites.md` | Step 2A canary extract `@zealakit/pack-uxui`; Step 2B extract `@zealakit/pack-coding` (`prepack`/`postpack` staging, `optionalDependencies` bridge, guarded `zealakit/api` & Core MCP proxy, dual-mode offline `test:pack`) | Revert restores single-tarball Phase 1; repo-root `templates/`/`recipes/` never moved |
| Phase 3 | `plans-02/06-decoupled-agent-plugins-and-installer.md` | Zero-duplication `claude-code` / `gemini` / `grok` / `deepseek` harness adapters (editors use MCP + repo rules), release-pinned `scripts/install.sh` (`--with-{coding,uxui,multimedia,3d,plugin}`, `SHA256SUMS`, zero `curl | sh`), Windows note, `zealakit setup` | Additive files outside `dist/` runtime |
| Phase 4 | `plans-02/07-coordinated-publish-security-and-v1-release-gate.md` | Multi-target `scripts/npm-publish.ts`, 4-surface security adversarial tests (incl. CWD hijack), dual-mode `beta.12` compat suite, `1.0.0-rc.1` soak -> `v1.0.0` release gate | `beta.12` stays intact; abort before `@latest` promotion if any gate fails |

---

## 7. Release Verification Matrix

Every phase must keep these gates green (`plans-02/07` runs the full suite before `@rc` and `@latest`):

- `pnpm sync:skills && pnpm check:skills`
- `pnpm check` (`oxlint --deny-warnings && oxfmt --check`)
- `pnpm check:exports` & `pnpm typecheck` & `pnpm build`
- `pnpm docs:check`
- `pnpm test:security` & `XDG_CONFIG_HOME=/tmp/zk-test-cfg pnpm test:unit` & `pnpm test:scaffold`
- `XDG_CONFIG_HOME=/tmp/zk-test-cfg pnpm test:pack` (both full multi-tarball AND lean `--omit=optional`)
- `pnpm npm:publish:check` & `pnpm check:test-gate`
