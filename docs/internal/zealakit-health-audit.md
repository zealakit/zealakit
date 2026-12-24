# Zealakit Health & Release-Readiness Audit

- **Audit date:** 2026-12-24 (read-only; no source, test, config, or existing doc files modified)
- **Target release path:** `1.0.0-beta.13` → `1.0.0-rc.1` → `1.0.0`
- **Actual branch audited:** `feat/product-factory-packs-and-hardening` (prompt referenced `feat/discipline-product-and-security-plans-34-35`, which is not the checked-out branch)

---

## 1. Executive Verdict

**Verdict: `READY WITH WARNINGS`**

- **Code, types, security, and unit tests are green:** `oxlint --deny-warnings` (`0/0`), `oxfmt --check` (`639` files), all `17` `tsc --noEmit` projects, `check-exports.ts`, `check-docs.mjs`, `check-skills`, `check-test-gate.ts`, `scripts/install.sh --dry-run`, `security-*.test.ts` (`103/103`), and the consolidated unit suite (`979/979`, `210` suites, run on this identical tree before the read-only audit) all pass.
- **Not yet ready to cut `1.0.0-rc.1` without cleanup:** The working tree has `49` uncommitted entries, `scripts/sync-ecosystem-catalog.ts --check` **fails** due to catalog drift from sibling repos, `publishable` satellite manifests (`packages/sdk`, `packages/pack-coding`, `packages/pack-uxui`) still have `"private": true`, `scripts/npm-publish.ts` `PUBLISH_TARGETS` only includes `cli`, and root `package.json` has no `optionalDependencies` bridge wired yet.
- **Two explicit divergences from the audit checklist:** (1) Current branch is `feat/product-factory-packs-and-hardening` (`cd3c68ce`), not `feat/discipline-product-and-security-plans-34-35`. (2) `brainstorm` and `analytic` (and `/zlk-brainstorm`, `/zlk-analytic`) were **intentionally removed** pre-`1.0.0` rather than kept as deprecated compat aliases; they now exit `2` (`Unknown command`).

---

## 2. Git & Version Snapshot

| Item | Value |
| --- | --- |
| Branch | `feat/product-factory-packs-and-hardening` |
| HEAD Commit | `cd3c68ce` (`feat: consolidate packages/internal, rename pack-*, add harness plugins & 08a/08b hardening`) |
| Dirty / Untracked Entries | **49 total** (`40` modified `M`, `7` deleted `D`, `2` untracked `??`: `skills/progressive/analyze/`, `skills/zealakit/commands/zlk-analyze.md`) |
| `CHANGELOG.md` Top Entry | `## 1.0.0-beta.13` (matches all workspace manifests) |
| Unexpected Root Files | None flagged (`dist/` freshly rebuilt, `.sandbox/` present, `plans-02/` gitignored) |

### Version Lockstep Table

| Path | `name` | `version` | `private` | `license` | `zealakitPack.minCoreVersion` |
| --- | --- | --- | --- | --- | --- |
| `package.json` | `zealakit` | `1.0.0-beta.13` | `false` | `Apache-2.0 AND MIT` | — |
| `packages/cli/package.json` | `@zealakit/cli` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/sdk/package.json` | `@zealakit/sdk` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/package.json` | `@zealakit/pack-coding` | `1.0.0-beta.13` | `true` | `Apache-2.0 AND MIT` | `1.0.0-beta.13` |
| `packages/pack-coding/ecosystems/go/package.json` | `@zealakit/ecosystem-go` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/ecosystems/node/package.json` | `@zealakit/ecosystem-node` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/ecosystems/python/package.json` | `@zealakit/ecosystem-python` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/ecosystems/rust/package.json` | `@zealakit/ecosystem-rust` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-uxui/package.json` | `@zealakit/pack-uxui` | `1.0.0-beta.13` | `true` | `Apache-2.0` | `1.0.0-beta.13` |
| `packages/pack-multimedia/package.json` | `@zealakit/pack-multimedia` | `1.0.0-beta.13` | `true` | `Apache-2.0` | `1.0.0-beta.13` |
| `packages/pack-3d/package.json` | `@zealakit/pack-3d` | `1.0.0-beta.13` | `true` | `Apache-2.0` | `1.0.0-beta.13` |
| `internal/core/package.json` | `@zealakit/core` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `internal/discipline-product/package.json` | `@zealakit/discipline-product` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `internal/api/` | _(no `package.json`)_ | — | internal source | — | — |
| `internal/mcp/` | _(no `package.json`)_ | — | internal source | — | — |
| `plugins/{claude-code,gemini,grok,deepseek}` | `zealakit*` | `1.0.0` | thin adapters | `Apache-2.0` | — |

> **Note on `optionalDependencies`:** Root `package.json` currently has **no** `optionalDependencies` field (`[]`). `packages/cli` stays `"private": true` intentionally because `tsup` bundles it into the root `zealakit` facade (`dist/index.js`).

---

## 3. Architecture & Boundary Check

### Workspace Layout

| Directory | Actual Contents | Boundary Status | Notes |
| --- | --- | --- | --- |
| `packages/` | `cli`, `sdk`, `pack-coding` (incl. `ecosystems/{go,node,python,rust}`), `pack-uxui`, `pack-multimedia` (stub), `pack-3d` (stub) | **PASS (layout)** / **WARN (release flags)** | All 6 packages sit under `packages/`; `sdk`, `pack-coding`, `pack-uxui` are still `"private": true` pre-`rc.1`. |
| `internal/` | `api`, `core`, `discipline-product`, `mcp` | **PASS** | Private/non-published modules only. `api` and `mcp` are source-only dirs without `package.json`. |
| `plugins/` | `claude-code`, `gemini`, `grok`, `deepseek` | **PASS** | Thin zero-duplication adapters (no `templates/` or `recipes/`); 5 commands each (`zlk-analyze`, `zlk-plan`, `zlk-review`, `zlk-uxui`, `zlk-code`). Zero leftover `cursor/` or `zed/` plugin dirs. |
| `apps/` | _(removed)_ | **PASS** | Confirmed absent from root. |
| Editor MCP/Rule Docs | `README.md`, `docs/product-factory/{en-us,vi-vn}/{brd,spec}.md` | **PASS** | Cursor and Zed are documented as direct `zealakit mcp --root .` + `AGENTS.md` / `CLAUDE.md` / `.agents/rules/zealakit.mdc` consumers. |

### `pnpm-workspace.yaml` Status

- Workspace globs: `.`, `packages/*`, `packages/pack-coding/ecosystems/*`, `internal/*`, `plugins/*`, `templates/node/*` — aligned with disk layout.
- `allowBuilds`: `@parcel/watcher: true`, `@swc/core: true`, `esbuild: true`, `core-js: false`, **`unrs-resolver: false`** (explicitly disabled, no longer a blocking ignored-build prompt).
- `minimumReleaseAgeExclude`: lists pinned recent package versions (clean, no wildcards).

### Stale Reference Scan (excluding `node_modules/`, `dist/`, `plans/`, `plans-02/`, `.git/`)

| Pattern | Live Config / Build / Scripts | Tests / Monitor / Agent Docs | Historical `docs/` | Assessment |
| --- | --- | --- | --- | --- |
| `tool-(coding\|uxui\|multimedia\|3d)` | `0` | `2` (`tests/unit/satellite-uxui-and-coding.test.ts:81,108` test titles) | `0` | Low-risk wording cleanup |
| `packages/ecosystem-` | `0` | `25` (`README_DEV.md`, `AGENTS.md`, `.agents/**`, `monitor/{index.html,README.md}`, `templates/go/README.md`) | `118` | Docs/prompts drift (P1) |
| `packages/(core\|discipline-product)` | `1` (`scripts/test-e2e-pack.ts:170`, kept alongside `internal/discipline-product/`) | `20` (`README_DEV.md`, `AGENTS.md`, `.agents/**`) | `408` | Docs drift (P1); script check is harmless defense-in-depth |
| `apps/(cli\|api\|mcp)` | `0` | `27` (`monitor/`, `README_DEV.md`, `AGENTS.md`, `.agents/`, `skills/zealakit/reference.md`, `tests/` fixture text) | `394` | Docs drift (P1); `@tauri-apps/{api,cli}` and scaffolded monorepo `apps/web`/`apps/api` in `stack.ts` are **false positives** |

---

## 4. CLI & Protocol Check

### `zealakit --help` (via `tsx internal/discipline-product/src/cli-dev.ts --help`, exit `0`)

```text
Usage: zealakit [options] [command]
Commands:
  create, info, doctor, check, skill, tools, deps, add, outdated, recipe, mcp
  analyze [options]   Unified discovery & business analysis packet (offline, zero LLM; --focus brd|prd|gdd|all)
  plan [options]      Product Factory phased plan packet & starter plan.md (not scaffold --dry-run)
  review [options]    Offline review audit combining check, skill audit, and git state (review-report.md)
  uxui [options]      Text-only UX/UI specs via @zealakit/pack-uxui (grills if not installed)
  img, vid, aud       Multimedia pipelines via @zealakit/pack-multimedia [Deferred Post-MVP]
  3d [options]        3D scene & mesh pipeline via @zealakit/pack-3d [Deferred Post-MVP]
  setup [options]     Cross-platform setup summary, harness detection, and satellite check

Satellite packs (on-demand; grill before install):
  uxui            Text-only UX/UI specs    [@zealakit/pack-uxui]
  img, vid, aud   Multimedia pipelines     [@zealakit/pack-multimedia, Post-MVP]
  3d              3D scenes & meshes       [@zealakit/pack-3d, Post-MVP]
```

### `zealakit analyze --help` (exit `0`)

Supports `--focus <mode>` (`brd`, `prd`, `gdd`, `all`; default `all`), `--json`, `--prompt`, `--init`, `--cwd <dir>`, `--domain <mode>` (`software` or `game`), `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`.

### `zealakit info --protocol --json` (exit `0`)

| Execution Mode | `protocolVersion` | `@zealakit/pack-coding` | `@zealakit/pack-uxui` | `@zealakit/pack-multimedia` | `@zealakit/pack-3d` |
| --- | --- | --- | --- | --- | --- |
| Built `node dist/index.js` | `1` | `1.0.0-beta.13` | `1.0.0-beta.13` | `not-installed` | `not-installed` |
| Dev `tsx ... cli-dev.ts` | `1` | `1.0.0-beta.13` | `1.0.0-beta.13` | `1.0.0-beta.13` (`co-installed`) | `1.0.0-beta.13` (`co-installed`) |

> **Finding:** `tsx` injects `node_modules/.pnpm/node_modules` into `NODE_PATH`, which causes dev runs to resolve workspace-hoisted `[Deferred Post-MVP]` stubs as `"installed": true`. Built `node dist/index.js` behaves correctly.

### Removed Aliases (`brainstorm` / `analytic`)

- `zealakit brainstorm --json` → **exit `2`**: `'zealakit brainstorm --json' is not a command.`
- `zealakit analytic --json` → **exit `2`**: `'zealakit analytic --json' is not a command.`
- Note: These were removed intentionally pre-`1.0.0` (no deprecated aliases kept). Both `skills/manifest.json` (`9` entries, `analyze` primary) and all 4 harness `plugin.json` manifests (`5` commands each) are aligned.

### Missing-Pack Grilling Output (`node dist/index.js vid`, exit `3`)

```text
[Zealakit] Missing pack @zealakit/pack-multimedia for multimedia asset pipelines.
Confirm next step:
  1. Run: npm i -g @zealakit/pack-multimedia
  2. Yield / use host harness multimedia tools if available
  3. Skip the media step and keep text/spec artifacts only
```

Host-First Yielding is verified by `tests/unit/security-factory-adversarial.test.ts` and `tests/unit/factory-cli-router-and-grill.test.ts`.

---

## 5. Verification Gate Matrix

> **Sandbox note:** `pnpm` fails inside the sandbox with `EPERM` reading `/Users/huynguyen/Library/Preferences/pnpm/config.yaml`, so binaries were executed directly via `./node_modules/.bin/*` and `node`.

| Command | Status | Result / Exact Output |
| --- | --- | --- |
| `./node_modules/.bin/oxlint --deny-warnings` | `PASS` | `0 warnings and 0 errors` (`400` files, `140` rules) |
| `./node_modules/.bin/oxfmt --check` | `PASS` | `All matched files use the correct format.` (`639` files) |
| `tsc --noEmit` (all `17` tsconfig projects) | `PASS` | Exit `0` (`TYPECHECK_17_OK`) |
| `./node_modules/.bin/tsx scripts/check-exports.ts` | `PASS` | `No dead exports in @zealakit/core/internal.` |
| `node .agents/skills/repo-docs/check-docs.mjs` | `PASS` | `docs OK — 1 unit(s)` |
| `./node_modules/.bin/tsx scripts/sync-shared-skills.ts --check` | `PASS` | `Shared skill copies are in sync.` |
| `./node_modules/.bin/tsx scripts/check-test-gate.ts` | `PASS` | `test-gate: PASS — Covered by 90 test file(s).` |
| **`./node_modules/.bin/tsx scripts/sync-ecosystem-catalog.ts --check`** | **`FAIL`** | **`Ecosystem package catalog drifted from sibling repositories. Run \`pnpm catalog:sync\`.`** |
| `sh -n scripts/install.sh` | `PASS` | Exit `0` |
| `sh scripts/install.sh --dry-run` | `PASS` | `[dry-run] Node: v26.15.1 \| Package manager: pnpm \| Detected harnesses: gemini \| Would run: pnpm add -g zealakit` |
| `tsx internal/discipline-product/src/cli-dev.ts --help` | `PASS` | Exit `0` (lists `analyze`, `plan`, `review`, `uxui`, `img`, `vid`, `aud`, `3d`, `setup`) |
| `tsx internal/discipline-product/src/cli-dev.ts analyze --help` | `PASS` | Exit `0` (`--focus brd\|prd\|gdd\|all`) |
| `tsx internal/discipline-product/src/cli-dev.ts info --protocol --json` | `PASS` | Exit `0` (`protocolVersion: 1`, `tsx` `NODE_PATH` resolves Post-MVP stubs; `node dist/index.js` reports them `not-installed`) |
| `tsx internal/discipline-product/src/cli-dev.ts brainstorm\|analytic --json` | `INFO` | Exit `2` (`Unknown command` — removed intentionally pre-`1.0.0`, **not** compat aliases) |
| `node dist/index.js vid` | `PASS` | Exit `3` (3-option missing-pack grilling prompt) |
| `tsx --test tests/unit/security-*.test.ts` | `PASS` | `103/103` passed (`33` suites, `0` failed) |
| `tsx scripts/test.ts --unit` _(run immediately prior, zero edits since)_ | `PASS` | `979/979` passed (`210` suites, `0` failed) |

---

## 6. Security & License Quick-Audit

| Check | Status | Details |
| --- | --- | --- |
| Root `LICENSE` & `NOTICE` | `PASS` | Apache-2.0 root license; `NOTICE` documents core/schemas/skills Apache-2.0 and `templates/` + `recipes/` MIT carve-out. |
| `templates/LICENSE` & `recipes/LICENSE` | `PASS` | Both exist (`1101` bytes each), MIT License, Copyright 2026 Huy Edward Nguyen. |
| Workspace `package.json` `license` fields | `PASS` | Root `zealakit` and `pack-coding` are `Apache-2.0 AND MIT`; all others are `Apache-2.0` (verified by `security-distillation-provenance.test.ts`). |
| Distillation / copyright gate | `PASS` | `tests/unit/security-distillation-provenance.test.ts`: `2/2` passed (no blocked licenses or temp-refs verbatim lifts). |
| `auditSkillDirectory` on skills & plugins | `PASS` | `skills/zealakit`, `skills/progressive/{analyze,plan,review}`, and `plugins/{claude-code,gemini,grok,deepseek}` all returned `verdict: "pass"`, `0` findings. |
| Remote exec scan (`curl\|sh`, `wget\|sh`, `irm\|iex`) | `PASS` | `0` matches across `packages/`, `internal/`, `plugins/`, `skills/`, `scripts/`. |
| Prompt-injection & adversarial security suites | `PASS` | `tests/unit/security-*.test.ts`: `103/103` passed. |

---

## 7. Blockers & Prioritized Fix List

### P0 — Must Fix Before `1.0.0-rc.1`

1. **Sync ecosystem catalog drift:** `scripts/sync-ecosystem-catalog.ts --check` fails (`Ecosystem package catalog drifted from sibling repositories`). Run `pnpm catalog:sync` (outside sandbox if sibling repos are accessed) and verify `--check` exits `0`.
2. **Commit & stabilize the 49 dirty working-tree entries:** `scripts/npm-publish.ts` rejects dirty trees unless `--allow-dirty` is passed. Review and commit the `1.0.0-beta.13` + `analyze` changes cleanly before tagging `1.0.0-rc.1`.
3. **Wire multi-package publish configuration (if publishing satellites for `rc.1`):**
   - Flip `"private": false` on `packages/sdk`, `packages/pack-coding`, and `packages/pack-uxui` (keep `packages/cli`, `pack-multimedia`, `pack-3d` private for MVP).
   - Expand `PUBLISH_TARGETS` in `scripts/npm-publish.ts` beyond `["cli"]` to match `SATELLITE_PUBLISH_ORDER` (`sdk`, `pack-uxui`, `pack-coding`, `cli`).
   - Decide and wire root `package.json` `optionalDependencies` if `npm i -g zealakit` should pull `@zealakit/pack-coding` / `@zealakit/pack-uxui` by default.

### P1 — Should Fix Before `1.0.0`

4. **Update stale internal/agent docs to `packages/` vs `internal/` layout:** Refresh `AGENTS.md`, `README_DEV.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md`, `monitor/{index.html,README.md}`, and `templates/go/README.md` (currently referencing `packages/core/`, `packages/ecosystem-*`, and `apps/{cli,api,mcp}`).
5. **Minor wording cleanup:** Update test titles mentioning `tool-uxui`/`tool-coding` in `tests/unit/satellite-uxui-and-coding.test.ts:81,108`, and remove redundant `packages/discipline-product/` check from `scripts/test-e2e-pack.ts:170` if no longer desired.
6. **Confirm branch & release notes:** Reconcile working branch `feat/product-factory-packs-and-hardening` vs `feat/discipline-product-and-security-plans-34-35` before opening release PR. Also ensure `zealakit` docs/error messages clearly tell users encountering removed `brainstorm`/`analytic` commands to run `zealakit analyze` instead of `zealakit create`.
7. **Fix `cli-dev.ts` `tsx` `NODE_PATH` leakage (optional dev polish):** Document or strip `NODE_PATH` in `internal/discipline-product/src/cli-dev.ts` so dev `info --protocol --json` matches built `dist/index.js` behavior for uninstalled Post-MVP packs.

### P2 — Post-MVP / Nice-to-Have

8. Promote `@zealakit/pack-multimedia` and `@zealakit/pack-3d` out of `[Deferred Post-MVP]` stub status once pipelines and external tool approvals are ready.
9. Consider refreshing historical `docs/internal/zealakit-context.md` (46 KB) and `docs/specs/` if contributors still consult them.
10. Run full `pnpm test:pack`, `pnpm test:integration`, `pnpm test:go`, and `pnpm test:python` on the clean `1.0.0-rc.1` candidate commit.
