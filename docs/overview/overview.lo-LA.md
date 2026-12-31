# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**ການສ້າງໂຄງການ ແລະ ການກວດສຳລັບ AI coding agent.**

Zealakit ໃຫ້ agent ໜຶ່ງ template, recipe ທີ່ເລືອກ, ແລະ ຂັ້ນຕໍ່ໄປສັ້ນໆ. agent ເບິ່ງການປ່ຽນລ່ວງໜ້າ, ລໍການອະນຸມັດຂອງທ່ານ, ຂຽນໄຟລ໌, ແລ້ວກວດຜົນ. ທ່ານກໍແລ່ນຄຳສັ່ງດຽວກັນນັ້ນເອງໄດ້.

ໃຊ້ Zealakit ເມື່ອທ່ານຕ້ອງການ scaffold, ຊຸດ recipe ແລະ ການກວດແບບ offline ຊຸດດຽວກັນໃນການແລ່ນ agent ຊ້ຳ. ການແກ້ຄັ້ງດຽວໃນ repository ທີ່ມີຢູ່ແລ້ວສາມາດຢູ່ນອກ Zealakit ເມື່ອ repository ນັ້ນຄວນຄົງຢູ່ໂດຍບໍ່ຖືກ kit ອະທິບາຍ.

catalog ມີ 31 template ແລະ 96 recipe ໃນ `node`, `go`, `python`, `rust` ແລະ `godot`.

`zealakit --version` → `1.0.0-beta.13`

[ຄູ່ມືທັງໝົດ](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) · [ເຮັດວຽກກັບ AI agent](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.lo-LA.md) · [ຂໍ້ກຳນົດທາງເທັກນິກ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md)

## Install

ທ່ານຕ້ອງການ Node.js 22.12 ຫຼື ໃໝ່ກວ່າ. ກວດ Node.js ດ້ວຍ `node --version`. ຕົວຢ່າງຕ້ອງໃຊ້ [pnpm](https://pnpm.io/installation).

```bash
pnpm --version
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` ຖາມພາສາ ແລະ ສະແດງ pack ທີ່ຕິດຕັ້ງແລ້ວ. ເລືອກ pack ທີ່ຈະເກັບ. Setup ຕິດຕັ້ງ pack ທີ່ທ່ານເພີ່ມ ແລະ ຖອນ pack ທີ່ທ່ານຍົກເລີກ. ທ່ານເລືອກໄດ້ຫຼາຍກວ່າໜຶ່ງ pack. ແລ່ນ `zealakit setup` ອີກຄັ້ງເພື່ອປ່ຽນ pack ທີ່ຕິດຕັ້ງ.

Claude, Codex, DSH, Antigravity ແລະ Grok ໃຊ້ plugin. ຕິດຕັ້ງໃຫ້ host ໜຶ່ງ, ຫຼື ຕິດຕັ້ງທຸກ host ທີ່ກວດພົບ:

```bash
zealakit plugin install claude
zealakit plugin install
```

ສຳລັບ agent ທີ່ບໍ່ຢູ່ໃນລາຍການນັ້ນ, ຕິດຕັ້ງ skill ໃນໂຟນເດີໂຄງການ:

```bash
zealakit skill install
```

## Quick start

ເປີດໂຟນເດີໂຄງການໃນ agent.

ວາງ prompt ນີ້:

```text
Use zealakit to build a Vite React todo app in ./my-app with pnpm.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

prompt ເພີ່ມຢູ່ໃນ[ຕົວຢ່າງ Prompt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.lo-LA.md).

ເມື່ອ agent ສະແດງແຜນ, ອະນຸມັດມັນ ຫຼື ຂໍໃຫ້ແກ້. ເມື່ອ agent ໃຫ້ຄຳສັ່ງເລີ່ມ, ແລ່ນຄຳສັ່ງນັ້ນ. ສຳລັບຕົວຢ່າງນີ້:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` ພິມ URL local. ເປີດ URL ນັ້ນໃນ browser.

## Use as AI plugin

ຫຼັງ `zealakit plugin install`, Claude, Codex, DSH, Antigravity ແລະ Grok ສາມາດແລ່ນຄຳສັ່ງ stage `/zlk-*`. ເພີ່ມຄຳຂໍໃນແຖວດຽວກັນ. ທ່ານເລີ່ມດ້ວຍ:

```text
/zlk-analyze Write the product facts for a todo app
```

| ຄຳສັ່ງ | agent ເຮັດຫຍັງ |
| --- | --- |
| `/zlk-analyze` | ຂຽນການຄົ້ນພົບ ແລະ ການວິເຄາະທຸລະກິດໄວ້ໃຕ້ `docs/product/` |
| `/zlk-plan` | ຂຽນແຜນແບບແບ່ງໄລຍະ ແລະ ຢຸດເພື່ອລໍການອະນຸມັດຂອງທ່ານ |
| `/zlk-uxui` | ຂຽນ spec UX/UI ແບບຂໍ້ຄວາມ. ຕ້ອງການ `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | ເບິ່ງການປ່ຽນ code ລ່ວງໜ້າ, ລໍການອະນຸມັດ, ແລ້ວຂຽນ ແລະ ກວດ. agent ຖາມກ່ອນໃຊ້ `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | ກຽມ spec ຮູບພາບ ແລະ ແຜນ asset. ຕ້ອງການ `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | ກຽມ storyboard ວິດີໂອ. ຕ້ອງການ `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | ກຽມ cue sheet ສຽງ. ຕ້ອງການ `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | ສ້າງ model 3D ຈາກການວິເຄາະ ແລະ ແຜນທີ່ອະນຸມັດແລ້ວ. ໃຊ້ plugin, skill ຫຼື ເຄື່ອງມື 3D ທີ່ມີຢູ່ແລ້ວເມື່ອມີ. ແນະນຳ Sculta ສະເພາະເມື່ອບໍ່ມີອັນໃດ |
| `/zlk-review` | ຂຽນລາຍງານການທົບທວນ |
| `/zlk-workflow` | ແລ່ນ stage ທີ່ເລືອກຈາກການວິເຄາະຮ່ວມອັນດຽວ |

> ໝາຍເຫດສຳລັບ Claude ແລະ Codex: Claude ໃຊ້ `/zealakit:analyze` ແລະ ຍັງເກັບຊື່ເກົ່າ `/zealakit:zlk-analyze`. Codex ໃຊ້ `$zlk-analyze` ແລະ `$analyze`. ຖ້າ Codex ໃຊ້ຊື່ plugin, ໃຫ້ພິມ `$zealakit:zlk-analyze` ຫຼື `$zealakit:analyze`. ຖ້າຄຳສັ່ງຂາດ, ເປີດ session agent ໃໝ່.

## With the CLI

ເລີ່ມໃນໂຟນເດີເຮັດວຽກທີ່ວ່າງ.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create my-app -t vite-react --dry-run
```

ຜົນທີ່ກວດແລ້ວ: exit `0`, ການເບິ່ງລ່ວງໜ້າທີ່ມີຫົວຂໍ້ `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` ຖືກໝາຍວ່າ auto, ແລະ ແຖວ `No files were written.` ໂຟນເດີເບິ່ງລ່ວງໜ້າຍັງວ່າງ.

`create` ບໍ່ມີຕົວເລືອກ `--cwd`. ແລ່ນມັນຈາກໂຟນເດີເຮັດວຽກທີ່ຄວນໄດ້ຮັບໂຄງການ.

ນຳແຜນດຽວກັນໄປໃຊ້ສະເພາະເມື່ອທ່ານຕ້ອງການໄຟລ໌ເທິງດິສກ໌:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
```

ຄຳສັ່ງນັ້ນຂຽນ `~/zealakit-preview/my-app/`, ລວມ `zealakit.json`, ໄຟລ໌ຕົ້ນສະບັບ ແລະ ໄຟລ໌ skill ຂອງ agent. ມັນຂ້າມການຕິດຕັ້ງ package ແລະ git commit ຄັ້ງທຳອິດເມື່ອທ່ານສົ່ງ `--no-install` ແລະ `--no-git`. ກວດຄວາມສຳເລັດດ້ວຍ:

```bash
cd ~/zealakit-preview/my-app
pnpm install
zealakit check
pnpm dev
```

ການແກ້ໄຂ:

| ສິ່ງທີ່ທ່ານເຫັນ | ສິ່ງທີ່ຕ້ອງເຮັດ |
| --- | --- |
| `unknown option '--cwd'` ເມື່ອແລ່ນ `create` | `cd` ເຂົ້າໂຟນເດີເຮັດວຽກ ແລ້ວແລ່ນ `create` ອີກ |
| ການເບິ່ງລ່ວງໜ້າບອກວ່າປາຍທາງບໍ່ວ່າງ | ເລືອກຊື່ໂຄງການໃໝ່, ຫຼື ສົ່ງ `--force` ຫຼັງຈາກທ່ານໄດ້ເບິ່ງໂຟນເດີແລ້ວເທົ່ານັ້ນ |
| ບໍ່ພົບຄຳສັ່ງ `zealakit` | ແລ່ນ `npm install --global zealakit`, ແລ້ວເປີດ terminal ໃໝ່ |

ຕໍ່ໄປ: [ຕິດຕາມ feature ໜຶ່ງ](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.lo-LA.md).

## Agent support

| ພື້ນຜິວ | agent ໄດ້ຫຍັງ |
| --- | --- |
| plugin ຕາມ host | Claude, DSH, Antigravity ແລະ Grok ໂຫຼດຄຳສັ່ງ `/zlk-*`. Codex ໂຫຼດ stage ດຽວກັນນັ້ນເປັນ skill. DSH ຍັງໂຫຼດ MCP client. |
| Skill | `.agents/skills/zealakit/` ບອກ agent ໃຫ້ preview, ລໍການອະນຸມັດ, ແລະ check. |
| MCP | `mcp --root .` ເປີດ 17 tool ພາຍໃນໂຟນເດີນັ້ນ. |
| CLI | ຄຳສັ່ງດຽວກັນ, ພ້ອມ JSON output ສຳລັບຂັ້ນຕໍ່ໄປ. |

plugin ເອີ້ນ CLI local. ມັນບໍ່ຫໍ່ template, recipe ຫຼື binary ຂອງ Zealakit. ທ່ານຍັງອະນຸມັດແຜນ, screenshot ແລະ ວິດີໂອ.

### SDK & Packs

| ສ່ວນ                 | ສິ່ງທີ່ມັນເຮັດ                                 | ວິທີໄດ້ມາ                          |
| ------------------- | ---------------------------------------- | ------------------------------- |
| SDK `@zealakit/zlk-sdk` | ສັນຍາຮ່ວມສຳລັບ path, artifact ແລະ satellite | `pnpm add @zealakit/zlk-sdk`        |
| Coding pack         | template ແລະ recipe                      | `zealakit setup` → `coding`     |
| UX/UI pack          | spec ແບບຂໍ້ຄວາມ ແລະ ການກວດ                 | `zealakit setup` → `uxui`       |
| Multimedia pack     | spec ຮູບພາບ, ວິດີໂອ ແລະ ສຽງ                 | `zealakit setup` → `multimedia` |
| 3D pack             | spec scene, ໄຟລ໌ສ້າງ model ແລະ ການກວດງົບ    | `zealakit setup` → `3d`         |

CLI ສາມາດເບິ່ງລ່ວງໜ້າ ແລະ scaffold ໄດ້ເມື່ອ pack ຍັງຂາດ. ຄຳສັ່ງຂອງ pack ຈະຢຸດເມື່ອ pack ນັ້ນຍັງຂາດ. Node.js, pnpm ແລະ toolchain ຂອງແຕ່ລະ ecosystem ຍັງເປັນເຄື່ອງມືພາຍນອກ.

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

| ຄຳສັ່ງ                 | ສິ່ງທີ່ຄຳສັ່ງເຮັດ                             |
| -------------------- | -------------------------------------- |
| `create`             | ເບິ່ງລ່ວງໜ້າ ຫຼື ຂຽນໂຄງການຈາກ template       |
| `add`                | ເບິ່ງລ່ວງໜ້າ ຫຼື ນຳໃຊ້ recipe                 |
| `recipe resolve`     | ຊອກ recipe ທີ່ເຂົ້າກັນໄດ້ສຳລັບ intent         |
| `check`              | ກວດໂຄງສ້າງໂຄງການ, skill ແລະ ກົດ env      |
| `setup`              | ສະແດງ pack ທີ່ຕິດຕັ້ງແລ້ວ, ແລ້ວເພີ່ມ ຫຼື ຖອນ pack |
| `plugin install`     | ຕິດຕັ້ງ plugin ຕາມ host                   |
| `skill install`      | ຂຽນ router skill ເຂົ້າໂຄງການ             |
| `mcp`                | ເລີ່ມ MCP server ທີ່ຈຳກັດໃນ root            |
| `review`             | ກວດ ແລະ ບັນທຶກ deliverable ຂອງ feature   |
| `workflow --summary` | ພິມສະຖານະ feature ແລະ ການກະທຳຕໍ່ໄປ        |

flag ເຕັມຢູ່ໃນ[ເອກະສານອ້າງອີງ CLI](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md). template ແລະ recipe ຢູ່ໃນ[template ແລະ recipe](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md).

## Configuration

ໂຄງການທີ່ສ້າງແລ້ວບັນທຶກ `schemaVersion`, `kitVersion`, `ecosystem`, `template`, `recipes`, `requestedRecipes` ແລະ `createdAt` ໃນ `zealakit.json`. `--no-manifest` ຂ້າມໄຟລ໌ນັ້ນ. ຄ່າເລີ່ມຕົ້ນຂອງ CLI ອ່ານຈາກ `config.json` ຂອງຜູ້ໃຊ້, `./zealakit.config.json`, ຫຼື `--config <file>`. ໄຟລ໌ຜູ້ໃຊ້ຢູ່ໃນ `$ZEALAKIT_CONFIG_DIR`, ຖ້າບໍ່ດັ່ງນັ້ນ `$XDG_CONFIG_HOME/zealakit`, ຖ້າບໍ່ດັ່ງນັ້ນ `~/.config/zealakit`.

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| ລະຫັດ | ຄວາມໝາຍ                                              |
| ---- | ---------------------------------------------------- |
| `0`  | ສຳເລັດ, ຫຼື prompt ໂຕ້ຕອບຖືກຍົກເລີກ                         |
| `1`  | ຂໍ້ຜິດພາດພາຍໃນທີ່ບໍ່ຄາດຄິດ                                   |
| `2`  | ການໃຊ້ບໍ່ຖືກຕ້ອງ                                          |
| `3`  | ການກວດຄວາມຖືກຕ້ອງ, ຄວາມເຂົ້າກັນ, ຄວາມປອດໄພ, ຫຼື check ລົ້ມເຫຼວ |

## License

CLI, schema ແລະ skill ທີ່ມາພ້ອມໃຊ້ [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). template ແລະ recipe ໃຊ້ [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). ເບິ່ງ [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
