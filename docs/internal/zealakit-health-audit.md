# Zealakit Health & Release-Readiness Audit

- **Audit date:** 2026-12-24 (refreshed after `8712bd87` + uncommitted `isolated` terminology refactor)
- **Target release path:** `1.0.0-beta.13` → `1.0.0-rc.1` → `1.0.0`
- **Actual branch audited:** `feat/product-factory-packs-and-hardening`

---

## 1. Executive Verdict

**Verdict: `READY FOR RC.1 PREP`**

- **Code, types, security, catalog, and unit tests are green:** `oxlint --deny-warnings` (`0/0`), `oxfmt --check` (`700` files), `tsc --noEmit` (`13/13` core/package/test/script/monitor projects verified on this run; `18` total in `pnpm typecheck`), `check-exports.ts`, `check-docs.mjs`, `sync-shared-skills.ts --check`, `sync-ecosystem-catalog.ts --check` (`107 packages, v1.0.0-beta.13`), `check-test-gate.ts`, `scripts/install.sh --dry-run`, `security-*.test.ts` (`104/104`), and `scripts/test.ts --unit` (`1026/1026`, `217` suites) all pass.
- **Previously open `cd3c68ce` blockers are now closed:**
  - `scripts/sync-ecosystem-catalog.ts --check` passes.
  - All 5 publishable satellite packages (`sdk`, `pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d`) have `"private": false` and appear in `PUBLISH_TARGETS` and `SATELLITE_PUBLISH_ORDER` inside `scripts/npm-publish.ts`.
  - `@zealakit/zlk-pack-multimedia` and `@zealakit/zlk-pack-3d` are real offline-first implementations (no `[Deferred Post-MVP]` stub labels remain in CLI help or manifests).
  - `internal/discipline-product/src/cli-dev.ts` now matches built `node dist/index.js` output for `info --protocol --json` (no `NODE_PATH` leakage from `tsx`).
  - Removed `brainstorm` / `analytic` commands now exit `2` with explicit migration hints pointing to `zealakit analyze --focus brd|prd`.
  - All legacy animal-metaphor and review-related `blind` terms have been standardized to `isolated` (`isolated-review-protocol.md`, `IsolatedChallengePacket`, `Context Isolation: Fresh Subagent (Isolated)`).
- **Remaining action before tagging `1.0.0-rc.1`:** Commit the staged `isolated` refactor + this refreshed audit doc, run full `pnpm test:pack` / integration checks on the clean candidate commit, and only populate root `optionalDependencies` (`@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-uxui`) at `1.0.0-rc.1` npm cutover (see Section 2 policy note).

---

## 2. Git, Version & `optionalDependencies` Policy

| Item | Value |
| --- | --- |
| Branch | `feat/product-factory-packs-and-hardening` |
| HEAD Commit | `8712bd87` (`feat: add context isolation, split planning, terse-chat, and provenance hardening`) |
| Pending Working-Tree Changes | `isolated` terminology refactor (`3` renames, `9` modified files) + refreshed `docs/internal/zealakit-health-audit.md` |
| `CHANGELOG.md` Top Entry | `## 1.0.0-beta.13` (matches all workspace manifests) |

### Version Lockstep Table

| Path | `name` | `version` | `private` | `license` | `zealakitPack.minCoreVersion` |
| --- | --- | --- | --- | --- | --- |
| `package.json` | `zealakit` | `1.0.0-beta.13` | `false` | `Apache-2.0 AND MIT` | — |
| `packages/cli/package.json` | `@zealakit/cli` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/sdk/package.json` | `@zealakit/sdk` | `1.0.0-beta.13` | `false` | `Apache-2.0` | — |
| `packages/pack-coding/package.json` | `@zealakit/zlk-pack-coding` | `1.0.0-beta.13` | `false` | `Apache-2.0 AND MIT` | `1.0.0-beta.13` |
| `packages/pack-coding/ecosystems/go/package.json` | `@zealakit/ecosystem-go` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/ecosystems/node/package.json` | `@zealakit/ecosystem-node` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/ecosystems/python/package.json` | `@zealakit/ecosystem-python` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/ecosystems/rust/package.json` | `@zealakit/ecosystem-rust` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-coding/ecosystems/godot/package.json` | `@zealakit/ecosystem-godot` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `packages/pack-uxui/package.json` | `@zealakit/zlk-pack-uxui` | `1.0.0-beta.13` | `false` | `Apache-2.0` | `1.0.0-beta.13` |
| `packages/pack-multimedia/package.json` | `@zealakit/zlk-pack-multimedia` | `1.0.0-beta.13` | `false` | `Apache-2.0` | `1.0.0-beta.13` |
| `packages/pack-3d/package.json` | `@zealakit/zlk-pack-3d` | `1.0.0-beta.13` | `false` | `Apache-2.0` | `1.0.0-beta.13` |
| `internal/core/package.json` | `@zealakit/core` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `internal/discipline-product/package.json` | `@zealakit/discipline-product` | `1.0.0-beta.13` | `true` | `Apache-2.0` | — |
| `internal/api/` | _(no `package.json`)_ | — | internal source | — | — |
| `internal/mcp/` | _(no `package.json`)_ | — | internal source | — | — |
| `plugins/{claude-code,gemini,grok,deepseek}` | `zealakit*` | `1.0.0` | thin adapters | `Apache-2.0` | — |

### Root `optionalDependencies` & Satellite Opt-In Policy

Root `package.json` intentionally has **no** `optionalDependencies` on this branch for two documented reasons:

1. **Pre-cutover publish safety (`docs/product-factory/en-us/plan-v1-satellites.md`):** Never pre-declare unpublished `@zealakit/zlk-pack-*` versions in root `optionalDependencies` before `1.0.0-rc.1` npm cutover, so local installs, dry-runs, and packed-manifest checks (`assertPackedNoWorkspaceDeps` in `scripts/npm-publish.ts`) never fail with 404 or raw `workspace:^` entries. At `1.0.0-rc.1` cutover, only `@zealakit/zlk-pack-coding` and `@zealakit/zlk-pack-uxui` are scheduled for root `optionalDependencies` (`--omit=optional` yields lean Analytic Core).
2. **`@zealakit/zlk-pack-multimedia` and `@zealakit/zlk-pack-3d` remain strictly opt-in:** Both packs are omitted from default `optionalDependencies` by design. Users install them explicitly via `npm i -g @zealakit/zlk-pack-multimedia` / `npm i -g @zealakit/zlk-pack-3d` or `scripts/install.sh --with-multimedia --with-3d`. Invoking `zealakit image|video|audio|3d` without the pack prints the 3-option confirmation prompt (exit `3`) and supports Host-First Yielding.

> **Local checkout resolution note:** In this repo checkout, `node_modules/@zealakit/zlk-pack-coding` and `node_modules/@zealakit/zlk-pack-uxui` have workspace symlinks while `pack-multimedia` and `pack-3d` do not, so both `node dist/index.js info --protocol --json` and `tsx internal/discipline-product/src/cli-dev.ts info --protocol --json` report `pack-coding`/`pack-uxui` as `co-installed` (`ready`) and `pack-multimedia`/`pack-3d` as `not-installed`.

---

## 3. Architecture & Boundary Check

### Workspace Layout

| Directory | Actual Contents | Boundary Status | Notes |
| --- | --- | --- | --- |
| `packages/` | `cli`, `sdk`, `pack-coding` (incl. `ecosystems/{go,node,python,rust,godot}`), `pack-uxui`, `pack-multimedia`, `pack-3d` | **PASS** | All 5 publishable satellites are `"private": false`; `packages/cli` stays `"private": true` because `tsup` bundles it into root `dist/index.js`. |
| `internal/` | `api`, `core`, `discipline-product`, `mcp` | **PASS** | Private/non-published modules only. `api` and `mcp` are source-only dirs without `package.json`. |
| `plugins/` | `claude-code`, `gemini`, `grok`, `deepseek` | **PASS** | Thin zero-duplication adapters; **10** commands each (`zlk-3d`, `zlk-analyze`, `zlk-code`, `zlk-create-audio`, `zlk-create-image`, `zlk-create-video`, `zlk-plan`, `zlk-review`, `zlk-uxui`, `zlk-workflow`). |
| `scripts/npm-publish.ts` | `PUBLISH_TARGETS` & `SATELLITE_PUBLISH_ORDER` | **PASS** | Covers all 6 publish targets in topological order: `sdk` → `pack-uxui` → `pack-coding` → `pack-multimedia` → `pack-3d` → `cli`. |
| `skills/` | `zealakit` router, `uxui/SKILL.md`, `progressive/{analyze,design-patterns,grill-me,plan,review,system-design,terse-chat,workflow}`, `disciplines/product/{ba,uxui}`, `media/{3d,audio,image,video}` | **PASS** | `skills/manifest.json` has `10` entries; `review/references/isolated-review-protocol.md` replaces legacy terminology; Lighthouse external catalog holds `graphify`, `archify`, `dify` (opt-in, read-only). |

### Stale Reference Scan (excluding `node_modules/`, `dist/`, `plans/`, `plans-02/`, `.git/`, historical `docs/`)

| Pattern | Hits | Assessment |
| --- | --- | --- |
| `tool-(coding\|uxui\|multimedia\|3d)` | `0` | Clean |
| `packages/ecosystem-` | `0` | Clean |
| `packages/(core\|discipline-product)` | `1` (`scripts/test-e2e-pack.ts:172`) | Intentional defense-in-depth check ensuring packed tarballs exclude `packages/discipline-product/` |
| `apps/(cli\|api\|mcp)` | `23` | `0` stale repo references — all hits are `@tauri-apps/{api,cli}` or scaffolded consumer monorepo `apps/api` paths |

---

## 4. CLI & Protocol Check

### `zealakit --help` (`node dist/index.js --help`, exit `0`)

Commands: `create`, `info`, `doctor`, `check`, `skill`, `tools`, `deps`, `add`, `outdated`, `recipe`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`. No `[Deferred Post-MVP]` labels remain. `workflow` and `review` emit `resourceBudget` (and `executionQueue` in `workflow`) from the `node:os` resource-aware concurrency guard.

### `zealakit info --protocol --json` (exit `0`)

| Execution Mode | `protocolVersion` | `@zealakit/zlk-pack-coding` | `@zealakit/zlk-pack-uxui` | `@zealakit/zlk-pack-multimedia` | `@zealakit/zlk-pack-3d` |
| --- | --- | --- | --- | --- | --- |
| Built `node dist/index.js` | `1` | `1.0.0-beta.13` (`co-installed`) | `1.0.0-beta.13` (`co-installed`) | `not-installed` | `not-installed` |
| Dev `tsx internal/discipline-product/src/cli-dev.ts` | `1` | `1.0.0-beta.13` (`co-installed`) | `1.0.0-beta.13` (`co-installed`) | `not-installed` | `not-installed` |

### Removed Aliases (`brainstorm` / `analytic`)

- `node dist/index.js brainstorm --json` → **exit `2`**: `Command replaced by analyze` → `Run: zealakit analyze --focus brd [options]`
- `node dist/index.js analytic --json` → **exit `2`**: `Command replaced by analyze` → `Run: zealakit analyze --focus prd [options]`

### Missing-Pack Grilling Output (`node dist/index.js video`, exit `3`)

```text
[Zealakit] Missing pack @zealakit/zlk-pack-multimedia for multimedia asset pipelines.
Confirm next step:
  1. Run: npm i -g @zealakit/zlk-pack-multimedia
  2. Yield / use host harness multimedia tools if available
  3. Skip the media step and keep text/spec artifacts only
```

---

## 5. Verification Gate Matrix

> **Sandbox note:** `pnpm` fails inside the sandbox with `EPERM` reading `~/Library/Preferences/pnpm/config.yaml`, so binaries were executed directly via `./node_modules/.bin/*` and `node` (with `XDG_CONFIG_HOME=/tmp/zk-xdg` for `scripts/test.ts --unit`).

| Command | Status | Result / Exact Output |
| --- | --- | --- |
| `./node_modules/.bin/oxlint --deny-warnings` | `PASS` | `0 warnings and 0 errors` (`423` files, `140` rules) |
| `./node_modules/.bin/oxfmt --check` | `PASS` | `All matched files use the correct format.` (`700` files) |
| `tsc --noEmit` (`13` core/package/test/script/monitor projects) | `PASS` | Exit `0` (`ALL_13_TSC_OK`) |
| `./node_modules/.bin/tsup` + `tsc -p internal/api/tsconfig.build.json` | `PASS` | Built `dist/api.js` and `dist/index.js` |
| `./node_modules/.bin/tsx scripts/check-exports.ts` | `PASS` | `No dead exports in @zealakit/core/internal.` |
| `node .agents/skills/repo-docs/check-docs.mjs` | `PASS` | `docs OK — 1 unit(s)` |
| `./node_modules/.bin/tsx scripts/sync-shared-skills.ts --check` | `PASS` | `Shared skill copies are in sync.` |
| `./node_modules/.bin/tsx scripts/sync-ecosystem-catalog.ts --check` | `PASS` | `Ecosystem package catalog is up to date (107 packages, v1.0.0-beta.13).` |
| `./node_modules/.bin/tsx scripts/check-test-gate.ts` | `PASS` | `test-gate: PASS — Covered by 7 test file(s).` |
| `sh -n scripts/install.sh && sh scripts/install.sh --dry-run` | `PASS` | `[dry-run] Node: v26.15.1 \| Package manager: pnpm \| Detected harnesses: gemini \| Would run: pnpm add -g zealakit@1.0.0-beta.13` |
| `./node_modules/.bin/tsx --test tests/unit/security-*.test.ts` | `PASS` | `104/104` passed (`33` suites, `0` failed) |
| `XDG_CONFIG_HOME=/tmp/zk-xdg ./node_modules/.bin/tsx scripts/test.ts --unit` | `PASS` | `1026/1026` passed (`217` suites, `0` failed) |

---

## 6. Terminology & Provenance Hygiene

- Case-insensitive scan across active trees (`packages/`, `internal/`, `plugins/`, `skills/`, `.agents/`, `scripts/`, `monitor/`, `tests/`, `docs/`, `schema/`, `AGENTS.md`, `README.md`, `README_DEV.md`, `NOTICE`) confirms `0` unintended legacy metaphor, external reference, or review-related `blind` matches.
- Intentional remaining matches are limited to negative assertions in `tests/unit/security-distillation-provenance.test.ts`, `tests/unit/showcase-audit-fixes.test.ts`, and `tests/unit/terse-chat-skill.test.ts`, `colorblind-safe` in `packages/pack-uxui/src/templates.ts`, and non-review adverbs (`assume ... blindly`, `Do NOT upgrade blindly`).
- Dual licensing remains consistent: root `zealakit` and `pack-coding` are `Apache-2.0 AND MIT`; all other packages/plugins are `Apache-2.0`.

---

## 7. Remaining Pre-`1.0.0-rc.1` / `1.0.0` Checklist

1. **Commit pending changes:** Commit the `isolated` terminology refactor and this refreshed health audit doc on `feat/product-factory-packs-and-hardening` (do not push or tag before final review).
2. **`1.0.0-rc.1` cutover step only:** Populate root `package.json` `optionalDependencies` with `@zealakit/zlk-pack-coding` and `@zealakit/zlk-pack-uxui` at the published `rc.1` version (keeping `@zealakit/zlk-pack-multimedia` and `@zealakit/zlk-pack-3d` opt-in).
3. **Full release verification on the clean `1.0.0-rc.1` tag candidate:** Run `pnpm test:pack`, `pnpm test:integration`, `pnpm test:go`, and `pnpm test:python`, plus `pnpm npm:publish:dry` before pushing tags.
