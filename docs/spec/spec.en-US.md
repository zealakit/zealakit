# Zealakit technical specification

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout:** unpublished `1.0.0-beta.13`. Business outcomes are in the [business requirements](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md).

Zealakit is built to support an AI coding agent. The agent reads the project facts, previews a change, waits for your approval, writes the files, and checks the result. The CLI, the host plugin, the skill, and the MCP server are the ways that agent reaches the same local engine. You can also run the CLI yourself.

This page describes what the current checkout can do. The published npm package is `1.0.0-beta.12`. That package does not include plugin install or the product commands below. Build this checkout before you use those features. The walkthrough is [Follow one feature](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.en-US.md). The agent handoff is [Work with an AI agent](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.en-US.md).

## How the agent is supported

| Surface | Who uses it | What it gives the agent |
| --- | --- | --- |
| Host plugin | Claude, Codex, DSH, Antigravity, or Grok | A local install that points the host at the Zealakit CLI and MCP server |
| Skill | An agent outside that host list, or a project that needs the router skill | Instructions in `.agents/skills/zealakit/` for preview, approval, create, and check |
| MCP server | An editor that can call tools | 17 root-confined tools for planning, creating, adding, and checking |
| CLI | The agent or you | The same commands, including JSON output for the next step |

The plugin does not bundle templates, recipes, or the Zealakit binary. It calls the local `zealakit` command. The agent still previews writes, asks for approval, and stops when a pack is missing. You still approve the plan, the screenshot, and the video.

## Install packs

`npm install --global zealakit` installs the CLI. `zealakit setup` asks for English or Vietnamese, shows the packs already installed, and keeps the packs you select. It installs a selected pack that is missing and removes a cleared pack that setup installed. The pack ids are `coding`, `uxui`, `multimedia`, and `3d`. `zealakit setup --all` keeps every pack. `zealakit setup --packs coding,uxui` keeps that list. `zealakit setup --packs none` removes every pack that setup installed.

## Install the plugin

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` shows whether each supported host is present. `plugin install <host>` installs one host. `plugin install` with no host installs every detected host. Supported hosts are `claude`, `codex`, `dsh`, `antigravity`, and `grok`. The aliases `claude-code`, `deepseek`, and `agy` select the same hosts.

| Host | What the installed plugin connects |
| --- | --- |
| `claude` | The MCP server, 10 `/zlk-*` commands, and the same commands without the `zlk-` prefix |
| `codex` | The MCP server, a short Zealakit skill, the `/zlk-*` command skills, and the same command skills without the `zlk-` prefix |
| `antigravity` | The MCP config, a short Zealakit skill, and the `/zlk-*` command skills copied at install |
| `dsh` | The MCP client that starts `zealakit mcp --root .`, and the 10 `/zlk-*` commands |
| `grok` | The MCP server and the `/zlk-*` commands copied at install |

`--dry-run` prints the plan and changes nothing. `--force` reinstalls a plugin that is already present. `--profile <name>` selects one DSH profile. Without `--profile`, DSH install uses every existing profile, or `web` when no profile exists. An unknown host exits `2`. A missing host command, or a failed host install, exits `3`.

Claude and Grok plugins do not ship a Zealakit skill. Codex and Antigravity ship a short Zealakit skill that tells the agent to use the local CLI and MCP server. DSH install activates that MCP client and registers the 10 `/zlk-*` commands. The full router skill comes from `zealakit skill install`. DSH reads that skill from the project's `.agents/skills` folder.

## Skill and MCP for other agents

For an agent that is not on the plugin list, install the router skill in the project:

```bash
zealakit skill install
```

That command writes `.agents/skills/zealakit/SKILL.md`, `reference.md`, and `manifest.json`. The skill tells the agent to preview before writing, wait at the approval gate, and avoid installing a missing pack. A created project also receives its own structure skills, such as `project-structure`, `reactjs`, and `solid` on `vite-react`. Those scaffold skills describe where files belong after `create`. They are separate from the router skill.

An editor can call the same engine over MCP:

```bash
zealakit mcp --root .
```

The server stays inside `--root`. Write tools require a `planToken` from a prior preview. `create` and `create_stack` also require `confirm: true`. `--read-only` disables write tools. Details are in the [MCP guide](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md).

## Commands the agent or you can run

| Command | What it does | What it writes |
| --- | --- | --- |
| `zealakit create` | Scaffolds a project from a template | Project files after you confirm or pass `-y` |
| `zealakit recipe resolve <intent>` | Finds a compatible recipe for an intent | Nothing |
| `zealakit add <recipe> --dry-run` | Previews the recipe change | Nothing |
| `zealakit review --init-artifacts <id>` | Creates the default deliverable list for one feature | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | Runs the built-in checks for that feature | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | Accepts a passing check for the current files | Accepted evidence and the inventory digests |
| `zealakit workflow --summary --feature <id>` | Prints the status and the next action | Nothing |

`zealakit add <recipe>` applies the previewed recipe. `--dry-run` with `--init-artifacts` lists the default paths and writes nothing. `--summary` and `--feature` are required together. The agent should follow `nextAction` and open only the referenced file or skill.

## Save the product facts

Put the approved facts in `docs/product/context.json`. Zealakit reads this file. It does not create the file for you. The Contact Desk sample is `tests/fixtures/product-factory/contact-desk/context.json`.

The file follows [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json):

| Field                | Rule                                |
| -------------------- | ----------------------------------- |
| `schemaVersion`      | `1`                                 |
| `productId`          | Required text, up to 64 characters  |
| `audience`           | Required text, up to 512 characters |
| `brand.primaryColor` | `#RRGGBB`                           |
| `brand.voice`        | Required text, up to 512 characters |
| `terminology`        | Up to 32 term and definition pairs  |
| `features`           | 1 to 100 features with unique IDs   |

Each feature has `id`, `label`, `status`, and `acceptance`. `status` is `proposed` or `released`. Use a stable ID such as `F-EXPORT`. The file must stay inside the project and at most 256 KiB.

A command that needs this file exits `3` when the file is missing, unreadable, invalid, or does not contain the requested feature ID. `zealakit workflow` without `--summary` still runs when the file is absent.

## Choose a recipe

Run this inside a project that has `zealakit.json`:

```bash
zealakit recipe resolve fetch-client --json
```

On `vite-react`, the checked result chooses `axios` and tells you to preview it:

```bash
zealakit add axios --dry-run
```

`fetch-client` is an intent, not a recipe ID. On the same `vite-react` project, `relational-storage` rejects `drizzle-orm` because that recipe does not support a client template. Resolve does not install or apply the recipe. One matching recipe sets `chosenId`. Several matches leave `chosenId` as `null` until you choose one. An unknown intent exits `0` with `chosenId` set to `null`, so read `nextAction`. A folder without a valid `zealakit.json` exits `3`.

A matched recipe stays `pending`. Resolve does not mark it verified.

## Check the deliverables

The project needs `docs/product/context.json` and a feature ID from that file.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

The default list for one feature is:

| ID           | Kind         | Path                      | Depends on     |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | none           |
| `guide`      | `guide`      | `docs/user/export.md`     | none           |
| `page`       | `page`       | `docs/launch/index.html`  | none           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init keeps an inventory that already exists. If that inventory has no entry for the requested feature, init exits `3` and writes nothing. Dry-run uses the same check. The inventory follows [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) and can also hold a `scene` entry.

`--check-artifacts` writes the current check result and exits `3` while any check is not `pass`. Missing files stay `pending`.

| Kind            | Built-in check                                                   |
| --------------- | ---------------------------------------------------------------- |
| `app`           | The entry file is readable and its local bundle files exist      |
| `guide`, `page` | The file contains the exact released feature label               |
| `screenshot`    | The file is a PNG that can be decoded                            |
| `video`         | The file is a WebM that can be decoded and lasts 5 to 30 seconds |
| `scene`         | The scene file passes the scene specification and asset budgets  |

Screenshot and video checks need FFmpeg and ffprobe. Without those tools, the media check stays `pending`. Zealakit does not compare the exported CSV. You compare that file yourself.

Accept a passing result only after the check matches the current files:

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`, `guide`, and `page` use `--record-artifact` without `--approve-creative`. Screenshot, video, and scene need `--approve-creative` after you review the file. The agent must ask you before that flag is used. Recording before a passing check exits `3` with `Current evidence is missing, stale or incomplete.`

| Status | Meaning |
| --- | --- |
| `pending` | The output is missing, or it has not been accepted yet |
| `stale` | An input changed after acceptance, including the feature label, brand fields, kind, path, or a dependency |
| `review-required` | The output file changed after acceptance |
| `verified` | The current files match the accepted check |

Zealakit keeps an edited file. It does not rebuild the app, write the guide, or capture the screenshot or demo.

## Resume with a short summary

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

The summary follows [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json). It reports `status`, `nextAction`, local `refs`, and existing evidence files. Without `--json`, it prints the status, the first reference, and the next action. This is the handoff the agent reads before it loads a larger packet.

| Status     | Meaning                                                    |
| ---------- | ---------------------------------------------------------- |
| `blocked`  | The context is missing or invalid, or the workflow stopped |
| `stale`    | A deliverable is `stale` or `review-required`              |
| `pending`  | A deliverable still needs work or acceptance               |
| `verified` | Every deliverable for that feature is verified             |
| `ready`    | That feature has no deliverable records yet                |

A missing `docs/product/context.json` returns `blocked` and exits `3`. A pending summary can exit `0`. The JSON stays within 4096 UTF-8 bytes, including the final newline. If the summary must drop a reference, it increases `omittedCount`. The summary does not create files, rebuild the app, or approve a screenshot or video.

## Work through one feature

1. Connect the agent with a plugin, the skill, or MCP.
2. Create or open the project, then write `docs/product/context.json` with the approved feature.
3. Run `zealakit workflow --summary --feature F-EXPORT --json` and follow `nextAction`.
4. Preview and create the deliverable list with `review --init-artifacts`.
5. Build the app, write the guide and launch page, and capture the screenshot and demo.
6. Run `review --check-artifacts --feature F-EXPORT`, then record each passing deliverable.
7. Compare the exported CSV with the expected contacts yourself.
8. After a rename or a file change, check and record the affected deliverables again.

## Current limits

Zealakit supports the coding agent with a project layout, approved facts, a short next step, and offline checks. The agent or you still implement the product, capture the media, approve creative files, and publish the result. Zealakit does not host a model and does not publish the product.
