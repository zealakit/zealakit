# Work with an AI agent

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [Feature walkthrough](../feature/feature.en-US.md)

Give the agent the project path, the feature id, and the next command. Do not paste the whole repository. Ask for the full workflow packet only when the summary is blocked or omits a reference you need.

## Compact summary

```bash
node /path/to/zealakit/dist/index.js workflow --summary --feature F-EXPORT --json
```

The checked JSON summary for Contact Desk stayed under the 4096-byte budget, including the trailing newline. The implementation caps the serialized summary at 4096 UTF-8 bytes. When a field does not fit, the summary increments `omittedCount` and drops references, evidence paths, or diagnostics. It keeps the status and next action when those still fit.

`workflow --feature F-EXPORT --json` without `--summary` exits `2` and asks for both flags.

Illustrative shape, not a full packet:

```json
{"ok":true,"status":"pending","featureId":"F-EXPORT","nextAction":"Prepare or review dist/index.html, then run review --check-artifacts for this feature."}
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
