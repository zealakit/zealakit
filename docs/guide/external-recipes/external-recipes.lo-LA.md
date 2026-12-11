# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

recipe ສາມາດຢູ່ນອກ kit ເປັນໂຟນເດີ **ຂໍ້ມູນ** ໄດ້ — ບໍ່ມີຫຍັງຢູ່ໃນນັ້ນຖືກລັນ.

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder
zealakit recipe validate ./acme-auth      # schema + stage it on every compatible template
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Format

```
acme-auth/
  recipe.json          # data form of a recipe (schema/recipe.schema.json)
  shared/              # copied into every project (like built-in recipes)
  overlays/<template>/ # per-template files
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` ປະກາດ `id`, `name`, `category`, `supportedScopes`, ຕົວເລືອກ `ecosystem`, `uiFrameworks`, `exclusive`, `dependsOn`, `requiresAnyOf`, `npm` (`dependencies`, `devDependencies`, `scripts`, `overlayDependencies`, `overlayDevDependencies`), `go.modules`, ຫຼື `python` (`dependencies`, `devDependencies`, `dev`), ແລະ `transforms` — ຕໍ່ແຕ່ລະ template: `{ file, pattern, flags, replacement }`, `{ file, append }` ຫຼື `{ file, marker, insert }`. ສົ່ງ `--ecosystem python` (ຫຼື `go`) ໃຫ້ `zealakit recipe init` ເມື່ອສ້າງ recipe ທີ່ບໍ່ແມ່ນ Node.

## Trust rules

- **ບໍ່ມີການລັນໂຄ້ດ.** `finalize` ແລະຟິວໃດໆທີ່ມີລັກສະນະເປັນໂຄ້ດຈະຖືກປະຕິເສດ; ມີພຽງໄຟລ໌, ການລວມແພັກເກັດ ແລະ ການແປງຂໍ້ຄວາມເທົ່ານັ້ນທີ່ຖືກນຳໃຊ້.
- **ການປ້ອງກັນແພັກເກັດ ແລະ ການແປງ.** ສະຄຣິບວົງຈອນຊີວິດ npm (`preinstall`, `install`, `postinstall`, `prepare`, ແລະອື່ນໆ) ແລະ ຕົວລະບຸ dependency ທີ່ບໍ່ແມ່ນ registry (git URLs, tarballs, `file:`, `github:`, `npm:`, ຕົວຫຍໍ້ repo) ຈະຖືກບລັອກ; regex ການແປງຈະຖືກກວດສອບຫາຮູບແບບ ReDoS (quantifiers ທີ່ຊ້ອນກັນ ແລະ backreferences).
- **ຂີດຈຳກັດໄຟລ໌ບີບອັດ ແລະ ຄວາມປອດໄພຂອງເສັ້ນທາງ.** Symbolic links ຢູ່ບ່ອນໃດກໍຕາມໃນໂຟນເດີ (ຫຼື ໃນໄຟລ໌ບີບອັດທີ່ດາວໂຫຼດມາ) ຈະຖືກປະຕິເສດ; ໄຟລ໌ບີບອັດທີ່ມີເສັ້ນທາງແບບ absolute, Windows drive/backslash, ຫຼື `..` ຈະຖືກປະຕິເສດ. ການດຶງໄຟລ໌ບີບອັດຈາກ GitHub ບັງຄັບໃຊ້ຂີດຈຳກັດ 16 MiB ເມື່ອບີບອັດ, 32 MiB ເມື່ອແຕກໄຟລ໌, 2,000 ລາຍການ, ແລະ timeout 15 ວິນາທີ. ການຂຽນທັງໝົດຍັງຕ້ອງຜ່ານການກວດສອບ staging ປົກກະຕິ.
- recipe ພາຍນອກບໍ່ສາມາດແທນທີ່ id ທີ່ມີຢູ່ໃນຕົວໄດ້.
- ທ່ານຈະເຫັນແຫຼ່ງທີ່ມາສະເໝີ (ແລະ ສຳລັບ GitHub, ແມ່ນ commit SHA ທີ່ ref ແກ້ໄຂໄປຫາ). ການລັນແບບໂຕ້ຕອບຈະຖາມເພື່ອຢືນຢັນ; `-y`, `--json`, `--dry-run`, `check`, `doctor`, ແລະ `outdated` ຈະບໍ່ດຶງແຫຼ່ງ GitHub ທີ່ບໍ່ໄດ້ cache ຜ່ານເຄືອຂ່າຍ ເວັ້ນເສຍແຕ່ຈະສົ່ງ `--trust-external`.
- `zealakit.json` ບັນທຶກ `externalRecipes: [{ id, source, ref?, sha? }]`; `add`, `check`, `doctor`, ແລະ `outdated` ຈະແກ້ໄຂພວກມັນຄືນໃໝ່ (ແຫຼ່ງ GitHub ຈະຖືກປັກໝຸດໃສ່ SHA ທີ່ບັນທຶກໄວ້).
- ແຫຼ່ງ GitHub ຖືກ cache ໄວ້ພາຍໃຕ້ `~/.config/zealakit/recipes` (`$ZEALAKIT_CONFIG_DIR`).
