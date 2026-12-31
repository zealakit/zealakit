# Check deliverables

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [Agent handoff](../agents/agents.en-US.md)

Generated files are not reviewed evidence. A check writes `docs/product/evidence/<id>.json`. Acceptance writes `docs/product/evidence/<id>.accepted.json` and updates the digests in `docs/product/artifacts.json`.

## Initialize and check

The project needs `docs/product/context.json` and a feature id from that file.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run prints the inventory and writes nothing. The write form creates `docs/product/artifacts.json` when it is missing. If the inventory already exists and does not cover the feature, initialization exits `3` with `Artifact inventory does not include feature <id>.` and writes nothing.

`--check-artifacts` writes the current technical evidence. Missing outputs stay `pending`. The command exits `3` while any check is not `pass`.

## Accept, stale results, and creative review

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

Record only after the matching check passes for the current bytes. Recording `app` before a passing check exits `3` with `Current evidence is missing, stale or incomplete.`

An accepted artifact becomes `stale` when its inputs change, including `kind`, `path`, feature inputs, or an upstream digest. It becomes `review-required` when the output bytes change. Re-run the check, inspect the new output, and record again.

Screenshot, video, and scene artifacts need a human decision:

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

Do not let an agent add `--approve-creative`. Review the image or the recording first. The CLI statuses are `pending`, `stale`, `review-required`, and `verified`. There is no separate pending-review status.

## Missing screenshot, video, or CSV

| Missing output | What to do |
| --- | --- |
| `dist/index.html` | Build the app, then check `app` again |
| Guide or launch page | Write the released feature label into that file, then check again |
| `docs/launch/export.png` | Capture the real UI and save that PNG, then check `screenshot` |
| `docs/launch/export.webm` | Record a 5–30 second clip of the export, then check `demo` |
| CSV | Run the app export and compare the downloaded file with the expected contacts, including the accented name and the comma in the company |

A pending check is the next action. It is not a passing review.

Next: [troubleshoot](../troubleshoot/troubleshoot.en-US.md).
