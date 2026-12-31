# Lista de comprobación de release

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Proceso manual y repetible para publicar los 6 destinos npm de Zealakit en orden topológico: **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**.

## 1. Preparar

1. Sube `version` en los 6 manifiestos publicables y en los paquetes internos en lockstep.
2. Actualiza `CHANGELOG.md` y la documentación EN/VI afectada en `README.md` / `docs/`.
3. Confirma las bases de runtime: Node.js `22.12+` (Nuxt `22.22+`), Go `1.22+`, Python `3.11+` + `uv`, Rust (`rustup`/`cargo`), Godot `4.x`.
4. Ejecuta `pnpm install --frozen-lockfile` y haz commit de los cambios del lockfile si los hay.

## 2. Validar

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

`test:go` y `test:python` se omiten con limpieza salvo que se pase `--require-toolchain`.

## 3. Inspeccionar el tarball

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Verifica:

- `dist/index.js` es ejecutable; están presentes `dist/api.js` y `dist/types/`.
- Están incluidos `README.md`, `LICENSE`, `NOTICE`, `templates/LICENSE`, `recipes/LICENSE`, `templates/`, `recipes/`, `schema/` y `skills/`.
- No aparecen `packages/`, `internal/`, `tests/`, `scripts/`, `monitor/`, `*.map`, enlaces simbólicos `.cursor` ni `node_modules`.
- `package.json` `bin` apunta a `./dist/index.js` y ninguna dependencia de runtime usa `workspace:*`.

## 4. Prueba de instalación limpia

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automatiza esto en un directorio temporal.

## 5. Publicar

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

Sustituciones: `--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes` (o variables de entorno `NPM_PUBLISH_*`). Nunca hagas commit de tokens: usa `npm login`. Los scripts rechazan worktrees sucios (salvo `--allow-dirty`), dependencias de runtime `workspace:*` y la falta de autenticación. Una versión que ya está en el registro se omite para que el resto de destinos pueda publicarse.

Después de publicar:

```bash
git tag v<version>
git push origin v<version>
```
