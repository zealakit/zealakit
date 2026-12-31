# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Project scaffolding and checks for an AI coding agent.**

Zealakit gives the agent a template, selected recipes, and a short next step. The agent previews a change, waits for your approval, writes the files, and checks the result. You can run the same commands yourself.

Use Zealakit to keep project structure, recipes, and offline checks consistent across agent sessions. You can skip setup for a one-off edit in an existing repository.

The catalog has 31 templates and 96 recipes across `node`, `go`, `python`, `rust`, and `godot`.

`zealakit --version` → `1.0.0-beta.13`

[All guides](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) · [Work with an AI agent](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.en-US.md) · [technical spec](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md)

## Install

You need Node.js 22.12 or newer. Check Node.js with `node --version`. The examples require [pnpm](https://pnpm.io/installation).

```bash
pnpm --version
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` asks for a language and shows the packs already installed. Choose the packs to keep. Setup installs any pack you add and removes any pack you clear. You can select more than one pack. Run `zealakit setup` again to change the installed packs.

Claude, Codex, DSH, Antigravity, and Grok use a plugin. Install it for one host, or install every detected host:

```bash
zealakit plugin install claude
zealakit plugin install
```

For an agent that is not on that list, install the skill in the project folder:

```bash
zealakit skill install
```

## Quick start

Open the parent folder where the agent should create `my-app/`.

Paste this prompt:

```text
Use zealakit to build a Vite React todo app in ./my-app with pnpm.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

More prompts are in [Prompt templates](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md).

When the agent shows the plan, approve it or ask for a change. When the agent gives you the start command, run it. For this example:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` prints a local URL. Open that URL in a browser.

## Use as AI plugin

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

## With the CLI

Start in an empty working directory.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create my-app -t vite-react --dry-run
```

Checked result: exit `0`, a preview titled `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` marked auto, and the line `No files were written.` The preview directory stays empty.

`create` has no `--cwd` option. Run it from the working directory that should receive the project.

Apply the same plan only when you want files on disk:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
```

That writes `~/zealakit-preview/my-app/`, including `zealakit.json`, source files, and agent skill files. It skips package installation and the first git commit when you pass `--no-install` and `--no-git`. Install dependencies, check the project, then start the development server.

```bash
cd ~/zealakit-preview/my-app
pnpm install
zealakit check
pnpm dev
```

Recovery:

| What you see | What to do |
| --- | --- |
| `unknown option '--cwd'` on `create` | `cd` into the working directory and run `create` again |
| Preview says the destination is not empty | Choose a new project name, or pass `--force` only after you inspect the directory |
| `zealakit` is not found | Run `npm install --global zealakit`, then open a new terminal |

Next: [follow one feature](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.en-US.md).

## Agent support

| Surface | What the agent gets |
| --- | --- |
| Host plugin | Claude, DSH, Antigravity, and Grok load `/zlk-*` commands. Codex loads the same stages as skills. DSH also loads the MCP client. |
| Skill | `.agents/skills/zealakit/` tells the agent to preview, wait for approval, and check. |
| MCP | `mcp --root .` exposes 17 tools inside that folder. |
| CLI | The same commands, with JSON output for the next step. |

The plugin calls the local CLI. It does not bundle templates, recipes, or the Zealakit binary. You still approve the plan, the screenshot, and the video.

### SDK & Packs

| Piece | What it does | How you get it |
| --- | --- | --- |
| SDK `@zealakit/zlk-sdk` | Shared contracts for paths, artifacts, and satellites | `pnpm add @zealakit/zlk-sdk` |
| Coding pack | Templates and recipes | `zealakit setup` → `coding` |
| UX/UI pack | Text-only specs and audits | `zealakit setup` → `uxui` |
| Multimedia pack | Image, video, and audio specs | `zealakit setup` → `multimedia` |
| 3D pack | Scene specs, model build files, and budget audits | `zealakit setup` → `3d` |

The CLI can preview and scaffold when a pack is missing. A pack command stops when that pack is missing. Node.js, pnpm, and any ecosystem toolchain stay external.

### MCP

```json
{
  "mcpServers": {
    "zealakit": {
      "command": "zealakit",
      "args": ["mcp", "--root", "."]
    }
  }
}
```

## Commands

| Command              | What it does                                      |
| -------------------- | ------------------------------------------------- |
| `create`             | Previews or writes a project from a template      |
| `add`                | Previews or applies recipes                       |
| `recipe resolve`     | Finds a compatible recipe for an intent           |
| `check`              | Checks project structure, skills, and env rules   |
| `setup`              | Shows installed packs, then adds or removes packs |
| `plugin install`     | Installs a host plugin                            |
| `skill install`      | Writes the router skill into the project          |
| `mcp`                | Starts the root-confined MCP server               |
| `review`             | Checks and records feature deliverables           |
| `workflow --summary` | Prints the feature status and the next action     |

Full flags are in the [CLI reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md). Templates and recipes are in [Templates and recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md).

## Configuration

A generated project records `schemaVersion`, `kitVersion`, `ecosystem`, `template`, `recipes`, `requestedRecipes`, and `createdAt` in `zealakit.json`. `--no-manifest` skips that file. CLI defaults load from the user `config.json`, `./zealakit.config.json`, or `--config <file>`. The user file lives in `$ZEALAKIT_CONFIG_DIR`, else `$XDG_CONFIG_HOME/zealakit`, else `~/.config/zealakit`.

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| Code | Meaning                                               |
| ---- | ----------------------------------------------------- |
| `0`  | Success, or the interactive prompt was cancelled      |
| `1`  | Unexpected internal error                             |
| `2`  | Invalid usage                                         |
| `3`  | Validation, compatibility, security, or check failure |

## License

The CLI, schemas, and bundled skills are [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). Templates and recipes are [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). See [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
