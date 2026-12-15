# Release checklist

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/release/release.de-DE.md)

Processus manuel et reproductible pour publier `zealakit` sur npm.

## 1. Prepare

1. Incrémentez `version` dans `package.json` (semver ; les identifiants de préversion tels que `beta` sont pris en charge).
2. Mettez à jour `CHANGELOG.md`, `README*.md` et la documentation de référence sous `docs/` pour les changements visibles par les utilisateurs.
3. Confirmez les prérequis d'exécution pris en charge :
   - Node.js 22.12+ pour le CLI
   - Modèle Nuxt : Node.js 22.22+
   - Modèles Go : Go 1.22+
   - Modèles Python : Python 3.11+ et `uv`
4. Exécutez `pnpm install --frozen-lockfile` et commitez le lockfile si les dépendances ont changé.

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

`test:go` et `test:python` sont ignorés proprement en local sauf si `--require-toolchain` est passé. `test:pack` et `test:integration` installent l'archive tarball empaquetée en dehors du workspace.

## 3. Inspect the artifact

```bash
pnpm pack --pack-destination /tmp/zealakit-release
tar -tzf /tmp/zealakit-release/zealakit-*.tgz | head
```

Vérifiez :

- `dist/index.js` existe et est exécutable ; `dist/api.js` et `dist/types/` sont présents.
- `README.md`, `README_VI.md`, `README_CN.md`, `LICENSE`, `templates/`, `recipes/`, `schema/` et `skills/` sont présents.
- `apps/`, `packages/`, `tests/`, `scripts/`, `monitor/` et `*.map` sont absents.
- Aucun lien symbolique `.cursor` ni `node_modules` n'est empaqueté.
- `bin` dans `package.json` pointe vers `./dist/index.js`.
- Aucune dépendance d'exécution ne pointe vers `workspace:*`.

## 4. Clean install

```bash
mkdir /tmp/zealakit-install && cd /tmp/zealakit-install
npm init -y
npm install /tmp/zealakit-release/zealakit-*.tgz
./node_modules/.bin/zealakit --version
./node_modules/.bin/zealakit info --json
./node_modules/.bin/zealakit create smoke -t vite-react -w oxc -y
```

`pnpm test:integration` automatise le même flux dans un répertoire temporaire.

## 5. Publish

```bash
pnpm npm:publish:check       # lint, docs/skills/exports, typecheck, build, unit tests, pack & tarball inspection (no login)
pnpm npm:publish:dry         # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli         # asks for confirmation; publishes `zealakit` and prints the git tag command
pnpm npm:publish:all         # preflights and publishes all configured targets in order
pnpm release --dry-run       # full validation (including pack/integration/go/python) + npm publish dry run
pnpm release                 # legacy single-command release wrapper
```

Remplacez dist-tag, registry, access ou le répertoire du paquet via les options CLI (`--tag`, `--registry`, `--access`, `--target-dir`, `--otp`, `--allow-dirty`, `--skip-checks`, `--yes`) ou les variables d'environnement (`NPM_PUBLISH_TAG`, `NPM_PUBLISH_REGISTRY`, `NPM_PUBLISH_ACCESS`, `NPM_PUBLISH_TARGET_DIR`, `NPM_PUBLISH_ALLOW_DIRTY`). Ne commitez jamais de jetons ; authentifiez-vous via `npm login`.

Les scripts de publication refusent les arbres de travail sales (sauf avec `--allow-dirty`), les versions déjà utilisées, les dépendances d'exécution `workspace:*` et l'absence d'authentification npm.

Après la publication :

```bash
git tag v<version>
git push origin v<version>
```
