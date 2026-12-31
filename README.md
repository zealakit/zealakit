# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/start/start.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/start/start.vi-VN.md)

Zealakit creates a project from a template and a set of recipes. Install it first. Then use it with an AI coding agent, or run the same commands yourself.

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

## Quick start with AI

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

If your editor can run an MCP server, connect Zealakit there as well:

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

You still decide the product, approve the plan, and review any screenshot or video.

## Use manually

Run the CLI yourself from the folder that should receive the project:

```bash
zealakit create my-app -t vite-react --dry-run
```

`vite-react` is a React web app starter. A successful preview ends with `No files were written.`

`create` uses the current directory. It has no `--cwd` option.

Write the project when the preview looks right:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
cd my-app
pnpm install
pnpm dev
```

`--no-install` and `--no-git` skip package installation and the first git commit, so you run `pnpm install` yourself.

Check the project from inside `my-app`:

```bash
zealakit check
```

A passing check reports the template and recipe count. If `node_modules` is missing, the check tells you to run `pnpm install`.

## License

The CLI, schemas, and bundled skills are [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). Templates and recipes are [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). See [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
