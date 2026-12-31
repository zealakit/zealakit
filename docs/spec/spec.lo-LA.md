# ຂໍ້ກຳນົດທາງເທັກນິກຂອງ Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout:** `1.0.0-beta.13`. ຜົນທາງທຸລະກິດຢູ່ໃນ [ຂໍ້ກຳນົດທາງທຸລະກິດ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md).

Zealakit ຖືກສ້າງເພື່ອສະໜັບສະໜູນ AI coding agent. agent ອ່ານຂໍ້ມູນໂຄງການ, ເບິ່ງການປ່ຽນແປງລ່ວງໜ້າ, ລໍຖ້າການອະນຸມັດຂອງທ່ານ, ຂຽນໄຟລ໌ ແລະ ກວດຜົນ. CLI, plugin ຂອງ host, skill ແລະ MCP server ແມ່ນວິທີທີ່ agent ນັ້ນເຂົ້າເຖິງ engine ໃນເຄື່ອງດຽວກັນ. ທ່ານຍັງສາມາດແລ່ນ CLI ດ້ວຍຕົນເອງ.

ໜ້ານີ້ອະທິບາຍສິ່ງທີ່ checkout ປັດຈຸບັນເຮັດໄດ້. ການເດີນຜ່ານຢູ່ໃນ [ຕິດຕາມ feature ໜຶ່ງ](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.lo-LA.md). ການສົ່ງຕໍ່ໃຫ້ agent ຢູ່ໃນ [ເຮັດວຽກກັບ AI agent](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.lo-LA.md).

## agent ໄດ້ຮັບການສະໜັບສະໜູນແນວໃດ

| ພື້ນຜິວ | ໃຜໃຊ້ | ສິ່ງທີ່ມັນໃຫ້ agent |
| --- | --- | --- |
| plugin ຂອງ host | Claude, Codex, DSH, Antigravity ຫຼື Grok | ການຕິດຕັ້ງໃນເຄື່ອງທີ່ຊີ້ host ໄປຫາ CLI ແລະ MCP server ຂອງ Zealakit |
| skill | agent ນອກລາຍການ host ນັ້ນ, ຫຼື ໂຄງການທີ່ຕ້ອງການ router skill | ຄຳແນະນຳໃນ `.agents/skills/zealakit/` ສຳລັບການເບິ່ງລ່ວງໜ້າ, ການອະນຸມັດ, create ແລະ check |
| MCP server | editor ທີ່ເອີ້ນ tool ໄດ້ | 17 tool ທີ່ຈຳກັດຢູ່ໃນ root ສຳລັບການວາງແຜນ, ການສ້າງ, ການເພີ່ມ ແລະ ການກວດ |
| CLI | agent ຫຼື ທ່ານ | ຄຳສັ່ງດຽວກັນ, ລວມຜົນອອກ JSON ສຳລັບຂັ້ນຕອນຕໍ່ໄປ |

plugin ບໍ່ຫຸ້ມ template, recipe ຫຼື binary ຂອງ Zealakit. ມັນເອີ້ນຄຳສັ່ງ `zealakit` ໃນເຄື່ອງ. agent ຍັງເບິ່ງການຂຽນລ່ວງໜ້າ, ຂໍການອະນຸມັດ, ແລະ ຢຸດເມື່ອ pack ຂາດ. ທ່ານຍັງອະນຸມັດແຜນ, ຮູບພາບ ແລະ ວິດີໂອ.

## ຕິດຕັ້ງ pack

`npm install --global zealakit` ຕິດຕັ້ງ CLI. `zealakit setup` ຖາມພາສາອັງກິດ ຫຼື ພາສາຫວຽດນາມ, ສະແດງ pack ທີ່ຕິດຕັ້ງແລ້ວ, ແລະ ເກັບ pack ທີ່ທ່ານເລືອກ. ມັນຕິດຕັ້ງ pack ທີ່ເລືອກແລ້ວແຕ່ຍັງຂາດ ແລະ ຖອນ pack ທີ່ຖືກຍົກເລີກຖ້າ pack ນັ້ນຖືກຕິດຕັ້ງໂດຍ setup. id ຂອງ pack ແມ່ນ `coding`, `uxui`, `multimedia` ແລະ `3d`. `zealakit setup --all` ເກັບທຸກ pack. `zealakit setup --packs coding,uxui` ເກັບລາຍການນັ້ນ. `zealakit setup --packs none` ຖອນທຸກ pack ທີ່ setup ຕິດຕັ້ງ.

## ຕິດຕັ້ງ plugin

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` ສະແດງວ່າ host ທີ່ຮອງຮັບແຕ່ລະອັນມີຢູ່ຫຼືບໍ່. `plugin install <host>` ຕິດຕັ້ງ host ໜຶ່ງ. `plugin install` ໂດຍບໍ່ມີ host ຕິດຕັ້ງທຸກ host ທີ່ກວດພົບ. host ທີ່ຮອງຮັບແມ່ນ `claude`, `codex`, `dsh`, `antigravity` ແລະ `grok`. alias `claude-code`, `deepseek` ແລະ `agy` ເລືອກ host ດຽວກັນນັ້ນ.

| Host | plugin ທີ່ຕິດຕັ້ງແລ້ວເຊື່ອມຫຍັງ |
| --- | --- |
| `claude` | MCP server, 10 ຄຳສັ່ງ `/zlk-*`, ແລະ ຄຳສັ່ງດຽວກັນນັ້ນໂດຍບໍ່ມີຄຳນຳໜ້າ `zlk-` |
| `codex` | MCP server, skill Zealakit ສັ້ນ, skill ຄຳສັ່ງ `/zlk-*`, ແລະ skill ຄຳສັ່ງດຽວກັນນັ້ນໂດຍບໍ່ມີຄຳນຳໜ້າ `zlk-` |
| `antigravity` | ການຕັ້ງຄ່າ MCP, skill Zealakit ສັ້ນ, ແລະ skill ຄຳສັ່ງ `/zlk-*` ທີ່ຖືກສຳເນົາເມື່ອຕິດຕັ້ງ |
| `dsh` | MCP client ທີ່ເລີ່ມ `zealakit mcp --root .`, ແລະ 10 ຄຳສັ່ງ `/zlk-*` |
| `grok` | MCP server ແລະ ຄຳສັ່ງ `/zlk-*` ທີ່ຖືກສຳເນົາເມື່ອຕິດຕັ້ງ |

`--dry-run` ພິມແຜນ ແລະ ບໍ່ປ່ຽນຫຍັງ. `--force` ຕິດຕັ້ງ plugin ທີ່ມີຢູ່ແລ້ວຄືນ. `--profile <name>` ເລືອກ profile DSH ໜຶ່ງ. ເມື່ອບໍ່ມີ `--profile`, ການຕິດຕັ້ງ DSH ໃຊ້ທຸກ profile ທີ່ມີຢູ່, ຫຼື `web` ເມື່ອຍັງບໍ່ມີ profile. host ທີ່ບໍ່ຮູ້ຈັກອອກ `2`. ຄຳສັ່ງຂອງ host ທີ່ຂາດ, ຫຼື ການຕິດຕັ້ງ host ທີ່ລົ້ມເຫຼວ, ອອກ `3`.

plugin ຂອງ Claude ແລະ Grok ບໍ່ສົ່ງ skill ຂອງ Zealakit. Codex ແລະ Antigravity ສົ່ງ skill Zealakit ສັ້ນທີ່ບອກ agent ໃຫ້ໃຊ້ CLI ແລະ MCP server ໃນເຄື່ອງ. ການຕິດຕັ້ງ DSH ເປີດໃຊ້ MCP client ນັ້ນ ແລະ ລົງທະບຽນ 10 ຄຳສັ່ງ `/zlk-*`. router skill ເຕັມມາຈາກ `zealakit skill install`. DSH ອ່ານ skill ນັ້ນຈາກໂຟນເດີ `.agents/skills` ຂອງໂຄງການ.

## skill ແລະ MCP ສຳລັບ agent ອື່ນ

ສຳລັບ agent ທີ່ບໍ່ຢູ່ໃນລາຍການ plugin, ຕິດຕັ້ງ router skill ໃນໂຄງການ:

```bash
zealakit skill install
```

ຄຳສັ່ງນັ້ນຂຽນ `.agents/skills/zealakit/SKILL.md`, `reference.md` ແລະ `manifest.json`. skill ບອກ agent ໃຫ້ເບິ່ງລ່ວງໜ້າກ່ອນຂຽນ, ລໍຖ້າທີ່ປະຕູອະນຸມັດ, ແລະ ຫຼີກການຕິດຕັ້ງ pack ທີ່ຂາດ. ໂຄງການທີ່ສ້າງແລ້ວຍັງໄດ້ຮັບ skill ໂຄງສ້າງຂອງມັນເອງ, ເຊັ່ນ `project-structure`, `reactjs` ແລະ `solid` ໃນ `vite-react`. skill ຂອງ scaffold ເຫຼົ່ານັ້ນອະທິບາຍວ່າໄຟລ໌ຢູ່ບ່ອນໃດຫຼັງ `create`. ພວກມັນແຍກຈາກ router skill.

editor ສາມາດເອີ້ນ engine ດຽວກັນຜ່ານ MCP:

```bash
zealakit mcp --root .
```

server ຢູ່ໃນ `--root`. tool ທີ່ຂຽນຕ້ອງການ `planToken` ຈາກການເບິ່ງລ່ວງໜ້າກ່ອນໜ້າ. `create` ແລະ `create_stack` ຍັງຕ້ອງການ `confirm: true`. `--read-only` ປິດ tool ທີ່ຂຽນ. ລາຍລະອຽດຢູ່ໃນ [ຄູ່ມື MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md).

## ຄຳສັ່ງທີ່ agent ຫຼື ທ່ານແລ່ນໄດ້

| ຄຳສັ່ງ | ສິ່ງທີ່ມັນເຮັດ | ສິ່ງທີ່ມັນຂຽນ |
| --- | --- | --- |
| `zealakit create` | ສ້າງໂຄງການຈາກ template | ໄຟລ໌ໂຄງການຫຼັງຈາກທ່ານຢືນຢັນ ຫຼື ສົ່ງ `-y` |
| `zealakit recipe resolve <intent>` | ຊອກ recipe ທີ່ເຂົ້າກັນໄດ້ສຳລັບ intent | ບໍ່ຂຽນຫຍັງ |
| `zealakit add <recipe> --dry-run` | ເບິ່ງການປ່ຽນຂອງ recipe ລ່ວງໜ້າ | ບໍ່ຂຽນຫຍັງ |
| `zealakit review --init-artifacts <id>` | ສ້າງລາຍການ deliverable ເລີ່ມຕົ້ນສຳລັບ feature ໜຶ່ງ | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | ແລ່ນການກວດທີ່ມີໃນຕົວສຳລັບ feature ນັ້ນ | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | ຍອມຮັບການກວດທີ່ຜ່ານສຳລັບໄຟລ໌ປັດຈຸບັນ | evidence ທີ່ຍອມຮັບແລ້ວ ແລະ digest ໃນ inventory |
| `zealakit workflow --summary --feature <id>` | ພິມສະຖານະ ແລະ ການກະທຳຕໍ່ໄປ | ບໍ່ຂຽນຫຍັງ |

`zealakit add <recipe>` ນຳ recipe ທີ່ເບິ່ງລ່ວງໜ້າແລ້ວໄປໃຊ້. `--dry-run` ກັບ `--init-artifacts` ລະບຸ path ເລີ່ມຕົ້ນ ແລະ ບໍ່ຂຽນຫຍັງ. `--summary` ແລະ `--feature` ຕ້ອງໃຊ້ຮ່ວມກັນ. agent ຄວນຕາມ `nextAction` ແລະ ເປີດສະເພາະໄຟລ໌ ຫຼື skill ທີ່ຖືກອ້າງອີງ.

## ບັນທຶກຂໍ້ມູນຜະລິດຕະພັນ

ວາງຂໍ້ມູນທີ່ອະນຸມັດແລ້ວໃນ `docs/product/context.json`. Zealakit ອ່ານໄຟລ໌ນີ້. ມັນບໍ່ສ້າງໄຟລ໌ໃຫ້ທ່ານ. ຕົວຢ່າງ Contact Desk ແມ່ນ `tests/fixtures/product-factory/contact-desk/context.json`.

ໄຟລ໌ປະຕິບັດຕາມ [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json):

| Field                | ກົດ                           |
| -------------------- | ---------------------------- |
| `schemaVersion`      | `1`                          |
| `productId`          | ຂໍ້ຄວາມຈຳເປັນ, ສູງສຸດ 64 ຕົວອັກສອນ  |
| `audience`           | ຂໍ້ຄວາມຈຳເປັນ, ສູງສຸດ 512 ຕົວອັກສອນ |
| `brand.primaryColor` | `#RRGGBB`                    |
| `brand.voice`        | ຂໍ້ຄວາມຈຳເປັນ, ສູງສຸດ 512 ຕົວອັກສອນ |
| `terminology`        | ສູງສຸດ 32 ຄູ່ຄຳສັບ ແລະ ນິຍາມ       |
| `features`           | 1 ຫາ 100 feature ທີ່ມີ ID ບໍ່ຊ້ຳ   |

ແຕ່ລະ feature ມີ `id`, `label`, `status` ແລະ `acceptance`. `status` ແມ່ນ `proposed` ຫຼື `released`. ໃຊ້ ID ທີ່ຄົງທີ່ ເຊັ່ນ `F-EXPORT`. ໄຟລ໌ຕ້ອງຢູ່ໃນໂຄງການ ແລະ ຂະໜາດບໍ່ເກີນ 256 KiB.

ຄຳສັ່ງທີ່ຕ້ອງການໄຟລ໌ນີ້ອອກ `3` ເມື່ອໄຟລ໌ຂາດ, ອ່ານບໍ່ໄດ້, ບໍ່ຖືກຕ້ອງ, ຫຼື ບໍ່ມີ feature ID ທີ່ຂໍ. `zealakit workflow` ເມື່ອບໍ່ມີ `--summary` ຍັງແລ່ນໄດ້ເມື່ອບໍ່ມີໄຟລ໌.

## ເລືອກ recipe

ແລ່ນຄຳສັ່ງນີ້ໃນໂຄງການທີ່ມີ `zealakit.json`:

```bash
zealakit recipe resolve fetch-client --json
```

ໃນ `vite-react`, ຜົນທີ່ກວດແລ້ວເລືອກ `axios` ແລະ ບອກທ່ານໃຫ້ເບິ່ງລ່ວງໜ້າ:

```bash
zealakit add axios --dry-run
```

`fetch-client` ແມ່ນ intent, ບໍ່ແມ່ນ recipe ID. ໃນໂຄງການ `vite-react` ດຽວກັນ, `relational-storage` ປະຕິເສດ `drizzle-orm` ເພາະ recipe ນັ້ນບໍ່ຮອງຮັບ template ຝັ່ງ client. Resolve ບໍ່ຕິດຕັ້ງ ແລະ ບໍ່ນຳ recipe ໄປໃຊ້. recipe ທີ່ກົງກັນອັນດຽວຕັ້ງ `chosenId`. ຫຼາຍຜົນທີ່ກົງກັນປ່ອຍ `chosenId` ເປັນ `null` ຈົນທ່ານເລືອກອັນໜຶ່ງ. intent ທີ່ບໍ່ຮູ້ຈັກອອກ `0` ໂດຍ `chosenId` ຖືກຕັ້ງເປັນ `null`, ດັ່ງນັ້ນໃຫ້ອ່ານ `nextAction`. ໂຟນເດີທີ່ບໍ່ມີ `zealakit.json` ທີ່ຖືກຕ້ອງອອກ `3`.

recipe ທີ່ກົງກັນຍັງຄົງ `pending`. Resolve ບໍ່ໝາຍມັນວ່າ verified.

## ກວດ deliverable

ໂຄງການຕ້ອງການ `docs/product/context.json` ແລະ feature ID ຈາກໄຟລ໌ນັ້ນ.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

ລາຍການເລີ່ມຕົ້ນສຳລັບ feature ໜຶ່ງແມ່ນ:

| ID           | Kind         | Path                      | ຂຶ້ນກັບ           |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | none           |
| `guide`      | `guide`      | `docs/user/export.md`     | none           |
| `page`       | `page`       | `docs/launch/index.html`  | none           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init ເກັບ inventory ທີ່ມີຢູ່ແລ້ວ. ຖ້າ inventory ນັ້ນບໍ່ມີລາຍການສຳລັບ feature ທີ່ຂໍ, init ອອກ `3` ແລະ ບໍ່ຂຽນຫຍັງ. Dry-run ໃຊ້ການກວດດຽວກັນ. inventory ປະຕິບັດຕາມ [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) ແລະ ສາມາດມີລາຍການ `scene` ໄດ້ເຊັ່ນກັນ.

`--check-artifacts` ຂຽນຜົນການກວດປັດຈຸບັນ ແລະ ອອກ `3` ໃນຂະນະທີ່ຍັງມີການກວດທີ່ບໍ່ແມ່ນ `pass`. ໄຟລ໌ທີ່ຂາດຍັງຄົງ `pending`.

| Kind            | ການກວດທີ່ມີໃນຕົວ                                 |
| --------------- | -------------------------------------------- |
| `app`           | ໄຟລ໌ entry ອ່ານໄດ້ ແລະ ໄຟລ໌ bundle ໃນເຄື່ອງຂອງມັນມີຢູ່ |
| `guide`, `page` | ໄຟລ໌ມີປ້າຍ feature ທີ່ເຜີຍແຜ່ແລ້ວແບບຕົງຕົວ             |
| `screenshot`    | ໄຟລ໌ແມ່ນ PNG ທີ່ decode ໄດ້                       |
| `video`         | ໄຟລ໌ແມ່ນ WebM ທີ່ decode ໄດ້ ແລະ ຍາວ 5 ຫາ 30 ວິນາທີ |
| `scene`         | ໄຟລ໌ scene ຜ່ານຂໍ້ກຳນົດ scene ແລະ ງົບ asset        |

ການກວດຮູບພາບ ແລະ ວິດີໂອຕ້ອງການ FFmpeg ແລະ ffprobe. ເມື່ອບໍ່ມີເຄື່ອງມືເຫຼົ່ານັ້ນ, ການກວດ media ຍັງຄົງ `pending`. Zealakit ບໍ່ປຽບ CSV ທີ່ສົ່ງອອກ. ທ່ານປຽບໄຟລ໌ນັ້ນເອງ.

ຍອມຮັບຜົນທີ່ຜ່ານສະເພາະຫຼັງຈາກການກວດກົງກັບໄຟລ໌ປັດຈຸບັນ:

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`, `guide` ແລະ `page` ໃຊ້ `--record-artifact` ໂດຍບໍ່ມີ `--approve-creative`. ຮູບພາບ, ວິດີໂອ ແລະ scene ຕ້ອງການ `--approve-creative` ຫຼັງຈາກທ່ານທົບທວນໄຟລ໌. agent ຕ້ອງຖາມທ່ານກ່ອນໃຊ້ flag ນັ້ນ. ການບັນທຶກກ່ອນມີການກວດທີ່ຜ່ານອອກ `3` ດ້ວຍ `Current evidence is missing, stale or incomplete.`

| Status            | ຄວາມໝາຍ                                                             |
| ----------------- | ------------------------------------------------------------------- |
| `pending`         | ຜົນອອກຍັງຂາດ, ຫຼື ຍັງບໍ່ຖືກຍອມຮັບ                                            |
| `stale`           | input ໜຶ່ງປ່ຽນຫຼັງການຍອມຮັບ, ລວມປ້າຍ feature, ຟີລດຍີ່ຫໍ້, kind, path, ຫຼື ສິ່ງທີ່ຂຶ້ນກັບ |
| `review-required` | ໄຟລ໌ຜົນອອກປ່ຽນຫຼັງການຍອມຮັບ                                               |
| `verified`        | ໄຟລ໌ປັດຈຸບັນກົງກັບການກວດທີ່ຍອມຮັບແລ້ວ                                         |

Zealakit ເກັບໄຟລ໌ທີ່ຖືກແກ້. ມັນບໍ່ build ແອັບຄືນ, ບໍ່ຂຽນຄູ່ມື, ແລະ ບໍ່ຖ່າຍຮູບພາບ ຫຼື demo.

## ດຳເນີນຕໍ່ດ້ວຍ summary ສັ້ນ

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

summary ປະຕິບັດຕາມ [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json). ມັນລາຍງານ `status`, `nextAction`, `refs` ໃນເຄື່ອງ, ແລະ ໄຟລ໌ evidence ທີ່ມີຢູ່. ເມື່ອບໍ່ມີ `--json`, ມັນພິມສະຖານະ, ການອ້າງອີງທຳອິດ, ແລະ ການກະທຳຕໍ່ໄປ. ນີ້ແມ່ນການສົ່ງຕໍ່ທີ່ agent ອ່ານກ່ອນໂຫຼດ packet ທີ່ໃຫຍ່ກວ່າ.

| Status     | ຄວາມໝາຍ                                       |
| ---------- | --------------------------------------------- |
| `blocked`  | context ຂາດ ຫຼື ບໍ່ຖືກຕ້ອງ, ຫຼື workflow ຢຸດແລ້ວ        |
| `stale`    | deliverable ໜຶ່ງເປັນ `stale` ຫຼື `review-required` |
| `pending`  | deliverable ໜຶ່ງຍັງຕ້ອງເຮັດ ຫຼື ຕ້ອງຍອມຮັບ             |
| `verified` | ທຸກ deliverable ຂອງ feature ນັ້ນ verified        |
| `ready`    | feature ນັ້ນຍັງບໍ່ມີບັນທຶກ deliverable                |

ການຂາດ `docs/product/context.json` ຄືນ `blocked` ແລະ ອອກ `3`. summary ທີ່ pending ສາມາດອອກ `0`. JSON ຢູ່ໃນ 4096 ໄບຕ໌ UTF-8, ລວມ newline ທ້າຍ. ຖ້າ summary ຕ້ອງຕັດການອ້າງອີງ, ມັນເພີ່ມ `omittedCount`. summary ບໍ່ສ້າງໄຟລ໌, ບໍ່ build ແອັບຄືນ, ແລະ ບໍ່ອະນຸມັດຮູບພາບ ຫຼື ວິດີໂອ.

## ເດີນຜ່ານ feature ໜຶ່ງ

1. ເຊື່ອມ agent ດ້ວຍ plugin, skill, ຫຼື MCP.
2. ສ້າງ ຫຼື ເປີດໂຄງການ, ແລ້ວຂຽນ `docs/product/context.json` ດ້ວຍ feature ທີ່ອະນຸມັດແລ້ວ.
3. ແລ່ນ `zealakit workflow --summary --feature F-EXPORT --json` ແລະ ຕາມ `nextAction`.
4. ເບິ່ງລ່ວງໜ້າ ແລະ ສ້າງລາຍການ deliverable ດ້ວຍ `review --init-artifacts`.
5. build ແອັບ, ຂຽນຄູ່ມື ແລະ ໜ້າ launch, ແລ້ວຖ່າຍຮູບພາບ ແລະ demo.
6. ແລ່ນ `review --check-artifacts --feature F-EXPORT`, ແລ້ວບັນທຶກແຕ່ລະ deliverable ທີ່ຜ່ານ.
7. ປຽບ CSV ທີ່ສົ່ງອອກກັບລາຍຊື່ຜູ້ຕິດຕໍ່ທີ່ຄາດໄວ້ດ້ວຍຕົນເອງ.
8. ຫຼັງປ່ຽນຊື່ ຫຼື ປ່ຽນໄຟລ໌, ກວດ ແລະ ບັນທຶກ deliverable ທີ່ຖືກກະທົບອີກຄັ້ງ.

## ຂີດຈຳກັດປັດຈຸບັນ

Zealakit ສະໜັບສະໜູນ coding agent ດ້ວຍໂຄງສ້າງໂຄງການ, ຂໍ້ມູນທີ່ອະນຸມັດແລ້ວ, ຂັ້ນຕອນຕໍ່ໄປທີ່ສັ້ນ, ແລະ ການກວດແບບ offline. agent ຫຼື ທ່ານຍັງສ້າງຜະລິດຕະພັນ, ຖ່າຍ media, ອະນຸມັດໄຟລ໌ສ້າງສັນ, ແລະ ເຜີຍແຜ່ຜົນ. Zealakit ບໍ່ host model ແລະ ບໍ່ເຜີຍແຜ່ຜະລິດຕະພັນ.
