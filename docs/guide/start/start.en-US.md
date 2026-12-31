# Start with Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [User guides](../README.md)

Zealakit creates a project from a template and a set of recipes. Install it first. Then use it with an AI coding agent, or run the same commands yourself.

This checkout documents `1.0.0-beta.13`. Public npm `zealakit` is still `1.0.0-beta.12`. After install, `zealakit --version` shows which release you have. The commands on this page need `1.0.0-beta.13`.

## Decide whether to use it

Use Zealakit when you want the same scaffold, recipe set, and offline checks across repeated agent runs. A one-off edit in an existing repository can stay outside Zealakit when that repository should remain undescribed by the kit.

| Piece | What it does | How you get it |
| --- | --- | --- |
| CLI `zealakit` | Preview and create projects, add recipes, check structure, review artifacts | `npm install --global zealakit` |
| MCP | Lets an editor call the same planning and check tools over stdio | `zealakit mcp --root .` after the CLI is available |
| Skills | Short instructions an agent can load for scaffolding and review | Bundled under `skills/`; install with `zealakit skill install` |
| Host plugin | Lets Claude, Codex, DSH, Antigravity, or Grok load the Zealakit commands and MCP server | `zealakit plugin install` or `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Shared contracts for paths, artifacts, and satellites | Workspace package in this checkout; unpublished on npm |
| Coding pack | Templates and recipes | `@zealakit/zlk-pack-coding`, installed by `zealakit setup`, unpublished |
| UX/UI pack | Text-only specs and audits | `@zealakit/zlk-pack-uxui`, installed by `zealakit setup`, unpublished |
| Multimedia pack | Image, video, and audio specs | `@zealakit/zlk-pack-multimedia`, installed by `zealakit setup`, unpublished |
| 3D pack | Scene specs, model build files, and budget audits | `@zealakit/zlk-pack-3d`, installed by `zealakit setup`, unpublished |

`npm install --global zealakit` installs the CLI. Run `zealakit setup` to choose a language, review the packs already installed, and keep, add, or remove packs. The CLI can preview and scaffold when a pack is missing. A pack command stops when that pack is missing. Node.js, pnpm, and any ecosystem toolchain stay external.

A human still decides the product promise, approves a screenshot or video, and authorizes publication.

## Install

You need Node.js 22.12 or newer. Check Node.js with `node --version`.

```bash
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

## Get the first useful result

### With an AI agent

Open the folder for the new project in your AI coding agent.

Paste this prompt:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

When the agent shows the plan, approve it or ask for a change. When the agent gives you the start command, run it. For this example:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` prints a local URL. Open that URL in a browser.

After `zealakit plugin install`, the host can run a stage command. Add the request on the same line:

```text
/zlk-analyze Write the product facts for a todo app
```

The command list and the Claude and Codex names are in [Work with an AI agent](../agents/agents.en-US.md).

### With the CLI

Start in an empty working directory.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

Checked result: exit `0`, a preview titled `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` marked auto, and the line `No files were written.` The preview directory stays empty.

`create` has no `--cwd` option. Run it from the working directory that should receive the project.

Apply the same plan only when you want files on disk:

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

That writes `~/zealakit-preview/contact-preview/`, including `zealakit.json`, source files, and agent skill files. It skips package installation and the first git commit when you pass `--no-install` and `--no-git`. Inspect success with:

```bash
zealakit check ~/zealakit-preview/contact-preview
```

Recovery:

| What you see | What to do |
| --- | --- |
| `unknown option '--cwd'` on `create` | `cd` into the working directory and run `create` again |
| Preview says the destination is not empty | Choose a new project name, or pass `--force` only after you inspect the directory |
| `zealakit` is not found | Run `npm install --global zealakit`, then open a new terminal |
| `zealakit --version` prints `1.0.0-beta.12` | Public npm still installs that release. `setup` pack choice, `plugin install`, and `recipe resolve` need `1.0.0-beta.13` |

Next: [follow one feature](../feature/feature.en-US.md).
