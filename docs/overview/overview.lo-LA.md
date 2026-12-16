# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**ເຄື່ອງມືສ້າງໂຄງຮ່າງໂປຣເຈັກຫຼາຍພາສາທີ່ກະທັດຮັດ ແລະ ຂອບເຂດສະຖາປັດຕະຍະກຳສຳລັບ AI agents ແລະ ນັກພັດທະນາ.**

ເລືອກ template, ເພີ່ມສະເພາະສິ່ງທີ່ທ່ານຕ້ອງການ, ແລະ ຮັບ repository ທີ່ແຍກອິດສະຫຼະພ້ອມ dependencies, scripts, ແລະ ກົດລະບຽບທີ່ຊັດເຈນ — ບໍ່ມີ daemon ແລ່ນພື້ນຫຼັງ, ບໍ່ມີ workspace manifest ເກີນຄວາມຈຳເປັນ, ແລະ ບໍ່ຂັດແຍ່ງກັບເຄື່ອງມື AI ທີ່ມີຢູ່ຂອງທ່ານ.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **ຂໍ້ຄວນລະວັງສຳຄັນ** Zealakit ເປັນເຄື່ອງມືຊ່ວຍສ້າງໂຄງຮ່າງ ແລະ ຂອບເຂດສະຖາປັດຕະຍະກຳ ເຊິ່ງຜົນລັບທີ່ AI ສ້າງຂຶ້ນຍັງຂຶ້ນກັບໂມເດວ AI ແລະ ລະດັບການຄິດວິເຄາະທີ່ໃຊ້ເປັນຫຼັກ. ການກວດສອບ ແລະ ຢືນຢັນໂດຍມະນຸດຍັງຄົງຈຳເປັນກ່ອນທີ່ຈະນຳໃຊ້ ຫຼື ປ່ອຍໂຄດ, ການຕັດສິນໃຈດ້ານສະຖາປັດຕະຍະກຳ ຫຼື dependencies; ທິມຄວນປະເມີນກ່ອນວ່າໂຄງສ້າງໂຟນເດີ ແລະ ຂໍ້ກຳນົດຂອງ Zealakit ເໝາະສົມກັບ codebase ແລະ ມາດຕະຖານວິສະວະກຳທີ່ມີຢູ່ແລ້ວຫຼືບໍ່.

---

## Install

```bash
npm install --global zealakit@beta
```

ຫຼື ແລ່ນທັນທີໂດຍບໍ່ຕ້ອງຕິດຕັ້ງແບບ global:

```bash
npx zealakit@beta create
```

ຕ້ອງການ **Node.js 22.12+** (ເບິ່ງ [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) ສຳລັບເຄື່ອງມື Go, Python ແລະ Rust).

---

## Quick start

### With your AI coding assistant

1. ຕິດຕັ້ງແບບ global (`npm install --global zealakit@beta`) ຫຼື ເຊື່ອມຕໍ່ MCP (`zealakit mcp --root .`).
2. ອະທິບາຍສິ່ງທີ່ທ່ານຕ້ອງການດ້ວຍພາສາທຳມະຊາດ:

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

ເບິ່ງ [ຕົວຢ່າງ Prompt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.lo-LA.md) ສຳລັບ prompt ແບບກັອບປີ້ໃຊ້ໄດ້ທັນທີສຳລັບ SPA, full-stack, monorepo, desktop (Tauri v2), backend API, Python AI/ຂໍ້ມູນ ແລະ Rust CLI.

### With the CLI

```bash
zealakit create                              # ຕັ້ງຄ່າແບບໂຕ້ຕອບ
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # ເບິ່ງຕົວຢ່າງກ່ອນນຳໃຊ້
zealakit check                               # ກວດສອບໂຄງສ້າງ, skills, i18n ແລະ .env
```

ຫຼັງຈາກສ້າງໂຄງຮ່າງແລ້ວ, ເປີດແອັບຂອງທ່ານເອງພາຍໃນ `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **ຊັກຖາມໃຫ້ຊັດເຈນ (`grill-me`):** ເມື່ອ prompt ຍັງບໍ່ຊັດເຈນ, agent ຈະຖາມ 3–4 ຄຳຖາມສັ້ນໆແບບເລືອກຕອບ (ລວມທັງການເລືອກ UI kit ໂດຍຄ່າເລີ່ມຕົ້ນແມ່ນ **Zealakit Headless `@zealakit/*`**) ແທນທີ່ຈະເດົາເອົາເອງ.
2. **ອະນຸມັດແບບ (`system-design`):** ກ່ອນສ້າງໄຟລ໌, agent ຈະສະແດງຕາຕະລາງ **System Design & Tech Stack** ແບບກະທັດຮັດ ແລະ ລໍຖ້າການຢືນຢັນຂັ້ນຕອນດຽວຈາກທ່ານ.
3. **ສ້າງຢ່າງສະອາດ:** ໂປຣເຈັກຖືກສ້າງໃນໂຟນເດີ `<project-name>/` ສະເພາະ (ພ້ອມ `pnpm`, ຄ່າ `.env` ທີ່ໃຊ້ງານໄດ້, `.env.example` ທີ່ມີແຕ່ key, i18n/layouts ທີ່ຕໍ່ໄວ້ແລ້ວ, ແລະ `.agents/skills/*` ແຍກຕາມ workspace). ໂປຣເຈັກອື່ນໃນ chat ດຽວກັນຈະຖືກແຍກອອກຈາກກັນ.
4. **ກວດສອບແບບ static:** ກ່ອນຈົບວຽກ, agent ຈະແລ່ນ `zealakit check`, ກວດ `.agents/skills/*`, ແລະ ແລ່ນ `oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, ແລະ `build` — ໂດຍປ່ອຍໃຫ້ທ່ານເປັນຜູ້ເປີດ ແລະ ທົດສອບແອັບຈິງດ້ວຍຕົນເອງ.

---

## Commands

ຄຳສັ່ງ CLI ຫຼັກ (ເບິ່ງ flags ເຕັມ, stacks, ຄຳສັ່ງ Lighthouse `skill`/`tools` ແລະ ຕົວຢ່າງໄດ້ທີ່ [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) ແລະ [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md)):

- `zealakit create [name]` — ສ້າງ repo ດ່ຽວ ຫຼື `--stack` (`monorepo` / `polyrepo`), ຮອງຮັບ `--dry-run` ແລະ `--json`
- `zealakit add <recipes...>` — ເພີ່ມ recipes ໃໝ່ເຂົ້າໃນໂປຣເຈັກທີ່ມີຢູ່ຢ່າງປອດໄພ
- `zealakit check` / `doctor` / `outdated` — ກວດສອບໂຄງສ້າງ, skills, `.env`, dependencies ແລະ toolchains
- `zealakit skill` / `tools` / `info` — ຈັດການ skills, ເຄື່ອງມືພາຍນອກ Lighthouse ແລະ metadata ຂອງ registry

---

## Configuration

ທຸກໆໂປຣເຈັກທີ່ສ້າງຂຶ້ນຈະບັນທຶກ `kitVersion`, `template`, `recipes` ແລະ `createdAt` ໄວ້ໃນ `zealakit.json` (ໂດຍ `$schema` ຊີ້ໄປທີ່ `./node_modules/zealakit/schema/zealakit.schema.json` ເມື່ອຕິດຕັ້ງໃນເຄື່ອງ, ຫຼື URL ຕາມ `kitVersion`). ຄ່າເລີ່ມຕົ້ນ (`pm`, `git`, `install`) ໂຫຼດຈາກ `~/.config/zealakit/config.json`, `./zealakit.config.json` ຫຼື `--config <file>` — ເບິ່ງ [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md), [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) ແລະ [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md).

---

## Exit codes

`0` = ສຳເລັດ / ຍົກເລີກ · `1` = ຂໍ້ຜິດພາດພາຍໃນ · `2` = ການນຳໃຊ້ບໍ່ຖືກຕ້ອງ · `3` = ການກວດສອບຫຼື `zealakit check` ບໍ່ຜ່ານ. ເບິ່ງ [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) ແລະ [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md).

---

## Limitations & sizing guidance

- **ບໍ່ແມ່ນເຄື່ອງມືສ້າງແອັບອັດຕະໂນມັດໃນຄຳສັ່ງດຽວ:** Zealakit ສະໜອງໂຄງສ້າງທີ່ສະອາດ, ການເຊື່ອມຕໍ່ເບື້ອງຕົ້ນ ແລະ ກົດລະບຽບກວດສອບ, ແຕ່ຄຸນນະພາບຜົນລັບຂຶ້ນກັບບໍລິບົດທຸລະກິດທີ່ທ່ານໃຫ້ — ແລະ ຄຳຕອບຂອງ AI ອາດປ່ຽນແປງຕາມ model ແລະ ລະດັບການຄິດ.
- **ອະທິບາຍທຸລະກິດ ແລະ ຂະໜາດຕົວຈິງ:** ລະບຸຂັ້ນຕອນທຸລະກິດຈິງພ້ອມຂະໜາດປັດຈຸບັນ ແລະ ອະນາຄົດ (prototype/ເຄື່ອງມືພາຍໃນ ທຽບກັບ ລະບົບຜູ້ໃຊ້ຫຼາຍຄົນພ້ອມກັນ). ບໍລິບົດທີ່ຊັດເຈນຊ່ວຍປ້ອງກັນທັງ **over-engineering** (ຄວາມຊັບຊ້ອນ ແລະ ຄ່າໃຊ້ຈ່າຍເກີນຈຳເປັນ) ແລະ **under-sizing** (ຂະຫຍາຍຕໍ່ຍາກໃນພາຍຫຼັງ).

---

## FAQs

**Zealakit ຕິດຕັ້ງ dependencies ຫຼື ເປີດແອັບອັດຕະໂນມັດບໍ?** ໃນໂໝດໂຕ້ຕອບຈະຖາມກ່ອນຕິດຕັ້ງ; ເມື່ອໃຊ້ `-y` ຫຼື `--json` ຈະຂ້າມການຕິດຕັ້ງເວັ້ນເສຍແຕ່ສົ່ງ `--install`. Agent ຈະກວດສອບ static/build ແລະ ສົ່ງຄຳສັ່ງເປີດແອັບ (`pnpm dev` ໆລໆ) ໃຫ້ທ່ານເປີດເອງ.

**Zealakit ຜູກມັດ runtime ຫຼື ຂຽນທັບກົດຂອງ editor ບໍ?** ບໍ່. ໂປຣເຈັກທີ່ສ້າງຂຶ້ນບໍ່ມີການເພິ່ງພາ runtime ຂອງ Zealakit, ແລະ Zealakit ບໍ່ເຄີຍແກ້ໄຂ `.claude/`, `.cursor/rules/` ຫຼື ການຕັ້ງຄ່າເຄື່ອງມື AI ອື່ນໆ.

**ສາມາດເລືອກ linter, state library ຫຼື UI kit ຫຼາຍອັນພ້ອມກັນໄດ້ບໍ?** ໝວດໝູ່ທີ່ຂັດແຍ່ງກັນເລືອກໄດ້ອັນດຽວ (`oxc`, `biome`, `eslint`; UI kits; state libraries). ສ່ວນ recipes ທີ່ບໍ່ຂັດແຍ່ງກັນ (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) ສາມາດໃຊ້ຮ່ວມກັນໄດ້ອິດສະຫຼະ.

**Zealakit ຮອງຮັບ monorepo ແລະ ຫຼາຍພາສາບໍ?** ຮອງຮັບ — ໃຊ້ `--stack web=next,api=hono` (`monorepo` ຄ່າເລີ່ມຕົ້ນໃຊ້ `pnpm` workspaces ພ້ອມຕົວເລືອກ `--turbo`, ຫຼື `--mode polyrepo` ສຳລັບ repo Node/Go/Python/Rust ແຍກກັນ).

---

## License

- **Core CLI, scaffolder, schemas & `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (ເບິ່ງ [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)) — ໃຊ້ງານເຊີງພານິດ ແລະ ຊຸມຊົນໄດ້ໂດຍເສລີ ພ້ອມຂໍ້ກຳນົດການປະກອບສ່ວນພາກ 5, ການອະນຸຍາດສິດທິບັດ ແລະ ການສິ້ນສຸດເມື່ອມີການຟ້ອງຮ້ອງ, ການລະບຸແຫຼ່ງທີ່ມາ/ການແກ້ໄຂ ແລະ ການປົກປ້ອງເຄື່ອງໝາຍການຄ້າ (`zealakit skill install` / `add` ຈະສຳເນົາຄູ່ມື markdown Apache-2.0 ໄປໃສ່ `.agents/skills/`). ການປະກອບສ່ວນຕ້ອງມີການເຊັນ [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md).
- **Starter templates (`templates/`) & recipes (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)) ເພື່ອໃຫ້ໂປຣເຈັກທີ່ສ້າງຂຶ້ນບໍ່ມີພັນທະ `NOTICE` ຂອງ Apache-2.0.

ແຫຼ່ງຂໍ້ມູນ: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
