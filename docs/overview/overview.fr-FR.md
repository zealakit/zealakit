# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Génération de projet et vérifications pour un agent de codage IA.**

Zealakit donne à l'agent un template, les recipes choisies et une courte étape suivante. L'agent prévisualise un changement, attend votre approbation, écrit les fichiers et vérifie le résultat. Vous pouvez exécuter vous-même les mêmes commandes.

Le catalogue compte 31 templates et 96 recipes pour `node`, `go`, `python`, `rust` et `godot`.

Commencez par [Démarrer avec Zealakit](https://github.com/zealakit/zealakit/blob/main/docs/guide/start/start.fr-FR.md). La transmission à l'agent est dans [Travailler avec un agent IA](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.fr-FR.md). Les contrats sont dans la [spécification technique](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md).

## Install

Vous avez besoin de Node.js 22.12 ou plus récent. Vérifiez Node.js avec `node --version`.

```bash
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` demande une langue et affiche les packs déjà installés. Choisissez les packs à conserver. Setup installe tout pack que vous ajoutez et retire tout pack que vous décochez. Vous pouvez sélectionner plus d'un pack. Exécutez à nouveau `zealakit setup` pour changer les packs installés.

Claude, Codex, DSH, Antigravity et Grok utilisent un plugin. Installez-le pour un hôte, ou installez chaque hôte détecté :

```bash
zealakit plugin install claude
zealakit plugin install
```

Pour un agent qui n'est pas dans cette liste, installez le skill dans le dossier du projet :

```bash
zealakit skill install
```

## Quick start

Ouvrez le dossier du projet dans l'agent.

Collez cette invite :

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

D'autres invites sont dans [Modèles de prompts](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.fr-FR.md).

Lorsque l'agent affiche le plan, approuvez-le ou demandez un changement. Lorsque l'agent vous donne la commande de démarrage, exécutez-la. Pour cet exemple :

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` affiche une URL locale. Ouvrez cette URL dans un navigateur.

## Use as AI plugin

Après `zealakit plugin install`, Claude, Codex, DSH, Antigravity et Grok peuvent exécuter les commandes d'étape `/zlk-*`. Ajoutez la demande sur la même ligne. Vous pouvez commencer par :

```text
/zlk-analyze Write the product facts for a todo app
```

| Commande | Ce que fait l'agent |
| --- | --- |
| `/zlk-analyze` | Écrit la découverte et l'analyse métier sous `docs/product/` |
| `/zlk-plan` | Écrit le plan par phases et s'arrête pour votre approbation |
| `/zlk-uxui` | Écrit une spécification UX/UI texte. A besoin de `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Prévisualise le changement de code, attend l'approbation, puis écrit et vérifie. L'agent demande avant d'utiliser `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | Prépare la spécification d'image et le plan d'assets. A besoin de `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Prépare le storyboard vidéo. A besoin de `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Prépare la feuille de cues audio. A besoin de `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Crée le modèle 3D à partir de l'analyse et du plan approuvés. Utilise un plugin, skill ou outil 3D existant lorsqu'il y en a un. Suggère Sculta seulement lorsqu'il n'y en a aucun |
| `/zlk-review` | Écrit le rapport de revue |
| `/zlk-workflow` | Exécute les étapes sélectionnées à partir d'une analyse partagée |

> Note pour Claude et Codex : Claude utilise `/zealakit:analyze` et conserve encore l'ancien nom `/zealakit:zlk-analyze`. Codex utilise `$zlk-analyze` et `$analyze`. Si Codex utilise le nom du plugin, tapez `$zealakit:zlk-analyze` ou `$zealakit:analyze`. Si une commande manque, démarrez une nouvelle session d'agent.

## With the CLI

Exécutez ces commandes depuis un dossier vide.

```bash
zealakit create my-app -t vite-react --dry-run
```

Un aperçu réussi se termine par `No files were written.` Créez le projet, puis vérifiez-le :

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
cd my-app
pnpm install
zealakit check
```

## Agent support

| Surface | Ce que reçoit l'agent |
| --- | --- |
| Plugin de l'hôte | Claude, DSH, Antigravity et Grok chargent les commandes `/zlk-*`. Codex charge les mêmes étapes comme skills. DSH charge aussi le client MCP. |
| Skill | `.agents/skills/zealakit/` demande à l'agent de prévisualiser, d'attendre l'approbation et de vérifier. |
| MCP | `mcp --root .` expose 17 outils dans ce dossier. |
| CLI | Les mêmes commandes, avec une sortie JSON pour l'étape suivante. |

Le plugin appelle le CLI local. Il n'embarque pas les templates, les recipes ni le binaire Zealakit. Vous approuvez toujours le plan, la capture d'écran et la vidéo.

## Commands

| Commande | Ce qu'elle fait |
| --- | --- |
| `create` | Prévisualise ou écrit un projet à partir d'un template |
| `add` | Prévisualise ou applique des recipes |
| `recipe resolve` | Trouve une recipe compatible pour un intent |
| `check` | Vérifie la structure du projet, les skills et les règles env |
| `setup` | Affiche les packs installés, puis ajoute ou retire des packs |
| `plugin install` | Installe un plugin d'hôte |
| `skill install` | Écrit le router skill dans le projet |
| `mcp` | Démarre le serveur MCP limité à la racine |
| `review` | Vérifie et enregistre les livrables de la feature |
| `workflow --summary` | Affiche l'état de la feature et l'action suivante |

Les flags complets sont dans la [référence CLI](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md). Les templates et recipes sont dans [Templates et recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md).

## Configuration

Un projet généré enregistre `schemaVersion`, `kitVersion`, `ecosystem`, `template`, `recipes`, `requestedRecipes` et `createdAt` dans `zealakit.json`. `--no-manifest` ignore ce fichier. Les valeurs par défaut du CLI se chargent depuis le `config.json` de l'utilisateur, `./zealakit.config.json` ou `--config <file>`. Le fichier utilisateur se trouve dans `$ZEALAKIT_CONFIG_DIR`, sinon `$XDG_CONFIG_HOME/zealakit`, sinon `~/.config/zealakit`.

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| Code | Signification |
| --- | --- |
| `0` | Succès, ou invite interactive annulée |
| `1` | Erreur interne inattendue |
| `2` | Usage invalide |
| `3` | Échec de validation, de compatibilité, de sécurité ou de check |

## License

Le CLI, les schémas et les skills fournis utilisent [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). Les templates et recipes utilisent [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). Voir [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
