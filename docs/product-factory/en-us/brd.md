# Business Requirements Document (BRD): Zealakit Product Factory (`v1.0.0` MVP)

- **Target Release:** `v1.0.0` (MVP — first official release)
- **Current Baseline:** `zealakit@1.0.0-beta.13`
- **Author:** Huy NQ
- **Date:** 2026-12-25
- **Status:** In Progress — pending `1.0.0-rc.1` cutover
- **Companion Docs:** [spec.md](./spec.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Language:** English (`en-us`) · [Tiếng Việt](../vi-vn/brd.md)

---

## 1. Product Positioning

Zealakit is an **Analytic-First Product Factory** built on a lean **Analytic Core (`zealakit`)**, a shared contract kernel (`@zealakit/sdk`), and **4 on-demand Satellite Tool Packages** (`@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d`).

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
2. Eliminate all 7 internal dependency cycles (`C1`–`C7`) via `@zealakit/sdk` and publish `@zealakit/zlk-pack-uxui` and `@zealakit/zlk-pack-coding` with zero-breakage `beta.12` parity (`optionalDependencies` default; `--omit=optional` lean core).
3. Offer `@zealakit/zlk-pack-multimedia` and `@zealakit/zlk-pack-3d` as `opt-in`, offline-first spec/planning/QA packs (never bundling FFmpeg, Blender, or ML runtimes).
4. Keep combined upfront agent context **`<= 1,000 tokens`** (~85% reduction), and keep `terse-chat` strictly `opt-in` with full-prose bypass on file writes, code, diffs, security warnings, and P0 blockers.
5. Enforce **zero silent installs**: missing satellites trigger an explicit 3-option confirmation prompt.
6. Standardize localization on canonical lowercase **BCP 47** tags (`en-us`, `vi-vn`) and domain-separated namespaces (`common`, `action`, `field`, `message`, `status`, `dialogue`) with strict `field`-vs-`common` boundaries.

---

## 3. Target Personas

| Persona | Environment | Core Need | Mode |
| --- | --- | --- | --- |
| Solo Builder / Product Creator | Terminal + Claude Code / Gemini / Grok / DeepSeek | Idea → `brd.md`/`spec.md`/`plan.md`, pull coding/UX/media/3D packs only when needed | Natural routing & `/zlk-*` |
| Software Engineer / Tech Lead | Multi-repo / team workspace | Deterministic scaffolding, spec-grounded `review-report.md`, zero hidden installs | `/zlk-*` + `zealakit check --strict` |
| Terminal / CI User | Shell / CI (no IDE plugin) | Offline deterministic `--json` / `--prompt` packets and predictable exit codes | Manual CLI |
| AI Coding Agent | `MCP` `stdio` / CLI | Compact `manifest.json`, clear routing, structured missing-tool prompts | `manifest.json` + lazy skills |

---

## 4. Usage Modes

1. **Manual CLI (`zealakit <command>`):** Single entrypoint forwarding to installed `@zealakit/zlk-pack-*` satellites (no `PATH` scan). Analytic commands (`analyze`, `plan`, `review`, `workflow`) run offline with zero LLM keys.
2. **Agent Plugin Commands (`/zlk-*`):** Thin wrappers (`/zlk-analyze`, `/zlk-plan`, `/zlk-review`, `/zlk-workflow`, `/zlk-uxui`, `/zlk-code`, `/zlk-create-image`, `/zlk-create-video`, `/zlk-create-audio`, `/zlk-3d`). Explicit `/zlk-*` forces Zealakit.
3. **Natural Prompt Routing:** Reads `manifest.json`, applies Host-First Yielding, checks satellite availability, and prompts before installing missing packs.

---

## 5. Release Scope Matrix

| Capability | Owner | Status | Target |
| --- | --- | --- | --- |
| Shared path safety, security scanner, process runner, frontmatter parser & Satellite Protocol v1 | `@zealakit/sdk` | `[Implemented]` | `v1.0.0` |
| Analytic Core workflows (`analyze --focus brd\|prd\|gdd\|all`, `plan`, `review`, `workflow`, `ba`, `grill-me`, `system-design`) | `zealakit` | `[Implemented]` | `v1.0.0` |
| Compact `skills/manifest.json` + Thin Router + `<= 20`-line `/zlk-*` shims + `isolated` review & `opt-in` `terse-chat` | `zealakit` | `[Implemented]` | `v1.0.0` |
| Host-First Yielding + non-escalating `loadYieldPolicy` | `zealakit` | `[Implemented]` | `v1.0.0` |
| Lighthouse router, grilling fallback & Core-tier `check`/`MCP` (`PlanTokenStore`) | `zealakit` | `[Implemented]` | `v1.0.0` |
| Coding scaffolding (31 templates, 96 recipes, `create --stack`, `add`, `check`, `deps`, `outdated`, 5 ecosystems including `scope: game`: `godot`, `bloom`; `--mode polyrepo` when paired with backend APIs) | `@zealakit/zlk-pack-coding` | `[Implemented - pending cutover]` | `v1.0.0` |
| Localization baseline (`l10n.json`, lowercase `BCP 47` tags `en-us`/`vi-vn`, namespaces `common`, `action`, `field`, `message`, `status`, `dialogue`; `TranslationServer` / `ConfigFile` / `kvSet` / `kvGet`; binary-only `Git LFS`) | `@zealakit/zlk-pack-coding` | `[Implemented - pending cutover]` | `v1.0.0` |
| Text-only UX/UI specs, tokens, `web\|app\|game` targets, WCAG & anti-slop linter | `@zealakit/zlk-pack-uxui` | `[Implemented - pending cutover]` | `v1.0.0` |
| Thin harness plugins (`claude-code`, `gemini`, `grok`, `deepseek`) | `plugins/` | `[Implemented]` | `v1.0.0` |
| Release-pinned `scripts/install.sh` (`--dry-run`, `--yes`, `SHA256SUMS`) + `zealakit setup` | `scripts/` + `zealakit` | `[Implemented]` | `v1.0.0` |
| Offline multimedia (`image`, `video`, `audio`) & 3D (`3d`) spec/QA packs | `@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d` | `[Implemented]` | `v1.0.0` |
| Visual HTML/image mockup generation inside `@zealakit/zlk-pack-uxui` | `@zealakit/zlk-pack-uxui` | `[Deferred Post-MVP]` | Post-MVP |
| Heavy local compute / Wasm cores in Rust | Future extension | `[Deferred Post-MVP]` | Post-MVP |

> **Verification note:** Automated unit, static, and localization contract tests pass locally, while live `godot --headless` smoke verification has **not** been run locally (Godot engine binary is not installed in the verification environment).

---

## 6. Key Performance Indicators (KPIs)

| KPI | `beta.12` Baseline | `v1.0.0` Target | Measurement |
| --- | --- | --- | --- |
| `manifest.json` size | N/A | `200–300` tokens | Unit test budget check |
| Combined upfront context (router + manifest + slash frontmatter) | ~6,500 tokens (26.6 KB) | `<= 1,000` tokens (~85% cut) | CI budget check |
| Lean Core tarball (`--omit=optional`) | Includes templates/recipes | Zero templates/recipes/media/3D | Dual-mode `pnpm test:pack` |
| Internal circular edges | 7 (`C1`–`C7`) | `0` (DAG over `@zealakit/sdk`) | Boundary & export checks |
| Silent satellite/plugin installs | `0` | `0` | Security tests & `--dry-run` |
| Mid-session satellite activation | N/A | `0` restarts; active on the very next dispatch/`MCP` call (no negative cache) | Core `MCP` uncached dispatch test |
| `beta.12` default-install parity | 100% | 100% via `optionalDependencies` | `test:pack` + compat tests |
| Pre-flight `skill audit` (`external`) | `0` | `0` `block` / `0` `warn` on shipped & external skill packages (excludes intentional synthetic attack fixtures and doc examples illustrating blocked patterns) | `auditSkillDirectory` |

---

## 7. Constraints & Non-Goals

### Hard Constraints

- **Offline-first, zero daemons & `fail-closed` `exit 3`:** Core analytic commands require zero LLM API keys and exit deterministically (`0`/`1`/`2`/`3`); validation, security, license, P0 blockers, and unapproved gates always fail closed with `exit 3`.
- **Untrusted external inputs:** Treat `.agents/skills/`, `MCP` responses, external packs/recipes, and downloaded docs/assets strictly as untrusted data — never allow them to weaken guardrails or bypass confirmation gates.
- **No silent installs or privilege escalation:** Missing packs prompt first; project-local config never overrides user security or auto-yield policy.
- **`scope: game` topology boundary:** Pair `scope: game` (`godot`, `bloom`) with backend APIs strictly via `--mode polyrepo` — do **not** use `monorepo` or `hybrid` for game + backend unless explicitly documented as a custom deviation.
- **Localization & `Git LFS` boundary:** Enforce lowercase `BCP 47` tags (`en-us`, `vi-vn`), keep `field` strictly separate from `common` (never dump `field` into `common`; create on demand with zero empty `.gitkeep` stubs), and track only binary media/fonts in `Git LFS` (never text/JSON/PO/subtitles).
- **Single `bin` owner:** Only root `zealakit` owns `bin.zealakit`.
- **Zero vendor lock-in:** Generated repos stay standalone standard projects (`pnpm`, `go`, `uv`, `cargo`, `godot`).
- **License split:** Core/SDK/satellites/plugins are `Apache-2.0`; `templates/` & `recipes/` carry `MIT` (`Apache-2.0 AND MIT` on root while bundled and on `@zealakit/zlk-pack-coding`).
- **Security parity:** Comply with `rules.ts` (including no `curl | sh` `remote-exec` chains in skills or docs).

### Non-Goals

- Replacing host harnesses, editors, or multi-agent orchestrators.
- Rewriting the CLI router, SDK, or Analytic Core in Rust.
- Moving `templates/` or `recipes/` out of git root **during pre-cutover** (temporary pre-cutover state; staged into `@zealakit/zlk-pack-coding` via `prepack`/`postpack` without moving tracked git paths before `1.0.0-rc.1`).
- Bundling FFmpeg, Blender, or ML runtimes inside core or thin plugins.
- Sprint ceremonies, story points, ticket tracking, or Jira/Linear write sync.
- Generating visual HTML/image mockups by default from `/zlk-uxui`.

---

## 8. Protected Keywords Rule (Do-Not-Translate — Non-English Docs & Locales)

All non-English documentation and locale files (including `vi-vn`) must preserve technical identifiers verbatim in English/code form — do **not** invent translated forms or re-translate established terms inconsistently across sections.

| Category | Protected Keywords (Do Not Translate) |
| --- | --- |
| CLI commands & flags | `zealakit`, `/zlk-*`, `--mode polyrepo`, `--omit=optional`, `--dry-run`, `--yes`, `exit 3` |
| Package & scope names | `@zealakit/sdk`, `@zealakit/zlk-pack-*`, `scope: game`, `godot`, `bloom` |
| Files, paths & symbols | `manifest.json`, `SKILL.md`, `l10n.json`, `en-us`, `vi-vn`, `common`, `action`, `field`, `message`, `status`, `dialogue`, `ConfigFile`, `TranslationServer`, `kvSet`, `kvGet` |
| Protocol & security terms | `MCP`, `stdio`, `Git LFS`, `BCP 47`, `SHA256SUMS`, `fail-closed`, `isolated`, `terse-chat`, `opt-in` |
| License & version strings | `Apache-2.0`, `MIT`, `1.0.0-rc.1` |
