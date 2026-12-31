# Référence CLI Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Référence complète des commandes, règles de configuration et codes de sortie pour `zealakit` (`v1.0.0-beta.13`).

## Exigences

- **Node.js 22.12+** pour le CLI (le template `nuxt` exige Node.js 22.22+).
- **Chaînes d'outils d'écosystème optionnelles :** Go 1.22+ · Python 3.11+ & [uv](https://docs.astral.sh/uv/) · Rust (`rustup`/`cargo`) · Godot 4.x (`godot`) · Perry / Rust pour les builds natifs `bloom`.

## Carte des commandes

| Groupe                        | Commandes                                        |
| ----------------------------- | ------------------------------------------------ |
| Génération                    | `create`, `add`, `recipe`                        |
| Audit et maintenance          | `check`, `deps`, `outdated`, `doctor`            |
| Analyse et workflow           | `analyze`, `plan`, `review`, `workflow`          |
| Satellites et setup           | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| Skills, tools et intégrations | `skill`, `plugin`, `tools`, `mcp`, `info`        |

---

## Génération

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| Option | Description |
| --- | --- |
| `-t, --template <id>` | Id du template de base (défaut : `vite-react`) |
| `-w, --with <recipes>` | ID de recipes séparés par des virgules (ex. `oxc,zustand`) |
| `--ui <recipe>` | Id de recipe de bibliothèque UI (ou `none` ; ex. `react-native-reusables` inclut `nativewind`) |
| `--styling <recipe>` | Id de recipe de style (ou `none`) |
| `-y, --yes` | Non interactif ; rejette les cibles non vides (a besoin d'un nom de projet) |
| `--force` | Écrase un répertoire cible non vide |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` ou `bun` (les monorepos utilisent `pnpm` par défaut) |
| `--install` / `--no-install` | Exécute l'installation des dépendances (`go mod tidy` / `uv sync`) ; désactivé avec `-y` sauf `--install` |
| `--git` / `--no-git` | Exécute `git init` et le commit initial ; désactivé avec `-y` sauf `--git` |
| `--no-manifest` | Saute l'écriture de `zealakit.json` |
| `--config <file>` | Charge `defaults` depuis un fichier JSON explicite |
| `--stack <members>` | Topologie multi-applications (ex. `web=next,api=hono`) |
| `--mode <mode>` | `monorepo` (défaut, workspace Node) ou `polyrepo` (dépôts frères multi-écosystèmes) |
| `--turbo` | Opt-in Turborepo (`turbo.json`) pour les monorepos |
| `--in-place` / `--here` | Génère le scaffold dans le répertoire courant au lieu de `<project-name>/` |
| `--trust-external` | Autorise la récupération non interactive de recipes externes par chemin/`github:` |
| `--dry-run` | Prévisualise sans écrire (`0` prêt, `3` bloqué) |
| `--json` | Émet une enveloppe JSON sur stdout avec stderr vide (exige `-y`, `-w`, `--ui`, `--styling`, `--dry-run` ou `--stack`) |
| `-h, --help` / `-V, --version` | Affiche l'aide ou la version |

**Comportement :** Les noms suivent les règles npm (minuscules, sans espaces). Les recipes en conflit ou invalides échouent avant toute écriture. La sortie est préparée dans un répertoire temporaire, validée, puis enregistrée de façon atomique.

### `zealakit add <recipes...> [options]`

Ajoute des recipes à un projet existant (exige `zealakit.json`) :

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

Les fichiers modifiés ne sont jamais écrasés en silence — les conflits signalent des patches à appliquer manuellement (ou passez `--overwrite-files`). Refuse un arbre git sale sans `--force`. Flags : `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### `zealakit recipe`

Rédige et valide des recipes externes uniquement données (sans code exécutable). Voir [Recipes externes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md).

`zealakit recipe resolve <intent> --json` choisit une recipe compatible pour une intention dans un projet existant. `fetch-client` peut se résoudre en `axios`. `relational-storage` peut se résoudre en `drizzle-orm` seulement sur un template compatible. Prévisualisez avec `zealakit add <recipe> --dry-run` avant d'appliquer. Le [parcours de fonctionnalité](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.fr-FR.md) montre les commandes Contact Desk vérifiées.

---

## Audit et maintenance

### `zealakit check [dir]`

Audit de conformité hors ligne couvrant la structure, `zealakit.json`, les dépendances, `.env` / `.env.example` limité aux clés, les namespaces/LFS de localisation (pour `scope: game`), et les skills agent :

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

Vérifie aussi les membres du workspace de stack (ou `--app <name>`). Se termine avec `0` en cas de conformité, `3` en cas d'erreurs ou de `zealakit.json` manquant.

### `zealakit deps`

Audit de dépendances en lecture seule, opt-in, et planification d'upgrade par étapes pour Node, Go, Python et Rust :

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

Ne modifie jamais les manifests/lockfiles et n'exécute pas d'installations ; achemine les scripts de cycle de vie et les métadonnées externes via `preInstallGate` et exige une confirmation explicite de l'utilisateur avant toute commande d'upgrade.

### `zealakit outdated` et `zealakit doctor`

- **`zealakit outdated`** : Compare les plages déclarées au kit installé sans modifier les fichiers (`--cwd`, `--json`).
- **`zealakit doctor`** : Sonde les chaînes d'outils Node/Go/Python (`uv`) ; dans un projet généré, attache les `diagnostics[]` de conformité, les contrôles `.env`, `.cursor -> .agents`, et les deps installées. Se termine avec `3` en cas d'échec.

---

## Analyse et workflow

Commandes hors ligne, sans LLM, qui émettent des paquets `--json` ou `--prompt` déterministes (`--cwd`, `--domain software|game`, `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`).

### `zealakit analyze`

Paquet unifié de découverte et d'analyse métier :

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` crée les artefacts de départ manquants sous `docs/product/` sans écraser les fichiers existants.

### `zealakit plan`

Paquet de plan Product Factory par phases (séparé de `create --dry-run`) :

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` génère le fichier maître `docs/product/plan.md` plus `docs/product/plans/01-foundation.md`.

### `zealakit review`

Revue isolée hors ligne combinant les contrôles de sécurité, les contrôles de manifest/licence, l'inspection de docs/dérive, `zealakit check` et l'état git (`review-report.md`) :

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

Échoue en fail-closed avec la sortie `3` sur les bloqueurs `P0`/sécurité. Inclut `resourceBudget` calculé à partir de la RAM/CPU de l'hôte.

Les commandes d'artefact sont séparées du rapport de revue. Prévisualisez avec `zealakit review --init-artifacts F-EXPORT --dry-run`, écrivez l'inventaire avec la même commande sans `--dry-run`, puis exécutez `zealakit review --check-artifacts --feature F-EXPORT`. Acceptez un artefact réussi avec `zealakit review --record-artifact <id>`. La capture d'écran et la vidéo ont aussi besoin d'un `--approve-creative` humain. Voir [Vérifier les livrables](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.fr-FR.md).

### `zealakit workflow [spec...]`

Orchestrateur mince qui délègue aux `/zlk-*` sur les branches logiciel et média/3D avec une racine `analyze` partagée, des défauts sans dossier (ne crée jamais `.zlak-flow/`), `none` pour les étapes non listées, et le repli `default model` :

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

La forme abrégée en ligne accepte `-`, `,`, `;`, `|`, `->` et les sauts de ligne de façon interchangeable. Flags principaux :

| Option | Description |
| --- | --- |
| `--spec <text>` | Forme abrégée étape/modèle en ligne ou invite |
| `--branch <mode>` | `software` (défaut), `media` ou `both` |
| `--steps <list>` | Étapes actives séparées par des virgules (`analyze,design,plan,coding,media,review,commit`), `all` ou `none` |
| `--coder <profile>` / `--model <id>` | Remplacement de coder ou de modèle au niveau du workflow |
| `--step-models <map>` | Remplacements de modèle par étape (`step=model,step2=model2`) |
| `--review-deep` | Délègue la revue à `/zlk-review-deep` |
| `--max-iterations <n>` / `--iteration <n>` | Plafond de boucle (plafond : `5`) et itération actuelle (`>= 1`) |
| `--max-agents <n>` / `--task-weight <tier>` | Plafond de sous-agents et niveau de poids (`light`, `standard`, `heavy`) |
| `--gate <off\|per-step>` / `--approve-each-step` | Défaut `off` (sans arrêt) ; `per-step` met en pause après chaque étape active |
| `--approve <gate>` | Approuve `commit`, `media-export` ou `step:<step>` (répétable) |
| `--external-export` / `--user-prompt <text>` | Exige l'approbation d'export / détecte l'intention d'invite par étape |
| `--dry-run` / `--json` / `--prompt` | Prévisualise sans muter ou émet des paquets structurés |
| `--summary` / `--feature <id>` | Passation compacte de fonctionnalité ; les deux flags sont exigés ensemble. `--json` sans `--summary` se termine avec `2` |

---

## Satellites et setup

Les packs satellites à la demande affichent une invite de confirmation à 3 options (sortie `3`) lorsqu'ils ne sont pas installés — jamais installés automatiquement :

- **`zealakit uxui`** — spécifications UX/UI uniquement texte (`@zealakit/zlk-pack-uxui`)
- **`zealakit image` / `video` / `audio`** — spécifications hors ligne, storyboards, feuilles de cues et QA (`@zealakit/zlk-pack-multimedia`)
- **`zealakit 3d`** — hiérarchie de scène 3D, budgets PBR/LOD et audit (`@zealakit/zlk-pack-3d`)
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — affiche les packs déjà installés, puis ajoute les packs manquants et retire les packs qui ne sont plus sélectionnés. `--all` conserve chaque pack. `--packs` conserve la liste séparée par des virgules. `--packs none` retire chaque pack que setup a installé. `--dry-run` affiche le plan d'ajout et de retrait et ne change rien.

---

## Skills, Tools, MCP et Info

### `zealakit skill`

Installe le skill routeur inclus dans `.agents/skills/zealakit/` (lié symboliquement à `.cursor -> .agents`) et gère les 8 skills progressifs opt-in (`analyze`, `design-patterns`, `grill-me`, `plan`, `review`, `system-design`, `terse-chat`, `workflow`) :

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

Installe le plugin hôte inclus. `zealakit plugin install` installe chaque hôte détecté. Un nom d'hôte installe l'un de `claude`, `codex`, `dsh`, `antigravity` ou `grok`. Exécutez à nouveau la même commande pour rafraîchir un plugin installé. `--force` réinstalle un plugin hôte déjà présent.

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools` (Lighthouse Catalog)

Découverte opt-in, en lecture seule, d'outils externes sélectionnés (`graphify`, `archify`, `dify`, `sculta`). Saute les recherches proactives lorsqu'un outil/skill équivalent est actif, sauf demande ou exécution de la porte de sécurité pré-installation :

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` cherche un plugin, skill ou outil 3D existant. S'il y en a un, utilisez-le. S'il n'y en a aucun, suggérez Sculta. Zealakit n'installe pas Sculta.

### `zealakit mcp` et `zealakit info`

- **`zealakit mcp --root <dir>`** : Exécute le serveur MCP stdio confiné à la racine (`--read-only`, `--allow-network`, `--allow-destructive`). Voir [Serveur MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md).
- **`zealakit info --json`** : Émet les templates, recipes, écosystèmes, catégories et règles de compatibilité (`schemaVersion: 5`). Les filtres (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) se combinent avec une sémantique ET. Passez `--protocol --json` pour le statut Satellite Protocol v1.

---

## Configuration (`zealakit.json` et défauts)

Les projets générés enregistrent `kitVersion`, `template`, `recipes`, `requestedRecipes` et `createdAt` dans `zealakit.json` (`--no-manifest` le saute). Les défauts du CLI se chargent depuis `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` ou `--config <file>` :

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Codes de sortie

| Code | Signification                                                             |
| ---- | ------------------------------------------------------------------------- |
| `0`  | Succès, ou invite interactive annulée                                     |
| `1`  | Erreur interne inattendue                                                 |
| `2`  | Usage invalide (flag inconnu, mauvaise valeur, recipes en conflit)        |
| `3`  | Échec de validation, de compatibilité, de porte de sécurité ou de `check` |

Les codes de sortie font partie du contrat de stabilité — voir [Contrat de stabilité](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md).
