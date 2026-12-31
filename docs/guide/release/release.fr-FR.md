# Checklist de publication

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Processus manuel et répétable pour publier les 6 cibles npm de Zealakit dans l'ordre topologique : **`@zealakit/zlk-sdk` → `@zealakit/zlk-pack-uxui` → `@zealakit/zlk-pack-coding` → `@zealakit/zlk-pack-multimedia` → `@zealakit/zlk-pack-3d` → `zealakit`**.

## 1. Préparer

1. Incrémentez `version` dans les 6 manifests publiables et les paquets internes en lockstep.
2. Mettez à jour `CHANGELOG.md` et les docs EN/VI concernées sous `README.md` / `docs/`.
3. Confirmez les baselines d'exécution : Node.js `22.12+` (Nuxt `22.22+`), Go `1.22+`, Python `3.11+` + `uv`, Rust (`rustup`/`cargo`), Godot `4.x`.
4. Exécutez `pnpm install --frozen-lockfile` et committez les changements de lockfile s'il y en a.

## 2. Valider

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

`test:go` et `test:python` se sautent proprement sauf si `--require-toolchain` est passé.

## 3. Inspecter le tarball

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Vérifiez :

- `dist/index.js` est exécutable ; `dist/api.js` et `dist/types/` sont présents.
- `README.md`, `LICENSE`, `NOTICE`, `templates/LICENSE`, `recipes/LICENSE`, `templates/`, `recipes/`, `schema/` et `skills/` sont inclus.
- `packages/`, `internal/`, `tests/`, `scripts/`, `monitor/`, `*.map`, les symlinks `.cursor` et `node_modules` sont absents.
- `package.json` `bin` pointe vers `./dist/index.js` et aucune dépendance d'exécution n'utilise `workspace:*`.

## 4. Smoke d'installation propre

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automatise ceci dans un répertoire temporaire.

## 5. Publier

```bash
pnpm npm:publish:check       # full preflight + pack inspection (no login)
pnpm npm:publish:dry         # preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # confirm & publish root `zealakit`
pnpm npm:publish:all         # preflight & publish all 6 targets in order
```

Remplacements : `--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes` (ou les variables d'environnement `NPM_PUBLISH_*`). Ne committez jamais de jetons — utilisez `npm login`. Les scripts rejettent les worktrees sales (sauf `--allow-dirty`), les deps d'exécution `workspace:*` et l'auth manquante. Une version déjà présente sur le registre est ignorée pour que les cibles restantes puissent être publiées.

Après la publication :

```bash
git tag v<version>
git push origin v<version>
```
