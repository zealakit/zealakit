# ລາຍການກວດ release

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

ຂັ້ນຕອນແບບດ້ວຍມື ທີ່ເຮັດຊ້ຳໄດ້ ສຳລັບການເຜີຍແຜ່ 6 ເປົ້າໝາຍ npm ຂອງ Zealakit ຕາມລຳດັບ topological: **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**.

## 1. ກຽມ

1. ຍົກ `version` ໃນ manifest ທີ່ເຜີຍແຜ່ໄດ້ທັງ 6 ແລະ package ພາຍໃນທີ່ lockstep.
2. ອັບເດດ `CHANGELOG.md` ແລະ ເອກະສານ EN/VI ທີ່ຖືກກະທົບໃຕ້ `README.md` / `docs/`.
3. ຢືນຢັນພື້ນຖານ runtime: Node.js `22.12+` (Nuxt `22.22+`), Go `1.22+`, Python `3.11+` + `uv`, Rust (`rustup`/`cargo`), Godot `4.x`.
4. ແລ່ນ `pnpm install --frozen-lockfile` ແລະ commit ການປ່ຽນ lockfile ຖ້າມີ.

## 2. ກວດ

```bash
pnpm check                  # oxlint --deny-warnings && oxfmt --check
pnpm typecheck              # all 18 tsconfig projects
pnpm build                  # sdk, packs, tsup CLI/API bundle
pnpm check:exports
pnpm check:skills
pnpm catalog:check
pnpm docs:check
pnpm test:security
pnpm test
pnpm test:go --require-toolchain
pnpm test:python --require-toolchain
pnpm test:pack
pnpm test:integration
```

`test:go` ແລະ `test:python` ຂ້າມແບບສະອາດ ເວັ້ນແຕ່ສົ່ງ `--require-toolchain`.

## 3. ກວດ tarball

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

ຢືນຢັນ:

- `dist/index.js` ປະຕິບັດໄດ້; ມີ `dist/api.js` ແລະ `dist/types/`.
- ມີ `README.md`, `LICENSE`, `NOTICE`, `templates/LICENSE`, `recipes/LICENSE`, `templates/`, `recipes/`, `schema/`, ແລະ `skills/`.
- ບໍ່ມີ `packages/`, `internal/`, `tests/`, `scripts/`, `monitor/`, `*.map`, symlink `.cursor`, ແລະ `node_modules`.
- `package.json` `bin` ຊີ້ໄປ `./dist/index.js` ແລະ ບໍ່ມີ runtime dependency ໃດໃຊ້ `workspace:*`.

## 4. ທົດຕິດຕັ້ງສະອາດ

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` ເຮັດຂັ້ນນີ້ອັດຕະໂນມັດໃນໂຟນເດີຊົ່ວຄາວ.

## 5. ເຜີຍແຜ່

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

ການຂຽນທັບ: `--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes` (ຫຼື ຕົວແປສະພາບແວດລ້ອມ `NPM_PUBLISH_*`). ຢ່າ commit token — ໃຊ້ `npm login`. script ປະຕິເສດ worktree ທີ່ບໍ່ສະອາດ (ເວັ້ນແຕ່ `--allow-dirty`), runtime dep `workspace:*`, ແລະ ການຂາດ auth. ຮຸ່ນທີ່ມີແລ້ວໃນ registry ຈະຖືກຂ້າມ ເພື່ອໃຫ້ເປົ້າໝາຍທີ່ເຫຼືອເຜີຍແຜ່ຕໍ່ໄດ້.

ຫຼັງເຜີຍແຜ່:

```bash
git tag v<version>
git push origin v<version>
```
