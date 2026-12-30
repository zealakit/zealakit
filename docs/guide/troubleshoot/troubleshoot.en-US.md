# Troubleshoot and contribute

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [Deliverables](../deliverables/deliverables.en-US.md)

| Symptom | Likely cause | Next command |
| --- | --- | --- |
| `satellite_missing` and exit `3` | The pack is not installed beside the CLI or in the user tools store | Read the diagnostic. Do not treat `npm i -g` as available while beta.13 packs are unpublished |
| `Choose a project root with a valid zealakit.json.` | The command ran outside the generated project | `cd` into the project, or pass `--cwd` on commands that accept it |
| `Provide a readable docs/product/context.json` | Feature commands ran before product context existed | Copy or write `docs/product/context.json`, then retry |
| `No artifacts match that feature ID.` | The id is absent from the inventory or context | Read `features` in `docs/product/context.json` and use that id |
| Artifact status `stale` | Inputs, `kind`, `path`, or an upstream artifact changed | `review --check-artifacts --feature F-EXPORT`, inspect, then record again |
| `create` reports `unknown option '--cwd'` | `create` uses the current directory | `cd` to the working directory first |
| Published CLI has no `recipe resolve` | npm `latest` is still `1.0.0-beta.12` | Run `node dist/index.js` from a built beta.13 checkout |

Contributor setup, repository layout, and the maintainer checks moved to [Contributing](../contributing/contributing.en-US.md).
