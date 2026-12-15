# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Manueller, wiederholbarer Prozess zum Veröffentlichen von `zealakit` auf npm.

## 1. Prepare

1. Erhöhe `version` in `package.json` (Semver; Vorabversions-Bezeichner wie `beta` werden unterstützt).
2. Aktualisiere `CHANGELOG.md`, `README*.md` und die Referenzdokumentation unter `docs/` für benutzersichtbare Änderungen.
3. Bestätige die unterstützten Laufzeitanforderungen:
   - Node.js 22.12+ für die CLI
   - Nuxt-Template: Node.js 22.22+
   - Go-Templates: Go 1.22+
   - Python-Templates: Python 3.11+ und `uv`
4. Führe `pnpm install --frozen-lockfile` aus und committe das Lockfile, falls sich Abhängigkeiten geändert haben.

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

`test:go` und `test:python` werden lokal sauber übersprungen, sofern nicht `--require-toolchain` übergeben wird. `test:pack` und `test:integration` installieren das gepackte Tarball außerhalb des Workspaces.

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Prüfe:

- `dist/index.js` existiert und ist ausführbar; `dist/api.js` und `dist/types/` sind vorhanden.
- `README.md`, `README_VI.md`, `README_CN.md`, `LICENSE`, `templates/`, `recipes/`, `schema/` und `skills/` sind vorhanden.
- `apps/`, `packages/`, `tests/`, `scripts/`, `monitor/` und `*.map` fehlen.
- Es sind keine `.cursor`-Symlinks oder `node_modules` gepackt.
- `bin` in `package.json` verweist auf `./dist/index.js`.
- Keine Laufzeitabhängigkeit verweist auf `workspace:*`.

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automatisiert denselben Ablauf in einem temporären Verzeichnis.

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

Überschreibe dist-tag, registry, access oder Paketverzeichnis über CLI-Flags (`--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes`) oder Umgebungsvariablen (`NPM_PUBLISH_TAG`, `NPM_PUBLISH_REGISTRY`, `NPM_PUBLISH_ACCESS`, `NPM_PUBLISH_TARGET_DIR`, `NPM_PUBLISH_ALLOW_DIRTY`). Committe niemals Token; authentifiziere dich über `npm login`.

Die Publish-Skripte lehnen unsaubere Arbeitsverzeichnisse (sofern nicht `--allow-dirty` gesetzt ist), bereits verwendete Versionen, `workspace:*`-Laufzeitabhängigkeiten und fehlende npm-Authentifizierung ab.

Nach der Veröffentlichung:

```bash
git tag v<version>
git push origin v<version>
```
