# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Proceso manual y repetible para publicar `zealakit` en npm.

## 1. Prepare

1. Incrementa `version` en `package.json` (semver; se admiten identificadores de prelanzamiento como `beta`).
2. Actualiza `CHANGELOG.md`, `README*.md` y la documentación de referencia en `docs/` para los cambios visibles para el usuario.
3. Confirma los requisitos de entorno de ejecución compatibles:
   - Node.js 22.12+ para la CLI
   - Plantilla Nuxt: Node.js 22.22+
   - Plantillas Go: Go 1.22+
   - Plantillas Python: Python 3.11+ y `uv`
4. Ejecuta `pnpm install --frozen-lockfile` y haz commit del lockfile si cambiaron las dependencias.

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

`test:go` y `test:python` se omiten limpiamente en local a menos que se pase `--require-toolchain`. `test:pack` y `test:integration` instalan el tarball empaquetado fuera del workspace.

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Comprueba:

- `dist/index.js` existe y es ejecutable; `dist/api.js` y `dist/types/` están presentes.
- `README.md`, `README_VI.md`, `README_CN.md`, `LICENSE`, `templates/`, `recipes/`, `schema/` y `skills/` están presentes.
- `apps/`, `packages/`, `tests/`, `scripts/`, `monitor/` y `*.map` están ausentes.
- No se empaquetan enlaces simbólicos `.cursor` ni `node_modules`.
- El campo `bin` de `package.json` apunta a `./dist/index.js`.
- Ninguna dependencia de ejecución apunta a `workspace:*`.

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automatiza el mismo flujo en un directorio temporal.

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

Anula dist-tag, registry, access o el directorio del paquete mediante flags de CLI (`--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes`) o variables de entorno (`NPM_PUBLISH_TAG`, `NPM_PUBLISH_REGISTRY`, `NPM_PUBLISH_ACCESS`, `NPM_PUBLISH_TARGET_DIR`, `NPM_PUBLISH_ALLOW_DIRTY`). Nunca hagas commit de tokens; autentícate mediante `npm login`.

Los scripts de publicación rechazan árboles de trabajo sucios (a menos que se use `--allow-dirty`), versiones ya utilizadas, dependencias de ejecución `workspace:*` y falta de autenticación en npm.

Después de publicar:

```bash
git tag v<version>
git push origin v<version>
```
