# Gated Workflow Reference (`zealakit workflow`)

## Read-Only Config Precedence (Zero-Folder Default)

1. CLI: `--coder`, `--model`, `--step-models`
2. Env (names only; never store/print API key values): `ZEALAKIT_WORKFLOW_CODER`, `ZEALAKIT_WORKFLOW_MODEL`, `ZEALAKIT_WORKFLOW_STEP_MODELS`
3. User config (no symlinks): `$ZEALAKIT_CONFIG_DIR/workflow.json` (or `$XDG_CONFIG_HOME/zealakit/workflow.json`), `config.json` `.workflow`, or `~/.zealakit/workflow.json`
4. Pre-existing `.zlak-flow/coder.json` (read-only, never auto-created, symlink-refused)

## Plan 30 Quarantine (`.zlak-flow/coder.json`)

| Tier | Fields | Handling |
| :-: | --- | --- |
| A | `active`, symbolic `model` alias, `roles.*.use`, narrowing `limits.max_iterations` | Advisory hints (capped `<= 5`) |
| B/C | `protocol: "command"`, `command`, `env`, `base_url`, `api_key`, `api_key_env`, `token`, `secret`, `autoApprove`, `approveAll`, secret literals | Stripped with `ignoredProjectEscalation`; never executed or read from `process.env` |

## Examples

```bash
zealakit workflow --branch software --steps analyze,design,coding,review --dry-run --json
zealakit workflow --branch media --steps analyze,plan,media,review --external-export --json
zealakit workflow --branch media --steps media,review --external-export --approve media-export --json
zealakit workflow --steps analyze,coding,review --step-models coding=fast-coder,review=default\ model --json
zealakit workflow --steps coding,commit --approve commit --json
```

## Exit Codes & Resource Guard

- **Exits:** `0` valid/approved (or `missing-satellite` → grill user, `ok: true`); `2` bad flag/step/secret literal/path escape; `3` `gate-unapproved` / `review-failed` / `loop-cap-exceeded` / `satellite-error` (`ok: false`, full JSON on stdout).
- **Concurrency (`node:os`, zero deps/dotfiles):** Reserve `max(2.5 GiB, 25% total RAM)` or `ZEALAKIT_MIN_FREE_MEM_GB`. Weights: `light` `1 GiB`, `standard` `2 GiB`, `heavy` `4 GiB`. `effectiveMaxSubagents` capped by RAM, `max(1, floor(cpus/2))`, and `--max-agents` / `ZEALAKIT_MAX_SUBAGENTS`; floors at `1`, serializes `heavy` to `1` on `<= 16 GiB` or low headroom. Follow `executionQueue.batches`.
