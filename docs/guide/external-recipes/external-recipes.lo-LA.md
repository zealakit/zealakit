# recipe ພາຍນອກ

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

recipe ພາຍນອກຢູ່ນອກ Zealakit ເປັນໂຟນເດີ **ຂໍ້ມູນຢ່າງດຽວ** — ບໍ່ມີສິ່ງໃດໃນພວກມັນຖືກປະຕິບັດ.

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder (--ecosystem node|go|python|rust)
zealakit recipe validate ./acme-auth      # validate schema + stage against compatible templates
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## ຮູບແບບ

```text
acme-auth/
  recipe.json          # declarative schema (schema/recipe.schema.json)
  shared/              # copied into every compatible project
  overlays/<template>/ # per-template overrides
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` ປະກາດ `id`, `name`, `category`, `supportedScopes`, `ecosystem` ແບບທາງເລືອກ, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, ການລວມ package (`npm`, `go.modules`, `python`), ແລະ `transforms` (`{ file, pattern, flags, replacement }`, `{ file, append }`, ຫຼື `{ file, marker, insert }`).

## ກົດຄວາມໄວ້ວາງໃຈ ແລະ ຄວາມປອດໄພ

- **ບໍ່ປະຕິບັດ code:** `finalize` ແລະ ຟີລດທີ່ຄ້າຍ code ຖືກປະຕິເສດ. ນຳໄປໃຊ້ສະເພາະການສຳເນົາໄຟລ໌, ການລວມ package, ແລະ ການແປງຂໍ້ຄວາມ.
- **ການເສີມຄວາມແຂງ package ແລະ regex:** lifecycle script (`preinstall`, `install`, `postinstall`, `prepare`, ແລະ ອື່ນໆ) ແລະ specifier ຂອງ dependency ທີ່ບໍ່ຢູ່ registry (git URL, tarball, `file:`, `github:`, `npm:`, shorthand ຂອງ repo) ຖືກບລັອກ. regex ຂອງ transform ຖືກກວດຕໍ່ແບບ ReDoS.
- **ຂີດຈຳກັດ path ແລະ archive:** symlink ໃນໂຟນເດີທ້ອງຖິ່ນ ຫຼື archive ຖືກປະຕິເສດ, ພ້ອມ path ແບບສົມບູນ, drive/backslash ຂອງ Windows, ຫຼື `..`. tarball ຂອງ GitHub ບັງຄັບ `16 MiB` ແບບບີບອັດ, `32 MiB` ແບບແກະ, `2,000` ລາຍການ, timeout `15s`, ແລະ `redirect: "error"`.
- **ບໍ່ບັງ ID:** recipe ພາຍນອກບໍ່ສາມາດຂຽນທັບ ID ທີ່ມີໃນຕົວ.
- **ການອະນຸມັດຢ່າງຊັດເຈນ ແລະ ການປັກ:** ການແລ່ນແບບໂຕ້ຕອບຖາມກ່ອນນຳໄປໃຊ້; `-y`, `--json`, `--dry-run`, `check`, `doctor`, ແລະ `outdated` ປະຕິເສດການດຶງ GitHub ທີ່ຍັງບໍ່ມີ cache ເວັ້ນແຕ່ມີ `--trust-external`. `zealakit.json` ບັນທຶກ `externalRecipes: [{ id, source, ref?, sha? }]` ທີ່ປັກກັບ commit SHA, cache ໄວ້ໃຕ້ `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
