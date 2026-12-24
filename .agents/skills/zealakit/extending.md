# Extending Zealakit

Use this when adding or changing templates/recipes in the **kit repo**.

## Add a template (e.g. a new framework such as SvelteKit)

1. Create `templates/<ecosystem>/<id>/` (runnable starter + its own `.agents/` / `AGENTS.md` for **generated** apps; keep template skills business-/pattern-first, version-agnostic, and DDD-preserving). Add `.cursor` as a symlink to `.agents`, add the template path to `TEMPLATE_DIRS` in `scripts/sync-shared-skills.ts`, and run `pnpm sync:skills` so `solid` and `clean-architecture` are synced.
   - Node: `templates/node/<id>/`
   - Go: `templates/go/<id>/`
   - Python: `templates/python/<id>/`
2. If the UI library is new (react/vue/svelte family), add it to `UI_FRAMEWORKS` in `internal/core/src/constants/ui-frameworks.ts`. Do not put server frameworks (Nest/Hono/Gin/FastAPI) there.
3. Register in the matching ecosystem package:
   - Node → `packages/pack-coding/ecosystems/node/src/registry/templates.ts` (`path: "node/<id>"`, usually omit `ecosystem`)
   - Go → `packages/pack-coding/ecosystems/go/src/registry/templates.ts` (`path: "go/<id>"`, `ecosystem: "go"`)
   - Python → `packages/pack-coding/ecosystems/python/src/registry/templates.ts` (`path: "python/<id>"`, `ecosystem: "python"`)
   - `id`, `scope` (from `SCOPES`), `name`, `label` (prompt text), `description`
   - `uiFramework` for client/hybrid UI templates (omit for server / infrastructure)
   - optional `overlay` if overlay folder name ≠ `id`
   - optional `srcDir` when the app root is not `src/` (Nuxt: `app`)
   - optional `devCommand` when it is not `npm run dev` (Go example: `make run`; Python example: `uv run python -m app.main`)
4. Every compatible recipe that has `overlays/` needs `overlays/<overlayId>/` — otherwise it is rejected for this template (and hidden from prompts). This includes **default** recipes (`client-shared-pieces`), so add that overlay first.
5. Run `pnpm test <id>`: the matrix in `tests/scaffold/matrix.test.ts` scaffolds the template with every compatible recipe automatically. Add `tests/scaffold/<id>.test.ts` (via `templateSuite`) for template-specific expectations.

## Add a recipe

1. Create `recipes/<ecosystem>/<id>/` (`node`, `go`, or `python`; canonical shared skills belong in `recipes/_shared/<skill>/` and sync via `pnpm sync:skills`) with `shared/` and/or `overlays/<overlay>/` as needed.
2. Register the recipe in `packages/pack-coding/ecosystems/<ecosystem>/src/registry/recipes/` (`<id>.ts` exporting `defineRecipe({ … })` on Node — file name **must** equal the id because the monitor edits that file — and add it to `RECIPE_LIST` in `index.ts`).
   - `defineRecipe` sets `path` to `<ecosystem>/<id>` by default
   - `category` from `RECIPE_CATEGORIES` (single value or array for multi-tag recipes)
   - `uiFrameworks` when the recipe only works with some UI frameworks (`["react"]`, `["vue"]`); omit for agnostic recipes (linters, fetchers, ORMs, Storybook)
   - `supportedScopes`, `exclusive` / `default` as appropriate; optional `hint` for prompts
   - optional `dependsOn: string[]` (transitive deps) and `requiresAnyOf: string[]` (at least one satisfied, e.g. `goose` needing `postgres` or `mysql`)
   - optional `structure` (`StructureRuleSet`) for `zealakit check` layout/env rules
   - `packages` / `devDependencies` / overlay package maps (Node), `goModules` (Go), or `dependencies`/`devDependencies`/`scripts` (Python)
   - `fileTransforms` keyed by template id or overlay id — prefer helpers in `define.ts` (`viteReactAppProvider`, `nextUiProviders`, `nuxtModule`, `nuxtConfigKeys`, `serverOrmWiring`, `appendExport`)
   - optional `finalize(targetDir, context)` for post-copy fixes that are not text transforms
3. Optional `scaffold/agent-entry.md` — markdown list lines linked into generated `AGENTS.md` / `CLAUDE.md`.
4. Optional `.agents/skills|rules` — copied into the generated project (consumer guidance), not kit maintainer docs. Keep recipe `.cursor` → `.agents` symlink (no duplicate content under `.cursor`).
5. Prompts pick the recipe up automatically for its category (no prompt code changes). A new **category** needs a step in `STEPS_BY_SCOPE` in `internal/core/src/prompts/steps.ts`.
6. Add expectations to the relevant `tests/scaffold/<template>.test.ts` files; the matrix already checks deps, scripts, agent entries, and leaks.
7. If introducing a new category, scope, or UI framework value, update `internal/core/src/constants/` first.

## Overlay rules

- Overlay id = `template.overlay ?? template.id` (`getTemplateOverlayId`).
- If `recipes/node/<id>/overlays/` exists, the matching overlay directory is **required**; `compat.ts` rejects the combination up front otherwise.
- Framework-specific providers (e.g. Next `AppRouterCacheProvider`) belong in `overlays/next`, not `shared/`.
- Nest-only config (e.g. Biome decorator parser flags, ORM Nest modules) belongs in `overlays/nest`.
- Exclusive `orm` recipes (`type-orm`, `mikro-orm`, `drizzle-orm`, `prisma`) support `server` and `hybrid`. Prefer a dedicated backend framework for production APIs; hybrid (Next/Nuxt/Astro hybrid) is best-effort for small apps (prompt + dry-run warn). Add `overlays/<overlayId>/` for every supported template (`nest`, `hono`, `next`, `nuxt`, `astro-react-hybrid`, …).

## fileTransforms

```ts
fileTransforms: {
  "vite-react": viteReactAppProvider("MuiThemeProvider", "mui-theme-provider"),
  next: [{ file: "src/app/layout.tsx", append: "..." }], // overlay id also OK
  nest: [{ file: "src/bootstrap/main.ts", pattern: /.../, replacement: "..." }],
}
```

- Prefer surgical regex/`append`; a pattern that does not match throws.
- Server templates `nest` / `hono` use matching overlay ids.
- Client overlays follow template id (`vite-react`, `vite-vue`, `astro-react-client`). Hybrid overlays: `astro-react-hybrid`, `next`, `nuxt`. React-only UI kits are rejected on Vue templates via `uiFrameworks`, not via empty overlay stubs.
- **Nuxt:** recipe `src/` is folded into `app/` (`srcDir`). Nuxt `fileTransforms` should target `app/…` paths.

## Verify

```bash
pnpm check            # Oxlint + Oxfmt
pnpm check:skills     # shared skills (repo-docs, solid, clean-architecture, game-architecture, sql-schema, discipline-product, plugin-claude-commands)
pnpm docs:check       # README links, headings & translation parity
pnpm check:exports    # zero dead exports in @zealakit/core/internal
pnpm typecheck        # packages, internal, tests, scripts, monitor (18 tsconfigs)
pnpm test             # unit + in-process scaffold tests (seconds)
pnpm test next mui    # only tests whose names match "next" or "mui"
pnpm test --unit      # unit tests only (--scaffold for scaffold tests)
pnpm test:go          # generated Go recipe builds/tests
pnpm test:python      # generated Python recipe tests/ruff
pnpm test:pack        # release smoke: build → pack → tarball contents → real CLI runs
pnpm test:integration # install packed CLI in an isolated fixture
pnpm monitor          # dependency dashboard (kit-internal)
```

## Monitor notes

- Scans root + `templates/node/*/package.json` + recipe pins from `packages/pack-coding/ecosystems/node/src/registry/recipes/<id>.ts`.
- Sort orders for scope/category come from `internal/core/src/constants.ts` (injected into UI / API).
