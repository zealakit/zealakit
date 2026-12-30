# Start with Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [User guides](../README.md)

Zealakit gives a coding agent a project layout it can repeat: a template, selected recipes, and checks. It does not choose the product, approve creative files, or publish a release.

This checkout is `1.0.0-beta.13` and is unpublished. The public npm package is `1.0.0-beta.12`. `npm install --global zealakit` and `npx zealakit` install that published release. Commands on this page were checked against the local `1.0.0-beta.13` build. Do not assume `latest` includes them.

## Decide whether to use it

Use Zealakit when you want the same scaffold, recipe set, and offline checks across repeated agent runs. Skip it when you only need a one-off edit in an existing repository that you do not want Zealakit to describe.

| Piece | What it does | How you get it |
| --- | --- | --- |
| CLI `zealakit` | Preview and create projects, add recipes, check structure, review artifacts | Build this checkout, or install the published npm release |
| MCP | Lets an editor call the same planning and check tools over stdio | `zealakit mcp --root .` after the CLI is available |
| Skills | Short instructions an agent can load for scaffolding and review | Bundled under `skills/`; install with `zealakit skill install` |
| Host plugin | Lets Claude, Codex, DSH, Antigravity, or Grok load the Zealakit skill and MCP server | `zealakit plugin install` or `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Shared contracts for paths, artifacts, and satellites | Workspace package in this checkout; unpublished on npm |
| Coding pack | Templates and recipes | `@zealakit/zlk-pack-coding`, installed by `zealakit setup`, unpublished |
| UX/UI pack | Text-only specs and audits | `@zealakit/zlk-pack-uxui`, installed by `zealakit setup`, unpublished |
| Multimedia pack | Image, video, and audio specs | `@zealakit/zlk-pack-multimedia`, installed by `zealakit setup`, unpublished |
| 3D pack | Scene and budget audits | `@zealakit/zlk-pack-3d`, installed by `zealakit setup`, unpublished |

`npm install --global zealakit` installs the CLI. Run `zealakit setup` to choose a language, review the packs already installed, and keep, add, or remove packs. The CLI can preview and scaffold when a pack is missing. A pack command stops when that pack is missing. Node.js, pnpm, and any ecosystem toolchain stay external.

A human still decides the product promise, approves a screenshot or video, and authorizes publication.

## Get the first useful result

Start in an empty working directory, not inside the Zealakit checkout. These commands use the checkout only as the CLI location. Replace `/path/to/zealakit` with that checkout.

Prerequisites: Node.js 22.12 or newer, and a built CLI:

```bash
cd /path/to/zealakit
pnpm install
pnpm build
node dist/index.js --version
```

`--version` on this checkout prints `1.0.0-beta.13`.

Create a disposable preview directory and resolve a project without writing files:

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
node /path/to/zealakit/dist/index.js create contact-preview -t vite-react --dry-run
```

Checked result: exit `0`, a preview titled `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` marked auto, and the line `No files were written.` The preview directory stays empty.

`create` has no `--cwd` option. Run it from the working directory that should receive the project.

Apply the same plan only when you want files on disk:

```bash
node /path/to/zealakit/dist/index.js create contact-preview -t vite-react -y --no-install --no-git
```

That writes `~/zealakit-preview/contact-preview/`, including `zealakit.json`, source files, and agent skill files. It does not install packages or create a git commit when you pass `--no-install` and `--no-git`. Inspect success with:

```bash
node /path/to/zealakit/dist/index.js check ~/zealakit-preview/contact-preview
```

Recovery:

| What you see | What to do |
| --- | --- |
| `unknown option '--cwd'` on `create` | `cd` into the working directory and run `create` again |
| Preview says the destination is not empty | Choose a new project name, or pass `--force` only after you inspect the directory |
| `node dist/index.js` is missing | Run `pnpm build` in the Zealakit checkout |
| Published `zealakit` rejects `recipe resolve` | You are on `1.0.0-beta.12`. Use this checkout's `dist/index.js` for beta.13 commands |

Next: [follow one feature](../feature/feature.en-US.md).
