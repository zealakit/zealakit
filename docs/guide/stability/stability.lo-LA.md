# ສັນຍາຄວາມສະຖຽນ (ຮ່າງ)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit ຢູ່ໃນ beta (`v1.0.0-beta.13`). ໜ້ານີ້ລະບຸສິ່ງທີ່ສັນຍາ `1.0.0` ແບບສະຖຽນຕັ້ງໃຈຮັກສາ ແລະ ການທົດສອບທີ່ລັອກແຕ່ລະລາຍການໃນມື້ນີ້. ການປ່ຽນແບບຫັກຫຼັງທຸກຄັ້ງຕ້ອງມີລາຍການ **Breaking** ໃນ `CHANGELOG.md` ໃນ PR ດຽວກັນ.

## ສັນຍາທີ່ຖືກຄຸ້ມ

| ສັນຍາ | ລັອກໂດຍ | ທາງອັບເດດ |
| --- | --- | --- |
| ຄຳສັ່ງ ແລະ flag ຂອງ CLI (`create`, `check`, `add`, `deps`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `tools`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`) | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| ລະຫັດອອກ (`0` ok · `1` ພາຍໃນ · `2` ການໃຊ້ · `3` ການກວດ/ຄວາມປອດໄພ/`check` ລົ້ມເຫຼວ) | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixture `*-beta4` / `*-beta6` | ເພີ່ມຟີລດໄດ້; ຮູບແບບໃໝ່ຕ້ອງການ `schemaVersion: 2` |
| JSON envelope (`info` v5, `create`, `create --dry-run`, `check`, `add`, `doctor`, `outdated`, `workflow`) | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | ເພີ່ມຟີລດໄດ້; ການລຶບ/ປ່ຽນຊື່ຟີລດຈຳເປັນແມ່ນ breaking |
| stack manifest (`schemaVersion: 2`), `recipe.json`, `create --stack --json` | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | manifest v1 ຍັງອ່ານໄດ້ |
| Programmatic API (`zealakit/api`, `@zealakit/core`, `@zealakit/core/ecosystem`) | `tests/unit/api-public-exports.test.ts`, `pnpm test:pack` | `./internal` **ບໍ່ມີ** ສັນຍາຄວາມສະຖຽນ |
| MCP server (`zealakit mcp` — 17 tool) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | tool ໃໝ່ແມ່ນການເພີ່ມ; ການປ່ຽນຊື່/ການລຶບແມ່ນ breaking |
| id ຂອງ ecosystem (`node`, `go`, `python`, `rust`, `godot`) | `schema/*.json`, `tests/unit/*ecosystem*.test.ts`, `tests/unit/game-scope-templates.test.ts` | ecosystem ໃໝ່ແມ່ນການເພີ່ມ |
| ຄວາມເຂົ້າກັນຂອງໂຄງການ beta ກ່ອນໜ້າ (`check`, `add`, `doctor`, `outdated`) | `tests/unit/contract-fixtures.test.ts` | ຢ່າສ້າງ fixture ຄືນເພື່ອປິດບັງການຫັກ |

Schema ກວດ _envelope_ ຂອງແຕ່ລະຜົນອອກ (ຄີຈຳເປັນ, enum, ປະເພດ); payload metadata ຂອງ `info` ສາມາດເຕີບໂຕແບບເພີ່ມໄດ້.

## ກົດ

1. **ການເພີ່ມບໍ່ຕ້ອງຍົກສັນຍາ:** ຄຳສັ່ງ, flag, ຟີລດ JSON ທາງເລືອກ, recipe ແລະ template ໃໝ່ບໍ່ຕ້ອງຍົກສັນຍາ.
2. **ການຫັກຫຼັງຕ້ອງມີບັນທຶກ:** ການລຶບ ຫຼື ປ່ຽນຊື່ຄຳສັ່ງ, flag, ຟີລດຈຳເປັນ, ລະຫັດອອກ, ຫຼື ຟີລດ manifest ຕ້ອງມີລາຍການ **Breaking** ໃນ `CHANGELOG.md` ພ້ອມ snapshot/schema ທີ່ອັບເດດ.
3. **ໝາຍ deprecated ກ່ອນ:** ພິມຄຳເຕືອນ ແລະ ບັນທຶກຄຳສັ່ງ/flag ທີ່ deprecated ຢ່າງນ້ອຍໜຶ່ງ prerelease ກ່ອນລຶບ.
4. **code ທີ່ສ້າງບໍ່ຖືກລັອກ:** _ເນື້ອຫາ_ ຂອງ template ແລະ recipe ປ່ຽນລະຫວ່າງ release; ປຽບດ້ວຍ `zealakit outdated` / `zealakit add`.

## ຖືກລຶບ / Deprecated / ທົດລອງ

- **ຖືກລຶບ (`1.0.0-beta.6`):** ລະບົບ Project Discovery (`zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `schema/discovery-response.schema.json`, ຟີລດ `INFO_SCHEMA_VERSION` 4, `ZealakitApiError`) ແລະ ຮູບແບບຮາກ `zealakit [name] -t ... -w ...` (ອອກ `2`, ຊີ້ໄປ `zealakit create`). `zealakit --info` ຍັງເປັນ alias ຂອງ `zealakit info`.
- **ຖືກລຶບ (ການປ່ຽນໄປ Product Factory):** alias `brainstorm` / `analytic` (ອອກ `2`, ຊີ້ໄປ `zealakit analyze --focus brd|prd`).
- **deprecated ໃນປັດຈຸບັນ:** ບໍ່ມີ.
- **ທົດລອງ:** ບໍ່ມີ (`gpui-app` ແບບທາງເລືອກຕິດຕາມ GPUI ກ່ອນ 1.0; `bloom` ຕິດຕາມ `~0.4.16`).
