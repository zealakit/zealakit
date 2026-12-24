# Gated Workflow Reference (`zealakit workflow`)

## Read-Only Config Precedence (Zero-Folder Default)

1. CLI & inline shorthand: `--coder`, `--model`, `--step-models` (overrides inline), `[spec...]` / `--spec`, `--review-deep`
2. Env (names only; never store/print API key values): `ZEALAKIT_WORKFLOW_CODER`, `ZEALAKIT_WORKFLOW_MODEL`, `ZEALAKIT_WORKFLOW_STEP_MODELS`
3. User config (no symlinks): `--config <file>`, `$ZEALAKIT_CONFIG_DIR/workflow.json` (or `$XDG_CONFIG_HOME/zealakit/workflow.json`), `config.json` `.workflow`, or `~/.zealakit/workflow.json`
4. Pre-existing `.zlak-flow/coder.json` (read-only, never auto-created, symlink-refused)

## Plan 30 Quarantine (`.zlak-flow/coder.json`)

| Tier | Fields | Handling |
| :-: | --- | --- |
| A | `active`, symbolic `model` alias, `roles.*.use`, narrowing `limits.max_iterations` | Advisory hints validated against `MODEL_ID_TOKEN_RE` (iterations capped, never widened above default) |
| B/C | `protocol: "command"`, `command`, `env`, `base_url`, `api_key`, `api_key_env`, `token`, `secret`, `autoApprove`, `approveAll`, secret literals, flag-like values | Stripped with `ignoredProjectEscalation`; never executed or read from `process.env` |

## Examples

```bash
zealakit workflow analyze model:reasoning-model - uxui model design-model - coding coder-model - review model reasoning-model --dry-run --json
zealakit workflow "analyze reasoning-model, uxui design-model, coding coder-model, review reasoning-model" --json
zealakit workflow "analyze: reasoning-model; coding: coder-model; review: reasoning-model" --json
zealakit workflow "image model:image-model -> video video-model | audio: default model" --json
zealakit workflow --branch software --steps analyze,design,coding,review --dry-run --json
zealakit workflow --branch software --steps analyze,plan,coding,review --gate per-step --json
zealakit workflow --branch software --steps analyze,plan --approve-each-step --approve step:analyze --json
zealakit workflow --branch media --steps analyze,plan,media,review --external-export --json
zealakit workflow --branch media --steps media,review --external-export --approve media-export --json
zealakit workflow --steps analyze,coding,review --review-deep --step-models 'coding=coder-model,review=default model' --json
zealakit workflow --steps coding,commit --approve commit --json
```

## Exit Codes & Resource Guard

- **Step gate:** Default `gate: off` (non-stop across selected stages; `commit` is opt-in). Opt-in `gate: per-step` via `--gate per-step`, `--approve-each-step`, or explicit `--user-prompt` / `--spec` phrasing asking for confirmation after each step (`--gate off` overrides prompt detection). Optional `:sha256:<hex>` suffixes on `--approve` are caller tags and are not cryptographically verified.
- **Exits:** `0` valid/approved (or `missing-satellite` → grill user, `ok: true`); `2` bad flag/step/model ID/secret literal/path escape; `3` `gate-unapproved` / `review-failed` / `loop-cap-exceeded` / `satellite-error` (`ok: false`, full JSON on stdout).
- **Concurrency (`node:os`, zero deps/dotfiles):** Reserve `max(2.5 GiB, 25% total RAM)` or `ZEALAKIT_MIN_FREE_MEM_GB`. Weights: `light` `1 GiB`, `standard` `2 GiB`, `heavy` `4 GiB`. `effectiveMaxSubagents` capped by RAM, `max(1, floor(cpus/2))`, and `--max-agents` / `ZEALAKIT_MAX_SUBAGENTS`; floors at `1`, serializes `heavy` to `1` on `<= 16 GiB` or low headroom. Follow `executionQueue.batches`.
