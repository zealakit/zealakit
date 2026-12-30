---
name: workflow
description: Shared-analyze gated workflow across software and media/3D branches (none steps, default model, zero-folder default).
---

# Thin Orchestrator Workflow (`workflow`)

Run `zealakit workflow [spec...] --dry-run --json` (or `--steps <list> --json`). Acts strictly as a **thin orchestrator** dispatching directly to existing `/zlk-*` commands over one shared `analyze` root with **zero `.zlak-flow/` writes**.

## Stage → Command Delegation

| Stage / Alias | Delegated Command |
| --- | --- |
| `analyze` | `/zlk-analyze` (shared `docs/product/` root; never re-analyze) |
| `uxui` / `design` | `/zlk-uxui` |
| `plan` | `/zlk-plan` |
| `coding` / `code` | `/zlk-code` |
| `review` | `/zlk-review` (`/zlk-review-deep` when `--review-deep` or deep requested; fallback `/zlk-review --mode full --isolation subagent` if host lacks a separate command) |
| `image` / `video` / `audio` / `3d` | `/zlk-create-image`, `/zlk-create-video`, `/zlk-create-audio`, `/zlk-3d` |
| `commit` | _(opt-in terminal git action; requires `--approve commit` + inline Layer-0 review)_ |

- **Software (`--branch software`):** `analyze → design → plan → coding ↔ review` (`commit` opt-in).
- **Media/3D (`--branch media`):** `analyze → plan → media ↔ review`.
- **Dual (`--branch both`):** Both branches share one `analyze` packet (`commit` opt-in).
- **Host routing:** `--model <id>` in `delegations[].invocation` is a host-harness routing hint (`hostVerificationRequired: true`), not an offline CLI flag for `/zlk-*` commands.

## Flexible Inline Syntax, Steps & Models

- **Separators (interchangeable):** spaced `-`, `,`, `;`, `|`, `->`, `→`, and newlines (hyphens/dots inside model names such as `reasoning-model` or `gpt-5.4` are preserved).
- **Model bindings:** `model:<name>`, `model <name>`, `model=<name>`, `--model=<name>`, `:<name>`, `=<name>`, or `<step> <model>` (explicit `skip <stage>` or `<stage> none` skips a stage; passed to each entry in `delegations[]`).
- **Uninvoked steps = `none`:** Skipped steps emit `command: null`, zero files, and are omitted from `delegations[]`.
- **Model fallback = `default model`:** Omitted `--coder`/`--model`/`--step-models`/inline model (or `"default model"`) inherits active host session. Warn before execution if host cannot switch models.
- **Zero-folder default:** Never create `.zlak-flow/`, `coder.json`, or state dotfiles. Precedence: CLI / inline shorthand (`--step-models` overrides inline) → env (`ZEALAKIT_WORKFLOW_*`, env-var names only) → `--config` / read-only user config (`~/.config/zealakit/workflow.json` or `~/.zealakit/workflow.json`) → read-only pre-existing `.zlak-flow/coder.json` (Tier A hints only).

## Loops, Security Gates & Reporting

1. **Layer 0 first:** Run deterministic `runDeterministicReview` before LLM review. Active `commit` and `media --external-export` both force full Layer-0 review inline even if `review` is omitted.
2. **Loop & resource caps:** `coding ↔ review` (`<= 3` default, max `5`), `media ↔ review` (`<= 2` default, max `3`), `--iteration`/`--max-iterations`. Follow `resourceBudget.effectiveMaxSubagents` / `executionQueue` (`heavy` serializes to `1` on `<= 16 GiB` or low free RAM). Exit `3` on cap breach.
3. **Step approval gate (default = non-stop, `--gate off`):** Advance automatically across selected stages without pausing for per-step human approval. Pause after each step (`--gate per-step` / `--approve-each-step`, cleared via `--approve step:<step>`) **only** when explicitly enabled by flag **or** when the user's prompt / inline spec explicitly asks for confirmation after each step. On exit `3` with `pendingStep: "<step>"`, execute `<step>`, then pause for user confirmation.
4. **Fail-closed safety gates:** Always keep loop caps, P0/security blocking (`exit 3`), `commit (--approve commit)`, and `--external-export (--approve media-export)` fail-closed; unapproved non-interactive gates exit `3` with full JSON (`haltReason: "gate-unapproved"`).
5. **Full-prose bypass:** Keep full prose on file writes, diffs, code, security warnings, P0 blockers, `ignoredProjectEscalation`, and approval prompts.
6. Reference: [reference.md](reference.md) (precedence, Tier A/B/C quarantine, CLI examples, `resourceBudget`).

## Compact feature handoff

When the project has an approved feature ID in `docs/product/context.json`, start with `zealakit workflow --summary --feature <id> --json` and the planned branch and step flags. Use `nextAction` and open only the relevant file from `refs` or `evidence`. If the summary reports a blocker or omits details needed for the action, repeat the workflow without `--summary` and `--feature` to read the full packet. Keep artifacts on disk.
