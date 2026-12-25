# Technical Architecture & Specification: Zealakit Product Factory (`v1.0.0` MVP)

- **Target Release:** `v1.0.0` (MVP — first official release)
- **Current Baseline:** `zealakit@1.0.0-beta.13`
- **Author:** Huy NQ
- **Date:** 2026-12-24
- **Status:** In Progress (ready for `1.0.0-rc.1`)
- **Companion Docs:** [brd.md](./brd.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Language:** English (`en-us`) · [Tiếng Việt](../vi-vn/spec.md)

---

## Current Codebase Snapshot (`v1.0.0-beta.13`)

- **Workspaces & bundling:** `pnpm-workspace.yaml` manages `.`, `packages/*` (`cli`, `sdk`, `pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d`), `packages/pack-coding/ecosystems/*`, `internal/*` (private: `core`, `discipline-product`, `api`, `mcp`), `plugins/*`, and `templates/node/*`. `tsup.config.ts` keeps `@zealakit/sdk` and `@zealakit/zlk-pack-*` external.
- **CLI surface:** Core commands (`create`, `add`, `check`, `deps`, `outdated`, `doctor`, `info`, `skill`, `tools`, `recipe`, `mcp`), analytic/workflow commands (`analyze`, `plan`, `review`, `workflow`), setup (`setup`), and satellite commands (`uxui`, `image`, `video`, `audio`, `3d`).
- **Config & schemas:** `packages/cli/src/config.ts` loads `$ZEALAKIT_CONFIG_DIR/config.json` → `$XDG_CONFIG_HOME/zealakit/config.json` → `~/.config/zealakit/config.json` → `./zealakit.config.json` → `--config` (non-escalating). `internal/core/src/project-manifest.ts` writes `kitVersion`-pinned schema URLs (`https://unpkg.com/zealakit@${kitVersion}/schema/zealakit.schema.json`).
- **Publish pipeline:** `scripts/npm-publish.ts` configures all 6 publish targets (`sdk` → `pack-uxui` → `pack-coding` → `pack-multimedia` → `pack-3d` → `cli`). Root `zealakit` stays `"Apache-2.0 AND MIT"` while bundling `templates/`/`recipes/`.
- **Product discipline & security:** `internal/discipline-product` provides `ba`, `uxui`, and `DOC_*` analyzers; `packages/sdk/src/security/` owns unified scanner/rules/preinstall-gate; `internal/mcp/src/server.ts` serves 17 root-confined tools with HMAC `PlanTokenStore` and top-level `untrustedDataNotice` framing.

---

## 1. Architecture Decision Records (ADRs)

| ADR | Decision | Key Trade-off |
| --- | --- | --- |
| **ADR-1: Acyclic Graph** | Extract zero-domain Apache-2.0 `@zealakit/sdk` (always external, never matched by `tsup` `noExternal`). Root `zealakit` stays Analytic Core + MCP; 4 satellites (`pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d`) depend only on `@zealakit/sdk`. Keep TypeScript/Node `>=22.12.0`. | Topological publishing across 6 targets + Satellite Protocol v1. |
| **ADR-2: Subprocess Boundary** | Invoke satellites out-of-process (`process.execPath`, `shell: false`, `buildChildEnv("trusted")`). Resolve only adjacent co-installed store or non-world-writable `$XDG_DATA_HOME/zealakit/tools/` (no `PATH` scan; CWD `./node_modules` requires `--allow-local-tools`). Verify `realpath`, exact `pkg.name`, and `protocolVersion: 1`. | Small per-call spawn cost (zero background daemons). |
| **ADR-3: Thin Router & Token Budget** | Split upfront context into `skills/manifest.json` (`200–300` tokens), `skills/zealakit/SKILL.md` (`250–350` tokens), and `<= 20`-line `/zlk-*` shims (`150–250` tokens). Total combined upfront **`<= 1,000 tokens`** (~85% cut vs. 26.6 KB `SKILL.md`). | One lazy-load read per active stage. |
| **ADR-4: Two-Tier `check`** | Core tier always runs (`manifest.json`, generic frontmatter/ID/line-cap checks for `docs/product/`, `auditWorkspaceSkills()`). Domain tiers (`pack-uxui`, `pack-coding`) run when installed; missing satellites emit non-fatal `SATELLITE_UNAVAILABLE`. Keep `zealakit*.schema.json` in root `zealakit`. | Two-tier diagnostic merge + split version reporting. |
| **ADR-5: Host-First Yielding** | Reuse layered config via `loadYieldPolicy()`. Project-local config cannot force auto-yield to unaudited skills or override user `"zealakit"` settings. Core security gates (`check`, `skill-audit`, `preinstall-gate`) are non-yieldable. Emit `yieldDecision` in JSON/MCP responses. | Bare CLI relies on user config or flags (cannot see live IDE MCP tools). |
| **ADR-6: Thin Agent Plugins** | Ship 4 zero-catalog harness adapters (`plugins/{claude-code,gemini,grok,deepseek}/`). Editors (Cursor, Zed) use `zealakit mcp --root .` + repo rules. Core MCP advertises `tools.listChanged: true` and never negatively caches missing packs (zero-restart activation). | Maintain 4 small host manifest wrappers. |
| **ADR-7: Auditable Installer & Cutover** | Ship release-pinned `install.sh` + `SHA256SUMS` (never `curl | sh`). Freeze `beta.12`on`@beta`, cut `1.0.0-rc.1` (`@rc`) with `optionalDependencies` (`pack-coding`, `pack-uxui`), soak both default and `--omit=optional`, then promote `v1.0.0` (`@latest`). | Extra `rc` soak step before `@latest`. |

---

## 2. Package & Satellite Boundaries

| Package | Path | License | Status | Responsibility |
| --- | --- | --- | --- | --- |
| `@zealakit/sdk` | `packages/sdk/` | `Apache-2.0` | `[Implemented]` | Path/symlink containment, `findNamedPackageRoot`, security scanner/rules, `preinstall-gate`, `run-process`/`git-safe`, `diagnostics`, generic frontmatter parser, Satellite Protocol v1 |
| `zealakit` | `.` (root) | `Apache-2.0 AND MIT` (target `Apache-2.0`) | `[Implemented]` | `bin.zealakit`, Lighthouse router, `manifest.json`, Thin Router, 5-pillar `analyze`, security-first `review`, `plan`, `workflow`, `grill-me`, `system-design`, Host-First Yielding, Core `check`/MCP, `schema/zealakit*.schema.json` |
| `@zealakit/zlk-pack-coding` | `packages/pack-coding/` | `Apache-2.0 AND MIT` | `[Implemented]` | 5 ecosystems (`node`, `go`, `python`, `rust`, `godot`), 31 `templates/` + 96 `recipes/` (staged via `prepack`/`postpack`), `scaffold/`, `project/*`, `deps/`, `outdated`, coding CLI/API |
| `@zealakit/zlk-pack-uxui` | `packages/pack-uxui/` | `Apache-2.0` | `[Implemented]` | Text-only `uxui` skill, `--target web\|app\|game`, WCAG contrast, `P0`–`P2` anti-slop linter (`--audit --strict`) |
| `@zealakit/zlk-pack-multimedia` | `packages/pack-multimedia/` | `Apache-2.0` | `[Implemented]` | `image`, `video`, `audio`, `--game-asset`, `host`/`local`/`api` providers, `--execute --yes`, `evaluateMediaQa()`, `doctor` |
| `@zealakit/zlk-pack-3d` | `packages/pack-3d/` | `Apache-2.0` | `[Implemented]` | `3d plan\|audit\|validate\|doctor`, `--game-asset`, procedural `bpy`, Godot 4/Three.js scaffolds, `handoff.json` |
| Thin harness plugins | `plugins/{claude-code,gemini,grok,deepseek}/` | `Apache-2.0` | `[Implemented]` | `<= 20`-line `/zlk-*` shims (10 commands), Host-First Yielding, `zealakit info --protocol --json`, MCP wiring |

---

## 3. Circular-Dependency Break Matrix (`C1`–`C7`)

| ID | Prior Edge (`beta.12`) | Hazard | Resolution |
| --- | --- | --- | --- |
| `C1` | `project/check.ts` ↔ `security/sandbox-verify.ts` | `zealakit` ↔ `pack-coding` cycle | Move `sandbox-verify.ts` into `@zealakit/zlk-pack-coding`; keep pure scanner/rules in `@zealakit/sdk` |
| `C2` | `security/*` → `scaffold/paths.ts` (`RECIPES_DIR`) | Core security imports coding assets | Inject `verifiedScriptHashes` and optional `provenanceVerifier` into `@zealakit/sdk` |
| `C3` | `registry/catalog.ts` ↔ `manifest.ts` ↔ `check-types.ts` | Bidirectional God-Registry | Split `CoreRegistry` and `CodingRegistry`; pure `check-types.ts` in `@zealakit/sdk` |
| `C4` | `lighthouse/skill-ops.ts` ↔ `scaffold/*` & `deps/engine.ts` → `preinstall-gate.ts` | `lighthouse` ↔ `coding` cycle | Hoist `ensureCursorAgentsSymlink`, `writeStagedFile`, `preinstall-gate.ts`, `resolveUserConfigDir` to `@zealakit/sdk` |
| `C5` | `doc-analyzer.ts` → `getAllCatalogPackages()` | 3-way `core` ↔ `pack-uxui` ↔ `pack-coding` | Split BA (Core) & UX/UI (`pack-uxui`) over `@zealakit/sdk` parser + optional JSON catalog snapshot |
| `C6` | `project/source-utils.ts` → `check-types.ts` | Utility pulls registry | Move `source-utils.ts` and `lstatOrUndefined`/`statOrUndefined` to `@zealakit/sdk` |
| `C7` | `internal/mcp/src/server.ts` → 4 ecosystems | Monolithic MCP wiring | Core MCP owns JSON-RPC/sandbox/`PlanTokenStore`; proxies satellites lazily |

---

## 4. Protocol, `bin` Ownership & `tsup` Rules

- **Single `bin`:** Only root `zealakit` declares `"bin": { "zealakit": "./dist/index.js" }`. Satellites declare `"zealakitPack": { "protocolVersion": 1, "minCoreVersion": "...", "id": "<coding|uxui|multimedia|3d>", "entry": "./dist/cli.js" }`.
- **External `@zealakit/sdk`:** Never use `noExternal: [/^@zealakit\//]`. Keep `@zealakit/sdk` external across all packages so Node loads one shared instance.
- **Asset roots:** Resolve package roots via `findNamedPackageRoot(pkgName, import.meta.url)` from `@zealakit/sdk`.
- **Observability:** Emit `loadedSatellites` and `SATELLITE_UNAVAILABLE` / `SATELLITE_PROTOCOL_MISMATCH` in JSON outputs; set `ZEALAKIT_DEBUG=satellites` for stderr traces.

### Handshake Example (`zealakit info --protocol --json`)

```json
{
  "protocolVersion": 1,
  "capabilities": ["analytic", "stage-packet", "host-yield", "satellite-router", "workflow"],
  "packs": {
    "@zealakit/zlk-pack-coding": "1.0.0-beta.13",
    "@zealakit/zlk-pack-uxui": "1.0.0-beta.13",
    "@zealakit/zlk-pack-multimedia": "not-installed",
    "@zealakit/zlk-pack-3d": "not-installed"
  }
}
```

### Missing-Satellite Prompt (TTY & `--json`)

```text
[Zealakit] Missing pack @zealakit/zlk-pack-multimedia for multimedia asset pipelines.
Confirm next step:
  1. Run: npm i -g @zealakit/zlk-pack-multimedia
  2. Yield / use host harness multimedia tools if available
  3. Skip the media step and keep text/spec artifacts only
```

Non-TTY / `--json` returns exit `3` with `{ "ok": false, "error": "satellite_missing", "satellite": "...", "installHint": "...", "npxFallback": "..." }`.

---

## 5. Host-First Yielding Priority

1. Explicit `/zlk-<cmd>` → force Zealakit core or satellite skill.
2. User config (`yield` in `~/.config/zealakit/config.json` or `--config`) → follow config (`zealakit` | `host` | `auto`).
3. Natural prompt + `"auto"` (default) → yield to matching host plugin/tool if present (emitting one-line notice); otherwise check satellite (prompt if missing) and lazy-load.

---

## 6. End-to-End Handoff & Command Catalog

```text
User prompt
  ──▶ zealakit / plugin (analytic core) ──▶ brd.md, spec.md, plan.md
  ──▶ check @zealakit/zlk-pack-uxui       ──▶ grill if missing; else uxui-spec.md
  ──▶ check @zealakit/zlk-pack-coding     ──▶ grill if missing; else scaffold/code
  ──▶ check @zealakit/zlk-pack-multimedia ──▶ grill if missing; else image/video/audio
  ──▶ check @zealakit/zlk-pack-3d         ──▶ grill if missing; else 3d assets
  ──▶ zealakit / plugin (analytic core) ──▶ review-report.md
```

| Command | CLI Mapping | Owner | `yields_to` | `artifacts_in` | `artifacts_out` |
| --- | --- | --- | --- | --- | --- |
| `/zlk-analyze` | `zealakit analyze --focus brd\|prd\|gdd\|all` | `zealakit` | `brainstorm`, `prd`, `business-analysis` | User idea / repo | `brd.md`, `spec.md`, `prd.md`, `data-events.md`, optional `gdd.md` |
| `/zlk-plan` | `zealakit plan [--split]` | `zealakit` | `planning`, `architecture` | `brd.md`, `spec.md` | `plan.md` (+ `plans/<order>-<workstream>.md`) |
| `/zlk-review` | `zealakit review` | `zealakit` | `code-review`, `pr-review`, `bughunter` | `spec.md`, `plan.md`, `git diff` | `review-report.md` |
| `/zlk-workflow` | `zealakit workflow [spec...]` | `zealakit` | `workflow` | Idea / inline spec / `docs/product/` | Orchestrates `/zlk-*` (`gate: off` default, zero-folder, exit `3` gates) |
| `/zlk-uxui` | `zealakit uxui` | `@zealakit/zlk-pack-uxui` | `design`, `figma`, `ui-generator` | `brd.md`, `spec.md` | `uxui-spec.md` (text-only default) |
| `/zlk-code` | `zealakit create\|add\|stack` | `@zealakit/zlk-pack-coding` | `coding-agent` | `plan.md`, `uxui-spec.md` | `src/`, tests, `zealakit.json` |
| `/zlk-create-image` | `zealakit image` | `@zealakit/zlk-pack-multimedia` | `image-gen`, `design` | `brd.md`, `uxui-spec.md` | `media-output/images/` |
| `/zlk-create-video` | `zealakit video` | `@zealakit/zlk-pack-multimedia` | `video-editor`, `video-gen` | `brd.md`, `spec.md`, `uxui-spec.md` | `media-output/` |
| `/zlk-create-audio` | `zealakit audio` | `@zealakit/zlk-pack-multimedia` | `audio-gen`, `tts` | `brd.md`, `spec.md`, `gdd.md` | `media-output/audio/` |
| `/zlk-3d` | `zealakit 3d` | `@zealakit/zlk-pack-3d` | `3d-gen`, `blender` | `gdd.md`, `spec.md` | `3d-output/` |

---

## 7. Auditable Installer (`scripts/install.sh`)

Published as a release-pinned asset with `SHA256SUMS` (never `curl | sh`):

```bash
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/install.sh
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
sh install.sh --dry-run
sh install.sh
```

Flags: `--dry-run`, `--yes` (core only), `--with-coding`, `--with-uxui`, `--with-multimedia`, `--with-3d`, `--with-plugin`, `--help`. Windows cross-platform alternative: `npx zealakit@1.0.0 setup [--dry-run] [--yes]`.

---

## 8. Security & Supply-Chain Controls

| Threat | Control | Enforcement |
| --- | --- | --- |
| Silent satellite/plugin install | Always prompt; `install.sh --yes` installs core only | Router & `install.sh` |
| `PATH` / CWD hijacking | Reject `PATH` scan & CWD `./node_modules` (opt-in `--allow-local-tools`); `shell: false`, verify `realpath` + `pkg.name` | `@zealakit/sdk` resolver |
| HMAC / env / stdout compromise | Out-of-process subprocess + `buildChildEnv("trusted")`; `PlanTokenStore` stays in Core MCP | Core MCP proxy |
| Repo tampering with `yield` | User-config trust only; security checks non-yieldable | `packages/cli/src/config.ts` |
| `curl | sh` remote-exec risk | Release-pinned `install.sh` + `SHA256SUMS` | `rules.ts` & release docs |
| Protocol skew | `protocolVersion === 1` check before spawn | `@zealakit/sdk` & `doctor` |
| Paid media/3D spend & secret leaks | Explicit cost/egress/path gate; user env vars only | `pack-multimedia` / `pack-3d` |
