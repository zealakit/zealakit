# Work with an AI agent

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [Feature walkthrough](../feature/feature.en-US.md)

Install the CLI first, as described in [Start](../../overview/overview.en-US.md#install). Give the agent the project path, the feature id, and the next command. Paste the whole repository only when a short handoff is not enough. Ask for the full workflow packet only when the summary is blocked or omits a reference you need.

## Use as AI plugin

Claude, Codex, DSH, Antigravity, and Grok use a plugin:

```bash
zealakit plugin install claude
zealakit plugin install
```

For an agent that is not on that list, install the skill in the project folder:

```bash
zealakit skill install
```

After `zealakit plugin install`, Claude, Codex, DSH, Antigravity, and Grok can run the `/zlk-*` stage commands. Add the request on the same line. You can start with:

```text
/zlk-analyze Write the product facts for a todo app
```

| Command | What the agent does |
| --- | --- |
| `/zlk-analyze` | Writes discovery and business analysis under `docs/product/` |
| `/zlk-plan` | Writes the phased plan and stops for your approval |
| `/zlk-uxui` | Writes a text UX/UI spec. Needs `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Previews the code change, waits for approval, then writes and checks. The agent asks before using `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | Prepares the image spec and asset plan. Needs `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Prepares the video storyboard. Needs `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Prepares the audio cue sheet. Needs `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Creates the 3D model from the approved analysis and plan. Uses an existing 3D plugin, skill, or tool when one is present. Suggests Sculta only when none is present |
| `/zlk-review` | Writes the review report |
| `/zlk-workflow` | Runs the selected stages from one shared analysis |

> Note for Claude and Codex: Claude uses `/zealakit:analyze` and still keeps the older name `/zealakit:zlk-analyze`. Codex uses `$zlk-analyze` and `$analyze`. If Codex uses the plugin name, type `$zealakit:zlk-analyze` or `$zealakit:analyze`. If a command is missing, start a new agent session.

You still decide the product, approve the plan, and review any screenshot or video.

## Compact summary

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

The checked JSON summary for Contact Desk stayed under the 4096-byte budget, including the trailing newline. The implementation caps the serialized summary at 4096 UTF-8 bytes. When a field does not fit, the summary increments `omittedCount` and drops references, evidence paths, or diagnostics. It keeps the status and next action when those still fit.

`workflow --feature F-EXPORT --json` without `--summary` exits `2` and asks for both flags.

Illustrative shape, not a full packet:

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` can be `pending`, `stale`, `verified`, `ready`, or `blocked`. `blocked` means the workflow stopped, including when a required pack is missing. A stale artifact is a review problem, not proof that the summary itself failed to run.

## Reusable prompt

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## Recipe scope

`recipe resolve fetch-client` can choose `axios` for a compatible client template. `recipe resolve relational-storage` can choose `drizzle-orm` for a compatible server or hybrid template, and it still reports manual database work. Neither result means every template supports that recipe. Preview with `add <recipe> --dry-run` and read rejected reasons before applying anything.

Next: [check deliverables](../deliverables/deliverables.en-US.md).
