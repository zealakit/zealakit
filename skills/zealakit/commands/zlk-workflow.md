---
name: zlk-workflow
description: Force Zealakit shared-analyze gated workflow (--branch, --steps, --model).
---

Force `zealakit-core` skill `workflow`. Read `skills/progressive/workflow/SKILL.md` and run `zealakit workflow --dry-run --json` if CLI is available. Reuse one shared `analyze` root across software (`design`, `plan`, `coding`, `review`, `commit`) and media/3D (`plan`, `media`, `review`) branches; uninvoked steps default to `none`, omitted models default to `default model`, and never auto-create `.zlak-flow/`.
