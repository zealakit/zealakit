# Business Requirements Document (BRD): Zealakit Product Factory (`v1.0.0` MVP)

- **Target Release:** `v1.0.0` (MVP — first official release)
- **Current Baseline:** `zealakit@1.0.0-beta.13`
- **Author:** Huy NQ
- **Date:** 2026-12-24
- **Status:** In Progress (ready for `1.0.0-rc.1`)
- **Companion Docs:** [spec.md](./spec.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Language:** English (`en-us`) · [Tiếng Việt](../vi-vn/brd.md)

---

## 1. Product Positioning

Zealakit is an **Analytic-First Product Factory** built on a lean **Analytic Core (`zealakit`)**, a shared contract kernel (`@zealakit/sdk`), and **4 on-demand Satellite Tool Packages** (`@zealakit/pack-coding`, `@zealakit/pack-uxui`, `@zealakit/pack-multimedia`, `@zealakit/pack-3d`).

It works **alongside** host coding harnesses (Claude Code, Gemini / Antigravity, Grok, DeepSeek Harness `dsh`) rather than replacing them. Editors (Cursor, Zed) connect directly via `zealakit mcp --root .` and repo rules (`AGENTS.md`, `CLAUDE.md`, `.agents/rules/zealakit.mdc`).

Technical architecture, CLI protocol examples, and command catalogs live in [spec.md](./spec.md); release cutover details live in [plan-v1-satellites.md](./plan-v1-satellites.md).

---

## 2. Problem Statement & Business Goals

### Pain Points Solved from `beta.12`

1. **Coupled concerns:** Coding templates/recipes, BA analysis, UX/UI specs, and Lighthouse routing previously shipped inside one monolithic bundle, forcing analytic-only sessions to install coding assets.
2. **Upfront context bloat:** Monolithic `skills/zealakit/SKILL.md` cost **~6,500+ tokens (26.6 KB)** eagerly at session start.
3. **Unwired product discipline:** `internal/discipline-product` (`ba`, `uxui`, 12 `DOC_*` rules) was excluded from the published CLI (`cli-dev.ts` only).
4. **Missing install-confirmation contract:** Adding media and 3D packs without explicit missing-pack prompting risked silent installs and host-tool collisions.

### Goals for `v1.0.0` (MVP)

1. Ship `zealakit` as a lean **Analytic Core** owning `analyze`, `plan`, `review`, `workflow`, `manifest.json`, Host-First Yielding, and `docs/product/` artifact contracts.
2. Eliminate all 7 internal dependency cycles (`C1`–`C7`) via `@zealakit/sdk` and publish `@zealakit/pack-uxui` and `@zealakit/pack-coding` with zero-breakage `beta.12` parity (`optionalDependencies` default; `--omit=optional` lean core).
3. Offer `@zealakit/pack-multimedia` and `@zealakit/pack-3d` as opt-in, offline-first spec/planning/QA packs (never bundling FFmpeg, Blender, or ML runtimes).
4. Keep combined upfront agent context **`<= 1,000 tokens`** (~85% reduction).
5. Enforce **zero silent installs**: missing satellites trigger an explicit 3-option confirmation prompt.

---

## 3. Target Personas

| Persona | Environment | Core Need | Mode |
| --- | --- | --- | --- |
| Solo Builder / Product Creator | Terminal + Claude Code / Gemini / Grok / DeepSeek | Idea → `brd.md`/`spec.md`/`plan.md`, pull coding/UX/media/3D packs only when needed | Natural routing & `/zlk-*` |
| Software Engineer / Tech Lead | Multi-repo / team workspace | Deterministic scaffolding, spec-grounded `review-report.md`, zero hidden installs | `/zlk-*` + `zealakit check --strict` |
| Terminal / CI User | Shell / CI (no IDE plugin) | Offline deterministic `--json` / `--prompt` packets and predictable exit codes | Manual CLI |
| AI Coding Agent | MCP stdio / CLI | Compact `manifest.json`, clear routing, structured missing-tool prompts | `manifest.json` + lazy skills |

---

## 4. Usage Modes

1. **Manual CLI (`zealakit <command>`):** Single entrypoint forwarding to installed `@zealakit/pack-*` satellites (no `PATH` scan). Analytic commands (`analyze`, `plan`, `review`, `workflow`) run offline with zero LLM keys.
2. **Agent Plugin Commands (`/zlk-*`):** Thin wrappers (`/zlk-analyze`, `/zlk-plan`, `/zlk-review`, `/zlk-workflow`, `/zlk-uxui`, `/zlk-code`, `/zlk-create-image`, `/zlk-create-video`, `/zlk-create-audio`, `/zlk-3d`). Explicit `/zlk-*` forces Zealakit.
3. **Natural Prompt Routing:** Reads `manifest.json`, applies Host-First Yielding, checks satellite availability, and prompts before installing missing packs.

---

## 5. Release Scope Matrix

| Capability | Owner | Status | Target |
| --- | --- | --- | --- |
| Shared path safety, security scanner, process runner, frontmatter parser & Satellite Protocol v1 | `@zealakit/sdk` | `[Implemented]` | `v1.0.0` |
| Analytic Core workflows (`analyze --focus brd\|prd\|gdd\|all`, `plan`, `review`, `workflow`, `ba`, `grill-me`, `system-design`) | `zealakit` | `[Implemented]` | `v1.0.0` |
| Compact `skills/manifest.json` + Thin Router + `<= 20`-line `/zlk-*` shims | `zealakit` | `[Implemented]` | `v1.0.0` |
| Host-First Yielding + non-escalating `loadYieldPolicy` | `zealakit` | `[Implemented]` | `v1.0.0` |
| Lighthouse router, grilling fallback & Core-tier `check`/MCP (`PlanTokenStore`) | `zealakit` | `[Implemented]` | `v1.0.0` |
| Coding scaffolding (31 templates, 96 recipes, `create --stack`, `add`, `check`, `deps`, `outdated`, 5 ecosystems incl. `godot`/`bloom`) | `@zealakit/pack-coding` | `[Implemented]` (cutover pending) | `v1.0.0` |
| Text-only UX/UI specs, tokens, `web\|app\|game` targets, WCAG & anti-slop linter | `@zealakit/pack-uxui` | `[Implemented]` (cutover pending) | `v1.0.0` |
| Thin harness plugins (`claude-code`, `gemini`, `grok`, `deepseek`) | `plugins/` | `[Implemented]` | `v1.0.0` |
| Release-pinned `scripts/install.sh` (`--dry-run`, `--yes`, `SHA256SUMS`) + `zealakit setup` | `scripts/` + `zealakit` | `[Implemented]` | `v1.0.0` |
| Offline multimedia (`image`, `video`, `audio`) & 3D (`3d`) spec/QA packs | `@zealakit/pack-multimedia`, `@zealakit/pack-3d` | `[Implemented]` | `v1.0.0` |
| Visual HTML/image mockup generation inside `@zealakit/pack-uxui` | `@zealakit/pack-uxui` | `[Deferred Post-MVP]` | Post-MVP |
| Heavy local compute / Wasm cores in Rust | Future extension | `[Deferred Post-MVP]` | Post-MVP |

---

## 6. Key Performance Indicators (KPIs)

| KPI | `beta.12` Baseline | `v1.0.0` Target | Measurement |
| --- | --- | --- | --- |
| `manifest.json` size | N/A | `200–300` tokens | Unit test budget check |
| Combined upfront context (router + manifest + slash frontmatter) | ~6,500 tokens (26.6 KB) | `<= 1,000` tokens (~85% cut) | CI budget check |
| Lean Core tarball (`--omit=optional`) | Includes templates/recipes | Zero templates/recipes/media/3D | Dual-mode `pnpm test:pack` |
| Internal circular edges | 7 (`C1`–`C7`) | `0` (DAG over `@zealakit/sdk`) | Boundary & export checks |
| Silent satellite/plugin installs | `0` | `0` | Security tests & `--dry-run` |
| Mid-session satellite activation | N/A | Next call, zero restart | Core MCP dispatch test |
| `beta.12` default-install parity | 100% | 100% via `optionalDependencies` | `test:pack` + compat tests |
| Pre-flight `skill audit` findings (`external`) | `0` | `0` block / `0` warn | `auditSkillDirectory` |

---

## 7. Constraints & Non-Goals

### Hard Constraints

- **Offline-first & zero daemons:** Core analytic commands require zero LLM API keys and exit deterministically (`0`/`1`/`2`/`3`).
- **No silent installs or privilege escalation:** Missing packs prompt first; project-local config never overrides user security or auto-yield policy.
- **Single `bin` owner:** Only root `zealakit` owns `bin.zealakit`.
- **Zero vendor lock-in:** Generated repos stay standalone standard projects (`pnpm`, `go`, `uv`, `cargo`, `godot`).
- **License split:** Core/SDK/satellites/plugins are `Apache-2.0`; `templates/` & `recipes/` carry MIT (`Apache-2.0 AND MIT` on root while bundled and on `@zealakit/pack-coding`).
- **Security parity:** Comply with `rules.ts` (including no `curl | sh` `remote-exec` chains in skills or docs).

### Non-Goals

- Replacing host harnesses, editors, or multi-agent orchestrators.
- Rewriting the CLI router, SDK, or Analytic Core in Rust.
- Moving `templates/` or `recipes/` out of repo root in git.
- Bundling FFmpeg, Blender, or ML runtimes inside core or thin plugins.
- Sprint ceremonies, story points, ticket tracking, or Jira/Linear write sync.
- Generating visual HTML/image mockups by default from `/zlk-uxui`.
