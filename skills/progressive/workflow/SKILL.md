---
name: workflow
description: Shared-analyze gated workflow across software and media/3D branches (none steps, default model, zero-folder default).
---

# Gated Workflow (`workflow`)

Run `zealakit workflow --dry-run --json` (or `--steps <list> --json`). Coordinates one shared `analyze` root with **zero `.zlak-flow/` writes**.

## Branches & Shared `Analyze`

- **Single shared `analyze`:** Discover/create `docs/product/*` once; reuse `sharedAnalyze` across branches (never re-analyze).
- **Software (`--branch software`):** `analyze → design (uxui/system-design) → plan → coding ↔ review → commit`.
- **Media/3D (`--branch media`):** `analyze → plan → media (image/video/audio/3d) ↔ review`.
- **Dual (`--branch both`):** Both branches share one `analyze` packet.

## Selective Steps, Models & Config

1. **Uninvoked steps = `none`:** `--steps analyze,design,coding,review,commit` or `--steps none`. Skipped steps emit zero files and never fail on missing optional docs.
2. **Model fallback = `default model`:** Omitted `--coder`/`--model`/`--step-models` (or `"default model"`) inherits active host session. Warn at Gate 1 if host cannot switch models.
3. **Zero-folder default:** Never create `.zlak-flow/`, `coder.json`, or state dotfiles. Precedence: CLI flags → env (`ZEALAKIT_WORKFLOW_*`, env-var names only) → read-only user config (`~/.config/zealakit/workflow.json` or `~/.zealakit/workflow.json`) → read-only pre-existing `.zlak-flow/coder.json` (Tier A hints only).

## Loops, Security Gates & Reporting

1. **Layer 0 first:** Run deterministic `runDeterministicReview` before LLM review. Active `commit` runs Layer 0 inline even if `review` is omitted.
2. **Loop & resource caps:** `coding ↔ review` (`<= 3` default, max `5`), `media ↔ review` (`<= 2` default, max `3`), `--iteration`/`--max-iterations`. Follow `resourceBudget.effectiveMaxSubagents` / `executionQueue` (`heavy` serializes to `1` on `<= 16 GiB` or low free RAM). Exit `3` on cap breach.
3. **Fail-closed approvals:** Pause before `commit (--approve commit)` and `--external-export (--approve media-export)`; unapproved non-interactive gates exit `3` with full JSON (`haltReason: "gate-unapproved"`).
4. **Full-prose bypass:** Keep full prose on file writes, diffs, code, security warnings, P0 blockers, `ignoredProjectEscalation`, and approval prompts.
5. Reference: [reference.md](reference.md) (precedence, Tier A/B/C quarantine, CLI examples, `resourceBudget`).
