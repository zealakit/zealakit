# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

ຂະບວນການດ້ວຍຕົນເອງທີ່ສາມາດເຮັດຊ້ຳໄດ້ສຳລັບການເຜີຍແຜ່ `zealakit` ໄປຍັງ npm.

## 1. Prepare

1. ເພີ່ມ `version` ໃນ `package.json` (semver; ຮອງຮັບຕົວລະບຸກ່ອນການປ່ອຍຈິງເຊັ່ນ `beta`).
2. ອັບເດດ `CHANGELOG.md`, `README*.md`, ແລະ ເອກະສານອ້າງອີງພາຍໃຕ້ `docs/` ສຳລັບການປ່ຽນແປງທີ່ຜູ້ໃຊ້ເຫັນໄດ້.
3. ຢືນຢັນຂໍ້ກຳນົດ runtime ທີ່ຮອງຮັບ:
   - Node.js 22.12+ ສຳລັບ CLI
   - ເທັມເພລດ Nuxt: Node.js 22.22+
   - ເທັມເພລດ Go: Go 1.22+
   - ເທັມເພລດ Python: Python 3.11+ ແລະ `uv`
4. ລັນ `pnpm install --frozen-lockfile` ແລະ commit lockfile ຖ້າ dependencies ມີການປ່ຽນແປງ.

## 2. Validate

```bash
pnpm check
pnpm typecheck
pnpm build
pnpm check:exports
pnpm check:skills
pnpm docs:check
pnpm test
pnpm test:go --require-toolchain
pnpm test:python --require-toolchain
pnpm test:pack
pnpm test:integration
```

`test:go` ແລະ `test:python` ຈະຂ້າມໄປຢ່າງສະອາດໃນເຄື່ອງ local ເວັ້ນເສຍແຕ່ຈະສົ່ງ `--require-toolchain`. `test:pack` ແລະ `test:integration` ຈະຕິດຕັ້ງ tarball ທີ່ແພັກແລ້ວຢູ່ນອກ workspace.

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

ກວດສອບ:

- `dist/index.js` ມີຢູ່ ແລະ ສາມາດປະຕິບັດການໄດ້; `dist/api.js` ແລະ `dist/types/` ມີຢູ່.
- `README.md`, `README_VI.md`, `README_CN.md`, `LICENSE`, `templates/`, `recipes/`, `schema/`, ແລະ `skills/` ມີຢູ່.
- `apps/`, `packages/`, `tests/`, `scripts/`, `monitor/`, ແລະ `*.map` ບໍ່ມີຢູ່.
- ບໍ່ມີ symlink `.cursor` ຫຼື `node_modules` ຖືກແພັກເຂົ້າໄປ.
- `bin` ໃນ `package.json` ຊີ້ໄປທີ່ `./dist/index.js`.
- ບໍ່ມີ runtime dependency ໃດຊີ້ໄປທີ່ `workspace:*`.

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` ເຮັດໃຫ້ຂະບວນການດຽວກັນນີ້ເປັນອັດຕະໂນມັດໃນໂຟນເດີຊົ່ວຄາວ.

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

ປ່ຽນຄ່າ dist-tag, registry, access, ຫຼື ໂຟນເດີແພັກເກັດຜ່ານ CLI flags (`--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes`) ຫຼື ຕົວແປສະພາບແວດລ້ອມ (`NPM_PUBLISH_TAG`, `NPM_PUBLISH_REGISTRY`, `NPM_PUBLISH_ACCESS`, `NPM_PUBLISH_TARGET_DIR`, `NPM_PUBLISH_ALLOW_DIRTY`). ຢ່າ commit token ເດັດຂາດ; ຢືນຢັນຕົວຕົນຜ່ານ `npm login`.

ສະຄຣິບເຜີຍແຜ່ຈະປະຕິເສດ worktree ທີ່ບໍ່ສະອາດ (ເວັ້ນເສຍແຕ່ຈະໃຊ້ `--allow-dirty`), ເວີຊັນທີ່ຖືກນຳໃຊ້ແລ້ວ, runtime dependencies ທີ່ເປັນ `workspace:*`, ແລະ ການຂາດການຢືນຢັນຕົວຕົນ npm.

ຫຼັງຈາກເຜີຍແຜ່:

```bash
git tag v<version>
git push origin v<version>
```
