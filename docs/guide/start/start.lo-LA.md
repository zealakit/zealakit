# ເລີ່ມຕົ້ນກັບ Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [ຄູ່ມືຜູ້ໃຊ້](../README.md)

Zealakit ສ້າງໂຄງການຈາກ template ແລະ ຊຸດ recipe. ຕິດຕັ້ງມັນກ່ອນ. ຈາກນັ້ນໃຊ້ກັບ AI coding agent, ຫຼື ແລ່ນຄຳສັ່ງດຽວກັນນັ້ນດ້ວຍຕົນເອງ.

checkout ນີ້ອະທິບາຍ `1.0.0-beta.13`. npm ສາທາລະນະ `zealakit` ຍັງເປັນ `1.0.0-beta.12`. ຫຼັງຕິດຕັ້ງ, `zealakit --version` ສະແດງວ່າທ່ານມີຮຸ່ນໃດ. ຄຳສັ່ງໃນໜ້ານີ້ຕ້ອງການ `1.0.0-beta.13`.

## ຕັດສິນວ່າຈະໃຊ້ຫຼືບໍ່

ໃຊ້ Zealakit ເມື່ອທ່ານຕ້ອງການ scaffold, ຊຸດ recipe ແລະ ການກວດແບບ offline ຊຸດດຽວກັນໃນການແລ່ນ agent ຊ້ຳ. ການແກ້ຄັ້ງດຽວໃນ repository ທີ່ມີຢູ່ແລ້ວສາມາດຢູ່ນອກ Zealakit ເມື່ອ repository ນັ້ນຄວນຄົງຢູ່ໂດຍບໍ່ຖືກ kit ອະທິບາຍ.

| ສ່ວນ | ສິ່ງທີ່ມັນເຮັດ | ວິທີໄດ້ມາ |
| --- | --- | --- |
| CLI `zealakit` | ເບິ່ງລ່ວງໜ້າ ແລະ ສ້າງໂຄງການ, ເພີ່ມ recipe, ກວດໂຄງສ້າງ, ທົບທວນ artifact | `npm install --global zealakit` |
| MCP | ໃຫ້ editor ເອີ້ນເຄື່ອງມືວາງແຜນ ແລະ ກວດຊຸດດຽວກັນຜ່ານ stdio | `zealakit mcp --root .` ຫຼັງຈາກມີ CLI ແລ້ວ |
| skill | ຄຳແນະນຳສັ້ນທີ່ agent ໂຫຼດໄດ້ເພື່ອ scaffold ແລະ ທົບທວນ | ມາພ້ອມໃນ `skills/`; ຕິດຕັ້ງດ້ວຍ `zealakit skill install` |
| plugin ຂອງ host | ໃຫ້ Claude, Codex, DSH, Antigravity ຫຼື Grok ໂຫຼດຄຳສັ່ງ ແລະ MCP server ຂອງ Zealakit | `zealakit plugin install` ຫຼື `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | ສັນຍາຮ່ວມສຳລັບ path, artifact ແລະ satellite | package ໃນ checkout ນີ້; ຍັງບໍ່ໄດ້ເຜີຍແຜ່ໃນ npm |
| Coding pack | template ແລະ recipe | `@zealakit/zlk-pack-coding`, ຕິດຕັ້ງໂດຍ `zealakit setup`, ຍັງບໍ່ໄດ້ເຜີຍແຜ່ |
| UX/UI pack | spec ແບບຂໍ້ຄວາມ ແລະ ການກວດ | `@zealakit/zlk-pack-uxui`, ຕິດຕັ້ງໂດຍ `zealakit setup`, ຍັງບໍ່ໄດ້ເຜີຍແຜ່ |
| Multimedia pack | spec ຮູບພາບ, ວິດີໂອ ແລະ ສຽງ | `@zealakit/zlk-pack-multimedia`, ຕິດຕັ້ງໂດຍ `zealakit setup`, ຍັງບໍ່ໄດ້ເຜີຍແຜ່ |
| 3D pack | spec scene, ໄຟລ໌ສ້າງ model ແລະ ການກວດງົບ | `@zealakit/zlk-pack-3d`, ຕິດຕັ້ງໂດຍ `zealakit setup`, ຍັງບໍ່ໄດ້ເຜີຍແຜ່ |

`npm install --global zealakit` ຕິດຕັ້ງ CLI. ແລ່ນ `zealakit setup` ເພື່ອເລືອກພາສາ, ເບິ່ງ pack ທີ່ຕິດຕັ້ງແລ້ວ, ແລະ ເກັບ, ເພີ່ມ ຫຼື ຖອນ pack. CLI ສາມາດເບິ່ງລ່ວງໜ້າ ແລະ scaffold ໄດ້ເມື່ອ pack ຍັງຂາດ. ຄຳສັ່ງຂອງ pack ຈະຢຸດເມື່ອ pack ນັ້ນຍັງຂາດ. Node.js, pnpm ແລະ toolchain ຂອງແຕ່ລະ ecosystem ຍັງເປັນເຄື່ອງມືພາຍນອກ.

ມະນຸດຍັງເປັນຜູ້ຕັດສິນຄຳສັນຍາຂອງຜະລິດຕະພັນ, ອະນຸມັດຮູບພາບ ຫຼື ວິດີໂອ, ແລະ ອະນຸຍາດການເຜີຍແຜ່.

## ຕິດຕັ້ງ

ທ່ານຕ້ອງການ Node.js 22.12 ຫຼື ໃໝ່ກວ່າ. ກວດ Node.js ດ້ວຍ `node --version`.

```bash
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

## ໄດ້ຜົນທີ່ໃຊ້ໄດ້ຄັ້ງທຳອິດ

### ກັບ AI agent

ເປີດໂຟນເດີສຳລັບໂຄງການໃໝ່ໃນ AI coding agent ຂອງທ່ານ.

ວາງ prompt ນີ້:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

ເມື່ອ agent ສະແດງແຜນ, ອະນຸມັດມັນ ຫຼື ຂໍໃຫ້ແກ້. ເມື່ອ agent ໃຫ້ຄຳສັ່ງເລີ່ມ, ແລ່ນຄຳສັ່ງນັ້ນ. ສຳລັບຕົວຢ່າງນີ້:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` ພິມ URL ໃນເຄື່ອງ. ເປີດ URL ນັ້ນໃນ browser.

ຫຼັງ `zealakit plugin install`, host ສາມາດແລ່ນຄຳສັ່ງ stage. ເພີ່ມຄຳຂໍໃນແຖວດຽວກັນ:

```text
/zlk-analyze Write the product facts for a todo app
```

ລາຍການຄຳສັ່ງ ແລະ ຊື່ທີ່ໃຊ້ໃນ Claude ແລະ Codex ຢູ່ໃນ [ເຮັດວຽກກັບ AI agent](../agents/agents.lo-LA.md).

### ກັບ CLI

ເລີ່ມໃນໂຟນເດີເຮັດວຽກທີ່ວ່າງ.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

ຜົນທີ່ກວດແລ້ວ: exit `0`, ການເບິ່ງລ່ວງໜ້າທີ່ມີຫົວຂໍ້ `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` ຖືກໝາຍວ່າ auto, ແລະ ແຖວ `No files were written.` ໂຟນເດີເບິ່ງລ່ວງໜ້າຍັງວ່າງ.

`create` ບໍ່ມີຕົວເລືອກ `--cwd`. ແລ່ນມັນຈາກໂຟນເດີເຮັດວຽກທີ່ຄວນໄດ້ຮັບໂຄງການ.

ນຳແຜນດຽວກັນໄປໃຊ້ສະເພາະເມື່ອທ່ານຕ້ອງການໄຟລ໌ເທິງດິສກ໌:

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

ຄຳສັ່ງນັ້ນຂຽນ `~/zealakit-preview/contact-preview/`, ລວມ `zealakit.json`, ໄຟລ໌ຕົ້ນສະບັບ ແລະ ໄຟລ໌ skill ຂອງ agent. ມັນຂ້າມການຕິດຕັ້ງ package ແລະ git commit ຄັ້ງທຳອິດເມື່ອທ່ານສົ່ງ `--no-install` ແລະ `--no-git`. ກວດຄວາມສຳເລັດດ້ວຍ:

```bash
zealakit check ~/zealakit-preview/contact-preview
```

ການແກ້ໄຂ:

| ສິ່ງທີ່ທ່ານເຫັນ | ສິ່ງທີ່ຕ້ອງເຮັດ |
| --- | --- |
| `unknown option '--cwd'` ເມື່ອແລ່ນ `create` | `cd` ເຂົ້າໂຟນເດີເຮັດວຽກ ແລ້ວແລ່ນ `create` ອີກ |
| ການເບິ່ງລ່ວງໜ້າບອກວ່າປາຍທາງບໍ່ວ່າງ | ເລືອກຊື່ໂຄງການໃໝ່, ຫຼື ສົ່ງ `--force` ຫຼັງຈາກທ່ານໄດ້ເບິ່ງໂຟນເດີແລ້ວເທົ່ານັ້ນ |
| ບໍ່ພົບຄຳສັ່ງ `zealakit` | ແລ່ນ `npm install --global zealakit`, ແລ້ວເປີດ terminal ໃໝ່ |
| `zealakit --version` ພິມ `1.0.0-beta.12` | npm ສາທາລະນະຍັງຕິດຕັ້ງຮຸ່ນນັ້ນ. ການເລືອກ pack ດ້ວຍ `setup`, `plugin install` ແລະ `recipe resolve` ຕ້ອງການ `1.0.0-beta.13` |

ຕໍ່ໄປ: [ຕິດຕາມ feature ໜຶ່ງ](../feature/feature.lo-LA.md).
