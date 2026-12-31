# Release-Checkliste

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Manueller, wiederholbarer Prozess zum Veröffentlichen der 6 npm-Ziele von Zealakit in topologischer Reihenfolge: **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**.

## 1. Vorbereiten

1. `version` in allen 6 veröffentlichbaren Manifesten und internen Lockstep-Paketen erhöhen.
2. `CHANGELOG.md` und betroffene EN/VI-Dokumentation unter `README.md` / `docs/` aktualisieren.
3. Runtime-Baselines bestätigen: Node.js `22.12+` (Nuxt `22.22+`), Go `1.22+`, Python `3.11+` + `uv`, Rust (`rustup`/`cargo`), Godot `4.x`.
4. `pnpm install --frozen-lockfile` ausführen und Lockfile-Änderungen committen, falls vorhanden.

## 2. Validieren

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

`test:go` und `test:python` überspringen sauber, außer `--require-toolchain` wird übergeben.

## 3. Das Tarball prüfen

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Prüfen:

- `dist/index.js` ist ausführbar; `dist/api.js` und `dist/types/` sind vorhanden.
- `README.md`, `LICENSE`, `NOTICE`, `templates/LICENSE`, `recipes/LICENSE`, `templates/`, `recipes/`, `schema/` und `skills/` sind enthalten.
- `packages/`, `internal/`, `tests/`, `scripts/`, `monitor/`, `*.map`, `.cursor`-Symlinks und `node_modules` fehlen.
- `package.json` `bin` zeigt auf `./dist/index.js`, und keine Runtime-Abhängigkeiten nutzen `workspace:*`.

## 4. Saubere Installationsprobe

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automatisiert dies in einem temporären Verzeichnis.

## 5. Veröffentlichen

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

Überschreibungen: `--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes` (oder `NPM_PUBLISH_*`-Umgebungsvariablen). Niemals Tokens committen — nutzen Sie `npm login`. Skripte lehnen schmutzige Worktrees (außer bei `--allow-dirty`), `workspace:*`-Runtime-Abhängigkeiten und fehlende Authentifizierung ab. Eine Version, die bereits in der Registry liegt, wird übersprungen, damit die übrigen Ziele veröffentlicht werden können.

Nach dem Veröffentlichen:

```bash
git tag v<version>
git push origin v<version>
```
