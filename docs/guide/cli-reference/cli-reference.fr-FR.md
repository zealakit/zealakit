# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Référence complète des commandes, règles de configuration et codes de sortie pour `zealakit`.

## Requirements

- **Node.js 22.12+** pour la CLI (le template `nuxt` nécessite Node.js 22.22+).
- **Go 1.22+** pour les templates Go (optionnel pour les autres écosystèmes).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** pour les templates Python (optionnel pour les autres écosystèmes).
- **Rust (`rustup` / `cargo`)** pour les templates Rust et `tauri-shell` (optionnel pour les autres écosystèmes).

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| Option | Description |
| --- | --- |
| `-t, --template <id>` | Choisir un template de base manuellement (par défaut : `vite-react`) |
| `-w, --with <recipes>` | Identifiants de recipe séparés par des virgules (ex. `oxc,zustand`) |
| `--ui <recipe>` | ID de recipe de bibliothèque UI (ou `none` ; ex. `react-native-reusables` inclut `nativewind` automatiquement) |
| `--styling <recipe>` | ID de recipe du système de styles (ou `none` ; ex. `nativewind`) |
| `-y, --yes` | Mode non interactif ; refuse une cible non vide (nécessite un nom de projet) |
| `--force` | Écraser un répertoire cible non vide sans demander |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` ou `bun` pour l'installation et les étapes suivantes (par défaut : détecté ; les monorepos utilisent `pnpm` par défaut) |
| `--install` / `--no-install` | Installer les dépendances après génération (`go mod tidy` / `uv sync`). Demandé en mode interactif ; désactivé avec `-y` |
| `--git` / `--no-git` | Exécuter `git init` et un commit initial. Demandé en mode interactif ; désactivé avec `-y` |
| `--no-manifest` | Ne pas écrire `zealakit.json` dans le projet |
| `--config <file>` | Charger `defaults` depuis un fichier JSON de configuration explicite |
| `--stack <members>` | Topologie multi-applications (ex. `web=next,api=hono`) |
| `--mode <mode>` | Topologie multi-applications pour `--stack` : `monorepo` (par défaut, workspace Node) ou `polyrepo` (dépôts frères multi-écosystèmes) |
| `--turbo` | Activer Turborepo (`turbo.json`) pour les structures monorepo |
| `--in-place` / `--here` | Générer dans le répertoire courant au lieu de créer `<project-name>/` |
| `--trust-external` | Faire confiance aux recipes externes via chemin/`github:` et les récupérer de manière non interactive |
| `--json` | Mode non interactif uniquement (nécessite `-y`, `-w`, `--ui`, `--styling`, `--dry-run` ou `--stack`) : un résultat JSON ou une enveloppe `{ ok: false, error }` sur stdout, stderr vide |
| `--dry-run` | Prévisualiser le plan sans écrire de fichiers |
| `-h, --help` | Afficher l'aide |
| `-V, --version` | Afficher la version |

### Rules

- Les noms de projet suivent les règles de nommage npm (minuscules, sans espaces) et ne peuvent pas utiliser les noms de modules réservés de Windows ou des écosystèmes.
- Les dossiers existants non vides demandent confirmation avant d'être écrasés ; avec `-y`, ils sont refusés sauf avec `--force`.
- Les recipes invalides ou en conflit sont rejetés **avant** qu'aucun fichier ne soit écrit.
- La génération prépare les fichiers dans un répertoire temporaire, valide le résultat, puis valide l'écriture — une exécution échouée ne laisse pas de nouveau projet à moitié écrit.
- `--dry-run` utilise la même résolution et la même validation qu'une exécution réelle, affiche un aperçu et quitte avec `0` si prêt ou `3` si bloqué.

---

## `zealakit check`

Vérifie la conformité structurelle, du manifeste, des dépendances, de `.env` / `.env.example` (clés uniquement), de l'i18n, du layout shell et des skills/docs d'agents IA par rapport à `zealakit.json` (hors ligne par défaut) :

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Quitte avec `0` en cas de conformité et `3` en cas d'erreur de conformité ou d'absence de `zealakit.json`. Vérifie également chaque membre du workspace de stack ou `--app <name>`.

---

## `zealakit skill`

Installe l'agent skill fourni avec Zealakit (`skills/zealakit/SKILL.md` et `reference.md`) dans `.agents/skills/zealakit/` (et le lien symbolique `.cursor -> .agents`) et gère les skills progressifs (`grill-me`, `design-patterns`, `system-design`) :

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. ponytail)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

Parcourt une sélection d'outils externes pour développeurs (`open-code-review`, `graphify`, `token-economizer`, `ponytail`, `claude-bughunter`, `dify`). La découverte est strictement **optionnelle et en lecture seule** (jamais installée automatiquement dans les configurations du harnais hôte) : ignorez les recherches proactives lorsqu'un plugin, skill ou CLI comparable est déjà actif, sauf demande explicite ou exécution du contrôle pré-installation. `guide` exécute hors ligne un **contrôle de sécurité et d'injection de prompt avant installation** avec marquage des données non fiables, et `upgrade` suit les versions en amont via un cache TTL local (`3`/`7`/`30` jours, `7` par défaut) avec repli hors ligne :

```bash
zealakit tools list
zealakit tools guide open-code-review [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

Ajoute des recipes à un projet existant (nécessite `zealakit.json`) :

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` régénère avec et sans les nouveaux recipes et n'applique que la différence. Les fichiers que vous avez modifiés ne sont jamais écrasés silencieusement : les conflits sont listés avec des correctifs à appliquer manuellement (ou passez `--overwrite-files`). Refuse une arborescence git sale sauf si `--force` est passé. Options : `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`** : Compare les plages de dépendances déclarées avec le kit actuel (`package | project | kit | source | status`, ou `--json`) sans modifier de fichiers.
- **`zealakit doctor`** : Inspecte les chaînes d'outils Node/Go/Python (`uv`) ; à l'intérieur d'un projet généré, joint les `diagnostics[]` de conformité, `.env` par rapport à `.env.example`, `.cursor -> .agents` et les dépendances installées. Les échecs quittent avec `3`.
- **`zealakit info --json`** : Affiche les templates, recipes, écosystèmes, catégories et règles de compatibilité (`schemaVersion: 5`). Les filtres (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) se combinent avec une sémantique AND.
- **`zealakit mcp --root <dir>`** : Exécute le serveur MCP sur stdio confiné à `--root` (`--read-only`, `--allow-network`, `--allow-destructive`) — voir [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md).

---

## Configuration (`zealakit.json` & Defaults)

Chaque projet généré enregistre `kitVersion`, `template`, `recipes`, `requestedRecipes` et `createdAt` dans `zealakit.json`. `$schema` pointe vers `./node_modules/zealakit/schema/zealakit.schema.json` lorsqu'il est présent localement, ou se rabat sur l'URL de schéma épinglée à `kitVersion`. Désactivez avec `--no-manifest`.

Les valeurs par défaut sont chargées depuis `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` et `--config <file>` :

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| Code | Signification                                                                 |
| ---- | ----------------------------------------------------------------------------- |
| `0`  | Succès, ou l'utilisateur a annulé une invite interactive                      |
| `1`  | Erreur interne inattendue                                                     |
| `2`  | Utilisation invalide (option inconnue, valeur incorrecte, recipes en conflit) |
| `3`  | Échec de validation, de compatibilité ou de vérification du projet            |

Les codes de sortie font partie du contrat de stabilité — voir [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md).
