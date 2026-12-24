# Business Requirements Document (BRD): Zealakit Product Factory (`v1.0.0` MVP)

- **Target Release:** `v1.0.0` (MVP — first official release)
- **Baseline:** `zealakit@1.0.0-beta.12` (`feat/discipline-product-and-security-plans-34-35`)
- **Author:** Huy NQ
- **Date:** 2026-12-24
- **Status:** Draft for Implementation
- **Companion Docs:** [spec.md](./spec.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Language:** English (`en-us`) · [Tiếng Việt](../vi-vn/brd.md)

---

## 1. Product Positioning & Architecture Shift

Zealakit is an **Analytic-First Product Factory** built on a lean **Analytic Core (`zealakit`)**, a tiny shared contract kernel (`@zealakit/sdk`), and **4 Satellite Tool Packages** dispatched on demand (`@zealakit/pack-coding`, `@zealakit/pack-uxui`, `@zealakit/pack-multimedia`, `@zealakit/pack-3d`). Zealakit is **not** a replacement orchestrator for host coding harnesses (Claude Code, Gemini / Antigravity, Grok, DeepSeek Harness `dsh`); it operates alongside them to handle discovery, analysis, planning, review, and domain dispatch while keeping prompt token cost low. Editors (Cursor, Zed) connect directly via `zealakit mcp --root .` and repo rules (`AGENTS.md` / `CLAUDE.md` / `.agents/rules/zealakit.mdc`).

### Preservation Principle

Existing `zealakit@1.0.0-beta.12` code is working and is preserved rather than rewritten from scratch:

| Layer | Current Path (`beta.12`) | Status | Target Home (`v1.0.0` MVP) |
| --- | --- | --- | --- |
| Shared safety & contract primitives | `internal/core/src/{security,process,scaffold/paths.ts}` | `[Implemented]` | Extract into `@zealakit/sdk` (`packages/sdk/`) |
| Analytic engine, Lighthouse & BA | `internal/core/src/lighthouse/`, `internal/discipline-product/src/ba/`, `skills/progressive/{grill-me,system-design}` | `[Implemented]` | Stay in `zealakit` Analytic Core |
| Coding scaffolding & 5 ecosystems | `packages/pack-coding/ecosystems/{node,go,python,rust,godot}/`, `templates/`, `recipes/`, `scaffold/`, `project/{add,diff,stack,layout,boundaries,modularity,dependencies}` | `[Implemented]` | Extract into `@zealakit/pack-coding` (root `templates/`/`recipes/` staged via `prepack`) |
| UX/UI discipline & text-only specs | `internal/discipline-product/src/uxui/` | `[Implemented]` | Extract into `@zealakit/pack-uxui` (canary satellite) |
| Multimedia & 3D spec/audit packs | Implemented (offline spec/QA/dry-run) | `[Implemented]` | `@zealakit/pack-multimedia`, `@zealakit/pack-3d` |
| Runtime choice | TypeScript / Node.js `>=22.12.0` | `[Implemented]` | Keep TS/Node for router, manifest, and I/O; no Rust rewrite |

---

## 2. Problem Statement & Business Goals

### Current Pain Points (`v1.0.0-beta.12`)

1. **Analytic and execution concerns are fused:** Core scaffolding (`templates/`, `recipes/`, 4 language ecosystems), BA analysis, UX/UI specs, and Lighthouse routing ship inside one monolithic bundle (`zealakit`), forcing non-coding or analytic-only sessions to install coding assets they do not need.
2. **Upfront context bloat:** `skills/zealakit/SKILL.md` is **26.6 KB (~6,500+ tokens)** loaded eagerly at session start.
3. **Unwired product discipline:** `internal/discipline-product` (`ba`, `uxui`, 12 `DOC_*` rules) is implemented but excluded from the published CLI (`cli-dev.ts` only; `!skills/disciplines/**`).
4. **No explicit missing-tool grilling contract:** Adding future media and 3D pipelines without an on-demand satellite dispatch + grilling protocol risks silent installs, plugin bloat, and host-tool collisions.

### Goals for `v1.0.0` (MVP)

1. Ship `zealakit` as a lean **Analytic Core** (plus thin Agent Plugin) owning `analyze`, `plan`, `review`, `manifest.json`, Host-First Yielding, and disk-based artifact contracts (`brd.md`, `spec.md`, `prd.md`, `data-events.md`, `uxui-spec.md`, `plan.md`, `review-report.md`).
2. Extract `@zealakit/sdk` to eliminate circular dependencies (`C1`–`C7`), then extract `@zealakit/pack-uxui` and `@zealakit/pack-coding` as on-demand satellites with zero-breakage `beta.12` migration (`optionalDependencies` transition bridge or lean `--omit=optional`).
3. Keep `@zealakit/pack-multimedia` and `@zealakit/pack-3d` wired in `manifest.json`, `--help`, and grilling fallbacks as on-demand `[Implemented]` offline spec/planning/QA packs (never bundling FFmpeg, Blender, or ML binaries).
4. Keep combined upfront agent context **`<= 1,000 tokens`** (`skills/manifest.json` ~200–300 tokens + Thin Router Safety Kernel ~250–350 tokens + minimal `/zlk-*` frontmatter).
5. Enforce **never silently install**: missing satellites trigger an explicit 3-option user grilling confirmation.

---

## 3. Target Personas

| Persona | Primary Environment | Core Need | Primary Mode |
| --- | --- | --- | --- |
| Solo Builder / Product Creator | Terminal + Claude Code / Gemini / Grok / DeepSeek | Start from an idea, get `brd.md`/`spec.md`/`plan.md`, pull coding/UX/media/3D satellites only when needed | Natural prompt routing & `/zlk-*` |
| Software Engineer / Tech Lead | Multi-repo / team workspace | Deterministic scaffolding (`@zealakit/pack-coding`), spec-grounded `review-report.md`, zero hidden installs | `/zlk-*` + `zealakit check --strict` |
| Terminal / CI User | Shell / CI pipeline (no IDE plugin) | Offline deterministic `--json` / `--prompt` packets and predictable exit codes | Manual CLI |
| AI Coding Agent | MCP stdio / shell CLI | Compact `manifest.json`, clear satellite routing, structured missing-tool prompts | `manifest.json` + lazy-loaded skills |

---

## 4. Usage Modes, Dispatch & Concrete Flows

Zealakit preserves all 3 usage modes across the single `zealakit` entrypoint:

1. **Manual CLI (`zealakit <command>`):** Single entry point forwarding transparently to installed `@zealakit/pack-*` satellites (never scanning `PATH`). Core analytic commands (`analyze --focus brd|prd|gdd|all`, `plan`, `review`) run deterministically offline with zero LLM keys, emitting `--json` or `--prompt` packets.
2. **Agent Plugin Commands (`/zlk-*`):** Thin host wrappers (`/zlk-analyze`, `/zlk-plan`, `/zlk-review`, `/zlk-workflow`, `/zlk-uxui`, `/zlk-code`, plus on-demand `/zlk-create-image`, `/zlk-create-video`, `/zlk-create-audio`, `/zlk-3d`). Explicit `/zlk-*` always forces Zealakit.
3. **Natural Prompt Routing:** The agent reads `manifest.json`, applies Host-First Yielding, checks whether the required `@zealakit/pack-*` satellite is installed, and grills the user before proceeding if missing.

### Example A: Satellite Package Routing & Grilling Prompt

```text
[Zealakit] Missing pack @zealakit/pack-multimedia for multimedia asset pipelines.
Run: npm i -g @zealakit/pack-multimedia
```

Protocol handshake (`zealakit info --protocol --json`):

```json
{
  "protocolVersion": 1,
  "capabilities": ["analytic", "stage-packet", "host-yield", "satellite-router"],
  "packs": {
    "@zealakit/pack-coding": "1.0.0-rc.1",
    "@zealakit/pack-uxui": "1.0.0-rc.1",
    "@zealakit/pack-multimedia": "not-installed",
    "@zealakit/pack-3d": "not-installed"
  }
}
```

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

---

## 5. Release Scope Matrix (`v1.0.0` MVP vs. Post-MVP)

| Capability | Owner Package | Status | Release Target | Notes |
| --- | --- | --- | --- | --- |
| Shared path safety, security scanner, process isolation, generic frontmatter parser & Satellite Protocol v1 | `@zealakit/sdk` | `[Planned MVP]` | `v1.0.0` MVP | Zero `@zealakit/*` deps; breaks cycles `C1`–`C7` |
| Analytic Core workflows (`analyze --focus brd\|prd\|gdd\|all`, `plan`, `review`, `workflow`, `ba`, `grill-me`, `system-design`) | `zealakit` (core) | `[Implemented]` | `v1.0.0` MVP | Graduates existing `ba` + unifies discovery and BA in `analyze` |
| Compact `skills/manifest.json` + Thin Router Safety Kernel + `<= 20`-line `/zlk-*` shims | `zealakit` (core) | `[Planned MVP]` | `v1.0.0` MVP | Splits 26.6 KB `SKILL.md` to `<= 1,000` tokens combined upfront |
| Host-First Yielding + non-escalating config policy (`loadYieldPolicy`) | `zealakit` (core) | `[Planned MVP]` | `v1.0.0` MVP | Layered in `packages/cli/src/config.ts`; no `.zealakit/config.json` |
| Lighthouse router, grilling fallback & core-tier `check`/MCP (`PlanTokenStore` HMAC) | `zealakit` (core) | `[Planned MVP]` | `v1.0.0` MVP | Subprocess dispatch to satellites; never silent install |
| Coding scaffolding, 31 templates, recipes, `create --stack`/`add --dry-run`/`check`, `deps`, `outdated`, 5 ecosystems (incl. `scope: "game"` — `godot`, `bloom`) | `@zealakit/pack-coding` | `[Implemented]` -> Extract `[Planned MVP]` | `v1.0.0` MVP | `optionalDependencies` bridge preserves `beta.12` default UX |
| Text-only UX/UI specs, tokens, `ux-system`/`ux-spec`, 3 `surfaceMode`s, UX analyzer | `@zealakit/pack-uxui` | `[Implemented]` -> Extract `[Planned MVP]` | `v1.0.0` MVP | Canary satellite extraction; no HTML/image mockups by default |
| Decoupled zero-duplication thin Agent Harness Plugins (`claude-code`, `gemini`, `grok`, `deepseek`) | `plugins/` | `[Planned MVP]` | `v1.0.0` MVP | Zero-restart mid-session pack discovery + SemVer `/reload-plugins`; editors use MCP + repo rules |
| Auditable release-pinned `install.sh` (`--dry-run`, `--yes`, `SHA256SUMS`) + `zealakit setup` | `scripts/` + `zealakit` | `[Planned MVP]` | `v1.0.0` MVP | No `curl | sh`; includes Windows PowerShell note |
| Multimedia pipelines (`image`, `video`, `audio`, `/zlk-create-*`) | `@zealakit/pack-multimedia` | `[Implemented]` | `v1.0.0` MVP | Offline specs, storyboard/cue-sheet schemas, dry-run FFmpeg plans, R/Y/G QA gate; approval required before execution |
| 3D scene, PBR/LOD budgets & audit (`/zlk-3d`) | `@zealakit/pack-3d` | `[Implemented]` | `v1.0.0` MVP | WebGL/glTF/Godot 4 profiles, budget audit, read-only Blender/gltfpack/vork probes; approval required before render |
| HTML/image mockup generation inside `@zealakit/pack-uxui` | `@zealakit/pack-uxui` | `[Deferred Post-MVP]` | Post-MVP | Explicit opt-in only; text-only default stays mandatory |
| Heavy local compute / Wasm cores written in Rust | Future extension | `[Deferred Post-MVP]` | Post-MVP | Keep router/CLI in TypeScript/Node |

---

## 6. Key Performance Indicators (KPIs)

| KPI | `v1.0.0-beta.12` Baseline | `v1.0.0` MVP Target | Measurement Method |
| --- | --- | --- | --- |
| `manifest.json` index size | N/A (monolithic `SKILL.md`) | `200–300` tokens | Automated token-estimate unit test |
| Combined upfront agent context (router + manifest + slash frontmatter) | ~6,500 tokens (26.6 KB `SKILL.md`) | `<= 1,000` tokens (~85% reduction) | CI budget check across router & shims |
| Lean Analytic-Core tarball (`--omit=optional`) | Includes all templates/recipes | Zero `templates/`, `recipes/`, media, or 3D assets | `pnpm test:pack` lean-install smoke |
| Circular dependencies across published packages | 7 coupled internal edges (`C1`–`C7`) | `0` cycles (strict DAG over `@zealakit/sdk`) | Package boundary & export checks |
| Silent satellite/plugin installs | `0` | `0` | Security unit tests & installer `--dry-run` |
| Mid-session satellite activation | N/A | Works on next call without IDE restart | Core MCP uncached dispatch test |
| `beta.12` default-install compatibility | 100% | 100% parity with `@zealakit/pack-coding` bridge | Dual-mode `test:pack` + `factory-backward-compat.test.ts` |
| Pre-flight `skill audit` findings (`trustTier: "external"`) | `0` findings | `0` block / `0` warn findings | `auditSkillDirectory` in CI |

---

## 7. Constraints & Non-Goals

### Hard Constraints

- **Zero background daemons & zero LLM API keys in core:** Analytic Core commands run offline and exit deterministically (`ExitCode` `0/1/2/3`).
- **Zero silent installations or privilege escalations:** Missing satellites always grill/confirm with the user; project-local config never overrides user security or auto-yield policy.
- **Zero unprefixed `bin` collisions:** Only root `zealakit` owns `bin.zealakit`.
- **Zero vendor lock-in:** Generated repos stay standalone standard projects (`pnpm`, `go`, `uv`, `cargo`).
- **License split preserved:** Current `zealakit` root ships `"Apache-2.0 AND MIT"` while bundling `templates/`/`recipes/`; post-extraction target is `Apache-2.0` on `@zealakit/sdk`, `zealakit`, `@zealakit/pack-uxui`, `@zealakit/pack-multimedia`, and `@zealakit/pack-3d`, and `Apache-2.0 AND MIT` on `@zealakit/pack-coding` (preserving `templates/LICENSE` and `recipes/LICENSE` MIT carve-out).
- **Security parity:** Comply with `rules.ts` (including blocking `curl | sh` `remote-exec` chains in skills and docs).

### Non-Goals

- Replacing host harnesses, editors, or multi-agent orchestrators.
- Rewriting the CLI router, `@zealakit/sdk`, or Analytic Core in Rust.
- Moving `templates/` or `recipes/` out of repo root in git.
- Bundling image, video, audio, or 3D generation runtimes into `zealakit` core or thin Agent Plugins.
- Implementing PM/PO sprint ceremonies, story points, ticket tracking, or Jira/Linear write sync.
- Generating visual HTML/image mockups by default from `/zlk-uxui`.
