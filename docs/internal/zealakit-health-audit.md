# Zealakit Health & Release-Readiness Audit

- **Audit date:** 2026-12-31
- **Target release path:** `1.0.0-beta.13` → `1.0.0-rc.1` → `1.0.0`
- **Branch:** `feat/improve-to-aio`
- **HEAD:** `92c2643` (`chore: save unpublished beta.13 plugin, setup, and docs work`)
- **Working tree:** dirty. Uncommitted edits include the README and overview split, the `docs/product-factory` deletion, and the move of the BRD and spec from `docs/specs/` to `docs/brd/` and `docs/spec/`.

This note records the checkout as checked on 2026-12-31. It does not repeat gate results that were not re-run on that date.

---

## 1. Executive Verdict

**Verdict: `NOT READY FOR RC.1`**

The checkout is unpublished `1.0.0-beta.13`. Public npm `zealakit` is still `1.0.0-beta.12`. The four `@zealakit/zlk-pack-*` packages and `@zealakit/zlk-sdk` are not on the registry, so `zealakit setup` cannot install those packs from npm yet.

Checks re-run on 2026-12-31:

| Check | Result |
| --- | --- |
| `node .agents/skills/repo-docs/check-docs.mjs` | Pass. `docs OK — 1 unit(s)` |
| `tsx scripts/check-exports.ts` | Pass. No dead exports in `@zealakit/core/internal` |
| `tsx scripts/sync-ecosystem-catalog.ts --check` | Pass. `107` packages, `v1.0.0-beta.13` |
| `tsx scripts/check-test-gate.ts` | Pass. Covered by `15` test files |
| `oxlint --deny-warnings` | Fail. `tests/unit/prompt-templates-docs.test.ts` shadows `locale` |
| `oxfmt --check` | Fail. Format issues in 8 files, including overview-adjacent guides, Claude `3d` commands, and `skills/zealakit/commands/zlk-3d.md` |
| `tsx scripts/sync-shared-skills.ts --check` | Fail. The 10 Claude alias files (`analyze.md`, `3d.md`, and the other short names) are not in `skills/zealakit/commands` |

`dist/index.js` is older than `packages/cli/src/setup.ts`. Built `node dist/index.js setup --help` still describes the earlier setup summary. Source `tsx packages/cli/src/index.ts setup --help` describes language choice and pack add or remove. Rebuild before treating `dist/` as the beta.13 CLI.

Unit tests, typecheck, pack, integration, and security suites were not re-run for this note.

---

## 2. Git, Version & Pack Policy

| Item                     | Value                 |
| ------------------------ | --------------------- |
| Branch                   | `feat/improve-to-aio` |
| HEAD                     | `92c2643`             |
| `CHANGELOG.md` top entry | `## 1.0.0-beta.13`    |
| Root version             | `1.0.0-beta.13`       |
| Published npm `zealakit` | `1.0.0-beta.12`       |

Root `package.json` does not declare the four pack packages. `npm install --global zealakit` installs the CLI. Source `zealakit setup` asks for English or Vietnamese, shows packs already installed, and adds or removes `coding`, `uxui`, `multimedia`, and `3d` in the user tools store. A pack command without its pack still stops with exit `3`.

On this machine, built `info --protocol --json` reported:

| Pack                            | Status                                 |
| ------------------------------- | -------------------------------------- |
| `@zealakit/zlk-pack-coding`     | `1.0.0-beta.13`, `user-store`, `ready` |
| `@zealakit/zlk-pack-uxui`       | `1.0.0-beta.13`, `user-store`, `ready` |
| `@zealakit/zlk-pack-multimedia` | `not-installed`                        |
| `@zealakit/zlk-pack-3d`         | `not-installed`                        |

`zealakit info --json` reported schema version `5`, `31` templates, `96` recipes, and ecosystems `node`, `go`, `python`, `rust`, and `godot`.

---

## 3. Architecture & Docs

| Path | Current contents |
| --- | --- |
| `packages/` | `cli`, `sdk`, `pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d` |
| `plugins/` | `claude-code`, `codex`, `gemini`, `grok`, `deepseek`, `dsh-host` |
| `docs/brd/` | `brd.en-US.md`, `brd.vi-VN.md` |
| `docs/spec/` | `spec.en-US.md`, `spec.vi-VN.md` |
| `docs/overview/` | `overview.en-US.md`, `overview.vi-VN.md`, `overview.zh-CN.md`, `overview.ru-RU.md`, `overview.es-ES.md`, `overview.ja-JP.md`, `overview.lo-LA.md`, `overview.fr-FR.md`, `overview.de-DE.md` |
| `docs/product-factory/` | Removed |
| `docs/specs/` | Removed from the working tree |
| `README_DEV.md` | Absent |

`docs/brd` and `docs/spec` now link to `docs/brd` and `docs/spec`. Overview links the technical spec at `docs/spec`.

Claude ships the 10 `/zealakit:zlk-*` commands and the same commands without the `zlk-` prefix. Codex install stages the `/zlk-*` skills and the short aliases. DSH registers the 10 `/zlk-*` commands. Antigravity and Grok keep the `/zlk-*` command names.

Lighthouse catalog: `graphify`, `archify`, `dify`, `sculta`. Sculta stays opt-in. `/zlk-3d` uses an existing 3D plugin, skill, or tool when one is present.

`skills/manifest.json` still has 10 entries.

---

## 4. CLI

Source help lists `create`, `info`, `doctor`, `check`, `skill`, `plugin`, `tools`, `deps`, `add`, `outdated`, `recipe`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, and `setup`.

`zealakit plugin install` accepts `claude`, `codex`, `dsh`, `antigravity`, or `grok`. `zealakit plugin list` reports those five hosts.

Source `zealakit setup` options are `--dry-run`, `--yes`, `--json`, `--lang en|vi`, `--all`, and `--packs`.

---

## 5. Remaining work before `1.0.0-rc.1`

1. Rebuild `dist/` so the published CLI matches the setup source.
2. Fix the lint, format, and `check:skills` failures recorded above.
3. Point `docs/brd` and `docs/spec` links at the current paths.
4. Publish `@zealakit/zlk-sdk` and the four `@zealakit/zlk-pack-*` packages before `zealakit setup` can fetch them.
5. Re-run unit, pack, integration, and security checks on a clean candidate commit. Do not publish from this dirty tree.
