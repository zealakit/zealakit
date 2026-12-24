# Technical Architecture & Specification: Zealakit Product Factory (`v1.0.0` MVP)

- **Target Release:** `v1.0.0` (MVP — first official release)
- **Baseline:** `zealakit@1.0.0-beta.12` (`feat/discipline-product-and-security-plans-34-35`)
- **Author:** Huy NQ
- **Date:** 2026-12-24
- **Status:** Draft for Implementation
- **Companion Docs:** [brd.md](./brd.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Language:** English (`en-us`) · [Tiếng Việt](../vi-vn/spec.md)

---

## Grounded Codebase Inventory (`v1.0.0-beta.12`)

- **Workspaces & bundling:** `pnpm-workspace.yaml` scopes `.`, `packages/*` (npm-publishable: `cli`, `sdk`, `pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d`), `packages/pack-coding/ecosystems/*`, `internal/*` (private non-published: `core`, `discipline-product`, `api`, `mcp`), `plugins/*`, and `templates/node/*`; `tsup.config.ts` keeps `@zealakit/sdk` and `@zealakit/pack-*` external.
- **Actual CLI commands (11):** `create` (incl. `--stack`, `--mode monorepo|polyrepo`, `--dry-run`), `info`, `doctor`, `check`, `skill` (`install|list|add|upgrade|audit`), `tools` (`list|guide|upgrade`), `deps` (`check|plan`), `add` (incl. `--dry-run` unified diff via `internal/core/src/project/diff.ts`), `outdated`, `recipe` (`init|validate`), `mcp`. Note: `diff` and `stack` are not separate top-level commands in `beta.12`.
- **Hardcoded root resolution:** `internal/core/src/scaffold/paths.ts` matches `package.json` `"name": "zealakit"` to derive `TEMPLATES_DIR` and `RECIPES_DIR`.
- **God Registry singleton:** `internal/core/src/registry/catalog.ts` holds coding and analytic maps in one module-level `defaultRegistry` + `AsyncLocalStorage`.
- **Layered config:** `packages/cli/src/config.ts` loads `$ZEALAKIT_CONFIG_DIR/config.json` -> `$XDG_CONFIG_HOME/zealakit/config.json` -> `~/.config/zealakit/config.json` -> `./zealakit.config.json` -> `--config` (Plan 30 non-escalation enforced).
- **Schema URLs:** `internal/core/src/project-manifest.ts` writes `https://unpkg.com/zealakit@${kitVersion}/schema/zealakit.schema.json` into generated repos.
- **Publish pipeline:** `scripts/npm-publish.ts` defines only `PUBLISH_TARGETS = [{ id: "cli" }]`, rejects `workspace:` in source `dependencies`, and hardcodes `"Apache-2.0 AND MIT"` on root `zealakit`.
- **Product discipline:** `internal/discipline-product` implements `ba` (`prd`, `data-events` + Plan 36 logical ERD), `uxui` (`ux-system`, `ux-spec` + 3 `surfaceMode`s), and `productDocCheckAnalyzer` (12 `DOC_*` rules, 400 soft / 800 hard lines), currently gated to `cli-dev.ts`.
- **Skills & security:** `skills/zealakit/SKILL.md` is the compact Thin Router (~16 lines); `packages/sdk/src/security/rules.ts` blocks `remote-exec` (`curl | sh`, `wget | sh`, `irm | iex`); `internal/mcp/src/server.ts` holds `PlanTokenStore` HMAC verification and 17 root-confined tools.

---

## 1. Architecture Decision Record (ADR)

### ADR-1: Acyclic Graph — `@zealakit/sdk` + Analytic Core (`zealakit`) + 4 `@zealakit/pack-*` Satellites

- **Status:** Accepted `[Planned MVP]`
- **Context:** Splitting `zealakit` directly into Analytic Core + `@zealakit/pack-coding` + `@zealakit/pack-uxui` hits 7 verified internal dependency edges (`C1`–`C7`) and risks `Registry`/`AsyncLocalStorage` split-brain if core helpers are bundled into multiple packages.
- **Decision:** Introduce one tiny, zero-domain, Apache-2.0 shared kernel package **`@zealakit/sdk`** (`packages/sdk/`, zero `@zealakit/*` deps, **external runtime dep NEVER matched by `tsup` `noExternal`**). Keep root **`zealakit`** as the lean Analytic Core CLI, Lighthouse router, and Core MCP (currently `"license": "Apache-2.0 AND MIT"` while bundling `templates/`/`recipes/`; post-extraction target `"Apache-2.0"`). Extract **`@zealakit/pack-uxui`** (canary, `"Apache-2.0"`) and **`@zealakit/pack-coding`** (`"Apache-2.0 AND MIT"`, wrapping `ecosystem-{node,go,python,rust,godot}`, `templates/`, `recipes/` via `prepack`/`postpack` staging while keeping `templates/` and `recipes/` at repo root in git). Register **`@zealakit/pack-multimedia`** and **`@zealakit/pack-3d`** as on-demand `[Implemented]` offline spec/plan/QA satellites. Keep TypeScript/Node `>=22.12.0` as the runtime.
- **Rationale:** Eliminates all circular dependencies, prevents duplicate `Registry` instances, preserves repo-root `templates/`/`recipes/` tests untouched, and isolates heavy media/3D runtimes outside core.
- **Trade-offs:** Adds multi-package topological publishing (`sdk` -> `pack-uxui` -> `pack-coding` -> `cli`) and a Satellite Protocol v1 contract.

### ADR-2: Subprocess Wire Boundary & CWD-Immune Dispatch (Zero `PATH` Scan, Zero Dynamic `import()`)

- **Status:** Accepted `[Planned MVP]`
- **Context:** Dynamically `import()`-ing external satellites inside `zealakit` or `internal/mcp/src/server.ts` exposes `PlanTokenStore`'s HMAC secret, filtered environment vars, stdout JSON-RPC framing, and native crash blast radius. Resolving binaries via `PATH` or CWD `./node_modules` enables repo-poisoned arbitrary code execution.
- **Decision:** Dispatch every satellite strictly via **out-of-process subprocess execution**: `runProcess(process.execPath, [verifiedAbsJsPath, ...args], { shell: false })` with `buildChildEnv("trusted")`. Resolve satellites strictly from (1) co-installed package store adjacent to running `zealakit` (`createRequire(import.meta.url)`) or (2) non-world-writable `$XDG_DATA_HOME/zealakit/tools/`. Reject CWD `./node_modules` unless `--allow-local-tools` is explicitly passed. Verify `realpath`, exact `pkg.name` against the frozen 4-package allowlist, and `"zealakitPack": { "protocolVersion": 1 }`. **No satellite defines an unprefixed `bin`.**
- **Rationale:** Preserves Core MCP security perimeter, protects JSON-RPC framing, and defeats `PATH`/CWD hijacking.
- **Trade-offs:** Subprocess startup overhead per satellite invocation (mitigated by lazy per-call spawning with 60s idle reap in MCP, zero background daemons).

### ADR-3: Thin Router + `skills/manifest.json` + Honest Token-Economics Budget

- **Status:** Accepted `[Planned MVP]`
- **Context:** `skills/zealakit/SKILL.md` is 26.6 KB (~6,500+ tokens) loaded eagerly at session start.
- **Decision:** Split into: (1) compact `skills/manifest.json` (**~200–300 tokens**, validated by `schema/skill-manifest.schema.json`, binding `owner: "zealakit-core"` or `satellite_package: "@zealakit/pack-*"`), (2) always-on Thin Router + Safety & Gate Kernel in `skills/zealakit/SKILL.md` (**~250–350 tokens**: routing order, Host-First Yielding, satellite grilling rule, untrusted-data fencing, pre-scaffold approval gate, no silent installs, multi-repo isolation), and (3) lazy-loaded canonical skills plus `<= 20`-line `/zlk-*` shims. Enforce **`<= 1,000 tokens`** combined upfront budget in CI.
- **Rationale:** ~85% upfront token reduction while keeping safety gates always-on and eliminating prose duplication.
- **Trade-offs:** One lazy-load read per active stage and one CI token-budget test.

### ADR-4: Split Two-Tier `check` + Reconciled Artifact Contracts under `docs/product/`

- **Status:** Accepted `[Planned MVP]`
- **Context:** `zealakit review` must work even when `@zealakit/pack-coding` is not installed, and `productDocCheckAnalyzer` currently calls `getAllCatalogPackages()` (`ecosystem-node`), creating a 3-way loop (`C5`).
- **Decision:** Split `check` into **Core tier** (always runs: `manifest.json` check, generic frontmatter/ID/line-cap linting for `prd`, `data-events`, `brd`, `spec`, `gdd`, `plan`, `review-report` via `@zealakit/sdk`, and `auditWorkspaceSkills()`) and **Domain tiers** (`@zealakit/pack-uxui` UX analyzer with optional JSON catalog snapshot or `DOC_UX_CATALOG_UNAVAILABLE` `info` diagnostic; `@zealakit/pack-coding` `zealakit.json`/layout/boundaries/modularity/deps/env checks). When a satellite is absent, Core finishes cleanly and emits a non-fatal `SATELLITE_UNAVAILABLE` / `codeCheck: "skipped"` notice plus install prompt. Keep `schema/zealakit.schema.json` and `schema/zealakit-stack.schema.json` in root `zealakit` so `unpkg.com/zealakit@.../schema/...` URLs remain valid. Require `<= 30`-line Executive Contract headers and existing `400`/`800` line caps on artifacts.
- **Rationale:** Breaks cycles `C1` and `C5`, eliminates false-green or false-error `check` runs, and preserves `beta.12` `$schema` links.
- **Trade-offs:** Two-tier diagnostic merging and split version tracking (`coreVersion` + `tools: { coding: "1.0.0" }`).

### ADR-5: Host-First Yielding & Non-Escalating Config Policy

- **Status:** Accepted `[Planned MVP]`
- **Context:** Project-local config is untrusted under Plan 30 (`packages/cli/src/config.ts`). Creating `.zealakit/config.json` fragments config and bypasses `auditWorkspaceSkills()`.
- **Decision:** Reuse layered config (`$ZEALAKIT_CONFIG_DIR/config.json` -> `$XDG_CONFIG_HOME/zealakit/config.json` -> `~/.config/zealakit/config.json` -> `./zealakit.config.json` -> `--config`) via `loadYieldPolicy()`. Project-local config cannot force auto-yield to unaudited local skills or override user `"zealakit"` settings. Core security/compliance gates (`check`, `skill-audit`, `preinstall-gate`) are **non-yieldable**. Emit structured `yieldDecision` objects in `--json` and MCP responses.
- **Rationale:** Preserves Plan 30 non-escalation boundaries and keeps yield behavior auditable.
- **Trade-offs:** Bare-terminal CLI runs cannot inspect live IDE MCP tools and rely on user `config.json` or flags.

### ADR-6: Zero-Catalog Thin Agent Plugins & Zero-Restart Mid-Session Activation

- **Status:** Accepted `[Planned MVP]`
- **Context:** IDE hosts cache MCP `tools/list` at startup, and exposing 40–60 full satellite tool schemas wastes ~4k–8k tokens per turn even when unused.
- **Decision:** Ship 4 thin agent harness plugins under `plugins/` — Claude Code (`plugins/claude-code/.claude-plugin/plugin.json` + `/reload-plugins`), Gemini / Antigravity (`plugins/gemini/`), Grok (`plugins/grok/`), and DeepSeek Harness `dsh` (`plugins/deepseek/`) — with **zero duplicated templates/recipes/catalogs**. For editors (Cursor, Zed), do not maintain separate editor plugins; configure the MCP server (`zealakit mcp --root .`) and repo rules (`AGENTS.md`, `CLAUDE.md`, `.agents/rules/zealakit.mdc`). Core MCP keeps a compact fixed tool surface, advertises `capabilities: { tools: { listChanged: true } }`, and **never negatively caches missing packs** — installing `@zealakit/pack-coding` mid-session works on the next call with zero IDE restart. `zealakit doctor --check-tools` checks Lighthouse external tools (`graphify`, `archify`, `dify`) via TTL cache while `loadedSatellites` reports local satellite install resolution (`ready`/`not-installed`/`error`).
- **Rationale:** Zero idle schema token tax, instant mid-session activation, and satellite patch releases require zero plugin updates.
- **Trade-offs:** Maintain 4 small host-specific manifest wrappers.

### ADR-7: Auditable Installer (`install.sh`) & Staged `beta` -> `rc` -> `v1.0.0` npm Cutover

- **Status:** Accepted `[Planned MVP]`
- **Context:** `rules.ts` blocks `curl | sh` (`remote-exec`), and `zealakit@1.0.0-beta.12` currently ships all coding templates/recipes inside `zealakit`.
- **Decision:** Distribute `install.sh` + `SHA256SUMS` as release-pinned assets (download -> verify SHA-256 -> `sh install.sh --dry-run` -> `sh install.sh`, wrapped in `main() { ... }; main "$@"`, core-only `--yes`, opt-in `--with-{coding,uxui,multimedia,3d,plugin}`, plus Windows `install.ps1` / `npx zealakit@1.0.0 setup` note). For npm publishing, freeze `beta` (`1.0.0-beta.12`) untouched, stage the split on `1.0.0-rc.1` (`--tag rc`), include `@zealakit/pack-coding` and `@zealakit/pack-uxui` in root `optionalDependencies` for `v1.0.0` default-install parity (`--omit=optional` yields lean Analytic Core), then publish atomically bottom-up (`sdk` -> `pack-uxui` -> `pack-coding` -> `cli`) to `latest` and deprecate `zealakit@"<1.0.0"`.
- **Rationale:** Complies with Zealakit's own security scanner and avoids breaking `beta.12` or `npx zealakit create` callers mid-channel.
- **Trade-offs:** Adds an `rc` soak gate and topological publish orchestration in `scripts/npm-publish.ts`.

---

## 2. Package & Satellite Boundaries

| Package | Location | License | Runtime Deps | Status | Responsibility |
| --- | --- | --- | --- | --- | --- |
| `@zealakit/sdk` | `packages/sdk/` | `Apache-2.0` | `fs-extra` only (zero `@zealakit/*`) | `[Implemented]` | Path/symlink containment, `findNamedPackageRoot`, pure security scanner/rules, `preinstall-gate`, `run-process`/`git-safe`, `diagnostics`, `resolveUserConfigDir`, pure `check-types`/`source-utils`, generic frontmatter/markdown parser, Satellite Protocol v1 types |
| `zealakit` (Analytic Core) | `.` (root pkg) | `Apache-2.0 AND MIT` (target `Apache-2.0` post-extraction) | `@zealakit/sdk`, `commander`, `@clack/prompts`, `picocolors` | `[Implemented]` | `bin.zealakit`, Lighthouse router, `manifest.json`, Thin Router Safety Kernel, 5-pillar `analyze` (`ba`, `plan`, `founder`, `arch`, `gdd`), Security-First `review` (6 sections), `grill-me`, `system-design`, Host-First Yielding, Core-tier `check`/MCP (`PlanTokenStore`), `schema/zealakit*.schema.json`, `optionalDependencies` bridge (at `rc.1`) |
| `@zealakit/pack-coding` | `packages/pack-coding/` | `Apache-2.0 AND MIT` | `@zealakit/sdk` (private `ecosystem-*` bundled) | `[Implemented]` | 5 ecosystems (incl. `godot` + `scope: "game"`), 31 `templates/` + `recipes/` (staged via `prepack`/`postpack`), `scaffold/`, `project/{add,diff,stack,layout,boundaries,modularity,dependencies,autofix}`, `sandbox-verify.ts`, `deps/`, `outdated`, `design-patterns`, coding CLI/API/MCP |
| `@zealakit/pack-uxui` | `packages/pack-uxui/` | `Apache-2.0` | `@zealakit/sdk` | `[Implemented]` | Text-only `uxui` skill, `--target web\|app\|game`, `--page`/`--style`/`--dir`, alpha-composited WCAG contrast, `P0`–`P2` anti-slop linter (`--audit --strict`), `/zlk-uxui` |
| `@zealakit/pack-multimedia` | `packages/pack-multimedia/` | `Apache-2.0` | `@zealakit/sdk` (+ optional external FFmpeg/spleeter/mediapipe) | `[Implemented]` | `image`, `video`, `audio`, `--game-asset`, `host`/`local`/`api` providers, `--execute --yes`, `evaluateMediaQa()`, `doctor`, `validate` |
| `@zealakit/pack-3d` | `packages/pack-3d/` | `Apache-2.0` | `@zealakit/sdk` (+ optional external Blender/Godot/gltfpack/vork) | `[Implemented]` | `3d plan\|audit\|validate\|doctor`, `--game-asset`, procedural `bpy`, Godot 4/Three.js scaffolds, `handoff.json`, progressive engine refs |
| Thin Agent Harness Plugins | `plugins/{claude-code,gemini,grok,deepseek}/` | `Apache-2.0` | Zero runtime deps | `[Implemented]` | `<= 20`-line `/zlk-*` shims (10 commands), Host-First Yielding rules, `zealakit info --protocol --json`, `zealakit mcp --root .` wiring (editors use MCP + repo rules) |

---

## 3. Verified Circular-Dependency Break Matrix (`C1`–`C7`)

| ID | Current Edge (`beta.12`) | Package-Split Hazard | Clean Break |
| --- | --- | --- | --- |
| `C1` | `project/check.ts` -> `security/sandbox-verify.ts` -> `project/check.ts` + `recipes/data.ts` | Hard `zealakit` <-> `pack-coding` cycle | Move `sandbox-verify.ts` into `@zealakit/pack-coding`; keep pure scanner/rules in `@zealakit/sdk` |
| `C2` | `security/{workspace-audit,scanner}.ts` -> `scaffold/paths.ts` (`RECIPES_DIR`) + `project-manifest.ts` | Core security reaches into coding assets | Inject `verifiedScriptHashes` and optional `provenanceVerifier` hooks into `@zealakit/sdk` |
| `C3` | `registry/catalog.ts` <-> `scaffold/manifest.ts` <-> `project/check-types.ts` <-> `lighthouse/skills-catalog.ts` | God-Registry bidirectional coupling | Split `CoreRegistry` (Analytic Core) and `CodingRegistry` (`@zealakit/pack-coding`); pure `check-types.ts` in `@zealakit/sdk` |
| `C4` | `lighthouse/skill-ops.ts` -> `scaffold/{agent-docs,paths,staged-files}.ts` AND `deps/engine.ts` -> `lighthouse/preinstall-gate.ts` | Hard `lighthouse` <-> `coding` cycle | Hoist `ensureCursorAgentsSymlink`, `writeStagedFile`, path-safety, `preinstall-gate.ts`, and `resolveUserConfigDir` into `@zealakit/sdk` |
| `C5` | `discipline-product/src/shared/doc-analyzer.ts` -> `getAllCatalogPackages()` (`ecosystem-node`) + `cli-dev.ts` | 3-way loop `core` <-> `pack-uxui` <-> `pack-coding` | Split BA analyzer (Core) & UX/UI analyzer (`pack-uxui`) over `@zealakit/sdk` parser; optional JSON catalog snapshot or `DOC_UX_CATALOG_UNAVAILABLE`; delete `cli-dev.ts` |
| `C6` | `project/source-utils.ts` -> `project/check-types.ts` (pulls `registry`) | Utility drags entire registry into `@zealakit/sdk` | Move `lstatOrUndefined`/`statOrUndefined` and `source-utils.ts` into `@zealakit/sdk` |
| `C7` | `internal/mcp/src/server.ts` -> 4 ecosystems + `@zealakit/core/internal` (`resolveScaffoldTargetDir`) | Monolithic MCP wiring | Core MCP owns JSON-RPC/sandbox/`PlanTokenStore`; lazily proxies satellite MCP calls over subprocess wire boundary |

---

## 4. `bin`, `exports`, `tsup` & Satellite Protocol v1 Rules

- **`bin` ownership:** Only root `zealakit` declares `"bin": { "zealakit": "./dist/index.js" }`. Satellites declare `"zealakitPack": { "protocolVersion": 1, "minCoreVersion": "1.0.0", "id": "<coding|uxui|multimedia|3d>", "entry": "./dist/cli.js" }` (optional strictly prefixed `zealakit-pack-<id>` only if needed).
- **`exports` & `$schema` stability:** Keep `schema/zealakit.schema.json`, `schema/zealakit-stack.schema.json`, `schema/check.schema.json`, `schema/skill-manifest.schema.json`, and `schema/product-doc-frontmatter.schema.json` inside root `zealakit` so `unpkg.com/zealakit@.../schema/...` URLs never 404. Guard `zealakit/api` coding ecosystem exports with a lazy satellite loader (throwing `SatelliteNotInstalledError` when `--omit=optional`); expose canonical coding API at `@zealakit/pack-coding/api`.
- **`tsup.config.ts` `noExternal`:** Never use regex `/^@zealakit\//`. `@zealakit/sdk` MUST stay external across `zealakit` and all satellites so Node loads one shared module instance. Each published package ships its own `tsconfig.build.json` (`rootDir: "src"`, `outDir: "dist"`).
- **Parameterized asset roots:** Delete singleton `PACKAGE_ROOT`/`TEMPLATES_DIR`/`RECIPES_DIR`; every package resolves its own root via `findNamedPackageRoot(pkgName, import.meta.url)` from `@zealakit/sdk`.
- **Observability:** Emit `loadedSatellites` and `SATELLITE_UNAVAILABLE` / `SATELLITE_PROTOCOL_MISMATCH` in `check --json`, `doctor --json`, and `info --json`; trace resolution roots, realpaths, and timings on stderr when `ZEALAKIT_DEBUG=satellites` is set.

---

## 5. Thin Router, `manifest.json` & Token Budget

### Upfront Token Budget (CI-Enforced)

| Component | Baseline (`beta.12`) | `v1.0.0` MVP Budget | Notes |
| --- | --- | --- | --- |
| `skills/manifest.json` | N/A | `200–300` tokens | Compact satellite-binding index |
| `skills/zealakit/SKILL.md` (Thin Router + Safety Kernel) | ~6,500 tokens (26.6 KB) | `250–350` tokens | Routing, Host-First Yielding, grilling rule, untrusted-data fence, approval gate, no silent installs |
| Host `/zlk-*` slash frontmatter | N/A | `150–250` tokens | Minimal metadata only; `<= 20` lines per shim |
| **Total combined upfront** | **~6,500 tokens** | **`<= 1,000` tokens** | ~85% reduction |
| Artifact Executive Contract header | Unbounded | `<= 30` lines | Read before loading body (`400` soft / `800` hard lines) |

### Example C: `manifest.json` Satellite Binding

Validated by `schema/skill-manifest.schema.json` (`additionalProperties: false`, `manifestVersion: 1`):

```json
{
  "skills": [
    {
      "id": "analytic-plan",
      "command": "/zlk-plan",
      "owner": "zealakit-core",
      "artifacts_in": ["brd.md", "spec.md"],
      "artifacts_out": ["plan.md"]
    },
    {
      "id": "uxui",
      "command": "/zlk-uxui",
      "satellite_package": "@zealakit/pack-uxui",
      "yields_to": ["design", "figma"],
      "artifacts_in": ["brd.md", "spec.md"],
      "artifacts_out": ["uxui-spec.md"]
    },
    {
      "id": "code-scaffold",
      "command": "/zlk-code",
      "satellite_package": "@zealakit/pack-coding",
      "artifacts_in": ["plan.md", "uxui-spec.md"],
      "artifacts_out": ["src/"]
    }
  ]
}
```

---

## 6. Host-First Yielding Specification

```text
Decision Priority:
1. Explicit `/zlk-<cmd>` invocation -> FORCE Zealakit core or satellite skill.
2. User config override (`yield` in `~/.config/zealakit/config.json` or `--config`: `{ "uxui": "zealakit" | "host" | "auto" }`) -> FOLLOW config.
3. Natural prompt + `"auto"` (default):
   - Check if host harness exposes an equivalent plugin/tool.
   - YES -> Yield to host tool. Output 1 line: "[Zealakit] Yielded 'uxui' to host design plugin. Use /zlk-uxui to force."
   - NO  -> Check target `@zealakit/pack-*` satellite; grill if missing, otherwise lazy-load.
```

- **Config path:** Reuse `packages/cli/src/config.ts` (`$XDG_CONFIG_HOME/zealakit/config.json`, `./zealakit.config.json`, `--config`) via `loadYieldPolicy()` — no `.zealakit/config.json`.
- **Non-escalation:** Project-local `./zealakit.config.json` cannot force auto-yield to unaudited workspace-local skills or override user `"zealakit"` settings. Core `check`, `skill-audit`, and `preinstall-gate` are **non-yieldable**.
- **Observability:** Affected `--json` and MCP responses emit `yieldDecision` (`active`, `stage`, `action`, `yieldedTo`, `source`, `notice`, `ignoredProjectEscalation`).

---

## 7. Single-Entry "Lighthouse" CLI & Satellite Grilling Fallback

### Lighthouse `--help` Output

```text
Usage: zealakit <command> [options]

Analytic core commands:
  analyze, plan, review, workflow Unified discovery/BA (--focus brd|prd|gdd|all), planning, audit, gated flow
  check, doctor, info            Core audit, diagnostics, catalog
  skill, tools, mcp, setup       Skills, Lighthouse catalog, MCP server, setup

Core CLI commands (`beta.13` current; coding commands move to `@zealakit/pack-coding` at `rc.1`):
  create, add, deps, outdated    Coding engine (core now; target `@zealakit/pack-coding`)
  recipe                         Recipe tools  (core now; target `@zealakit/pack-coding`)

Satellite tools (forwarded on-demand; grill before install):
  uxui                           Text-only UX/UI    [@zealakit/pack-uxui]
  image, video, audio            Multimedia assets  [@zealakit/pack-multimedia]
  3d                             3D scenes & mesh   [@zealakit/pack-3d]
```

### Example A: Satellite Package Routing & Grilling Prompt

```text
[Zealakit] Missing pack @zealakit/pack-multimedia for multimedia asset pipelines.
Run: npm i -g @zealakit/pack-multimedia
```

Under `--json` / non-TTY (`npx` CI), emit a single JSON envelope: `{ "ok": false, "error": "satellite_missing", "satellite": "@zealakit/pack-coding", "command": "create", "installHint": "npm i -g @zealakit/pack-coding", "npxFallback": "npx -p @zealakit/pack-coding zealakit-pack-coding create" }`.

---

## 8. Decoupled Thin Agent Plugins, Auto-Update & Reload Behavior

| Concern | `zealakit` Analytic Core | Satellite (`@zealakit/pack-*`) | Thin Host Plugin |
| --- | --- | --- | --- |
| `manifest.json`, yielding & grilling rules | `[Planned MVP]` Source of truth | N/A | References core only |
| Analytic stages & artifact contracts | `[Implemented]` `analyze`, `plan`, `review` | Domain extensions (`pack-uxui`) | `<= 20`-line `/zlk-*` shims |
| Templates, recipes, binaries | Never bundled in lean core | `[Implemented]` inside satellite (external binaries never bundled) | Never bundled or copied |
| Core MCP security perimeter | `[Implemented]` `PlanTokenStore`, `resolveInsideRoot`, framing | Proxied lazily over subprocess | Connects `zealakit mcp --root .` |
| Update & reload | `zealakit doctor --check-tools` (Lighthouse external tools, TTL cache) + `loadedSatellites` (local resolution) | Local install status via `loadedSatellites` | Zero-restart mid-session dispatch; Claude Code SemVer bump + `/reload-plugins` |

---

## 9. One-Shot Auditable Installer (`install.sh`) Specification

Published as a release-pinned asset with `SHA256SUMS` (never `curl | sh` inside `SKILL.md` to satisfy `rules.ts` `remote-exec`), wrapped in `main() { ... }; main "$@"`:

```bash
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/install.sh
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
sh install.sh --dry-run
sh install.sh
```

| Flag | Default | Behavior |
| --- | --- | --- |
| `--dry-run` | `false` | Prints detected Node/npm/pnpm, harnesses, planned commands, and paths without mutating |
| `--yes` | `false` | Non-interactive install of core `zealakit` only (never silently installs satellites or plugins unless paired with `--with-*`) |
| `--with-coding` | `false` | Installs `@zealakit/pack-coding` |
| `--with-uxui` | `false` | Installs `@zealakit/pack-uxui` |
| `--with-multimedia` | `false` | Installs `@zealakit/pack-multimedia` (`image`, `video`, `audio`) |
| `--with-3d` | `false` | Installs `@zealakit/pack-3d` (`3d`) |
| `--with-plugin` | `false` | Configures detected host harness thin plugins after confirmation |
| `--help` | `false` | Prints usage and exit codes |

Windows companion: primary cross-platform `npx zealakit@1.0.0 setup [--dry-run] [--yes]` (or `npm i -g zealakit`), plus optional SHA-256-verified `install.ps1` (never `irm | iex`).

---

## 10. File-Based Artifact Contracts & Full Command Catalog

### Example B: End-to-End Handoff Chain

```text
User prompt
  ──▶ zealakit / plugin (analytic core) ──▶ brd.md, spec.md, plan.md
  ──▶ check @zealakit/pack-uxui       ──▶ grill if missing; else uxui-spec.md
  ──▶ check @zealakit/pack-coding     ──▶ grill if missing; else scaffold/code
  ──▶ check @zealakit/pack-multimedia ──▶ grill if missing; else image/video/audio
  ──▶ check @zealakit/pack-3d         ──▶ grill if missing; else 3d assets
  ──▶ zealakit / plugin (analytic core) ──▶ review-report.md
```

### Full Skill & Satellite Command Catalog

| Command | CLI Mapping | Owner / Satellite | Status | `yields_to` | `artifacts_in` | `artifacts_out` |
| --- | --- | --- | --- | --- | --- | --- |
| `/zlk-analyze` | `zealakit analyze --focus brd\|prd\|gdd\|all` | `zealakit` (core) | `[Implemented]` | `brainstorm`, `prd`, `business-analysis` | User idea / repo | `brd.md`, `spec.md`, `prd.md`, `data-events.md`, optional `gdd.md` |
| `/zlk-plan` | `zealakit plan` | `zealakit` (core) | `[Implemented]` | `planning`, `architecture` | `brd.md`, `spec.md` | `plan.md` (+ `plans/<order>-<workstream>.md`) |
| `/zlk-review` | `zealakit review` | `zealakit` (core) | `[Implemented]` | `code-review`, `pr-review`, `bughunter` | `spec.md`, `plan.md`, `git diff` | `review-report.md` |
| `/zlk-uxui` | `zealakit uxui` | `@zealakit/pack-uxui` | `[Implemented]` -> Extract `[Planned MVP]` | `design`, `figma`, `ui-generator` | `brd.md`, `spec.md` | `uxui-spec.md` (+ `design-system.md`, text-only default) |
| `/zlk-code` | `zealakit create\|add\|stack` | `@zealakit/pack-coding` | `[Implemented]` -> Extract `[Planned MVP]` | `coding-agent` | `plan.md`, `uxui-spec.md` | `src/`, tests, `zealakit.json` |
| `/zlk-create-image` | `zealakit image` | `@zealakit/pack-multimedia` | `[Implemented]` | `image-gen`, `design` | `brd.md`, `uxui-spec.md` | `media-output/images/` |
| `/zlk-create-video` | `zealakit video` | `@zealakit/pack-multimedia` | `[Implemented]` | `video-editor`, `video-gen` | `brd.md`, `spec.md`, `uxui-spec.md` | `media-output/` |
| `/zlk-create-audio` | `zealakit audio` | `@zealakit/pack-multimedia` | `[Implemented]` | `audio-gen`, `tts` | `brd.md`, `spec.md`, `gdd.md` | `media-output/audio/` |
| `/zlk-3d` | `zealakit 3d` | `@zealakit/pack-3d` | `[Implemented]` | `3d-gen`, `blender` | `gdd.md`, `spec.md` | `3d-output/` |
| `/zlk-workflow` | `zealakit workflow [spec...]` | `zealakit` (core) | `[Implemented]` | `workflow` | User idea / inline spec / `docs/product/` | Thin `/zlk-*` orchestrator (`gate: off` default, opt-in `per-step`, `none` skipped, `default model`, zero-folder, exit `3` safety gates) |

All consumer artifacts reside under `docs/product/` (exempted by `check-docs.mjs` and scanned by `DEFAULT_PRODUCT_SPEC_DIRS`), keeping `prd`, `data-events`, `ux-system`, and `ux-spec` valid under `schemaVersion: 1` while additively adding `brd`, `spec`, `gdd`, `plan`, and `review-report`.

---

## 11. Security, Supply-Chain & Incremental Extraction Plan

| Threat Vector | Control | Enforcement Point |
| --- | --- | --- |
| Silent satellite or plugin install | Always grill/confirm; `install.sh --yes` installs core only | Lighthouse router & `install.sh` |
| `PATH` / CWD `node_modules` hijacking | Reject `PATH` scan & CWD `./node_modules` (opt-in `--allow-local-tools` only); direct `process.execPath` spawn with `shell: false`; verify `realpath` + `pkg.name` | `@zealakit/sdk` satellite resolver |
| HMAC / env / stdout compromise by satellite | Out-of-process subprocess boundary; `buildChildEnv("trusted")`; `PlanTokenStore` stays in Core MCP | Core MCP proxy |
| Malicious repo tampering with `yield` | User-config-only trust; security checks non-yieldable | `packages/cli/src/config.ts` (`loadYieldPolicy`) |
| `curl | sh` remote-exec risk | Release-pinned `install.sh` + `SHA256SUMS`; checksum verify first | `rules.ts` + release docs |
| Protocol/version skew | Pre-spawn `protocolVersion === 1` handshake + split `coreVersion`/`tools.*` tracking | `@zealakit/sdk` + `zealakit doctor --check-tools` |
| Paid media/3D API spend & secret leaks | Explicit cost + egress + output-path gate; user-scoped env credentials only | `[Implemented]` `pack-multimedia` / `pack-3d` |

See [plan-v1-satellites.md](./plan-v1-satellites.md) for the exact Phase 0–4 migration sequence, dual-mode `optionalDependencies` / `--omit=optional` compatibility matrix, `beta` -> `rc` -> `v1.0.0` npm `dist-tag` cutover, and rollback plan.
