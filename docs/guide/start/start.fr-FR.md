# Démarrer avec Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [Guides utilisateur](../README.md)

Zealakit crée un projet à partir d'un template et d'un ensemble de recipes. Installez-le d'abord. Ensuite utilisez-le avec un agent de codage IA, ou exécutez vous-même les mêmes commandes.

Ce checkout documente `1.0.0-beta.13`. Le paquet npm public `zealakit` est encore `1.0.0-beta.12`. Après l'installation, `zealakit --version` indique quelle version vous avez. Les commandes de cette page ont besoin de `1.0.0-beta.13`.

## Décider de l'utiliser

Utilisez Zealakit lorsque vous voulez le même scaffold, le même ensemble de recipes et les mêmes contrôles hors ligne sur des exécutions d'agent répétées. Une modification ponctuelle dans un dépôt existant peut rester hors de Zealakit lorsque ce dépôt doit rester non décrit par le kit.

| Élément | Ce qu'il fait | Comment l'obtenir |
| --- | --- | --- |
| CLI `zealakit` | Prévisualiser et créer des projets, ajouter des recipes, vérifier la structure, revoir les artefacts | `npm install --global zealakit` |
| MCP | Permet à un éditeur d'appeler les mêmes outils de planification et de contrôle via stdio | `zealakit mcp --root .` une fois le CLI disponible |
| Skills | Instructions courtes qu'un agent peut charger pour le scaffold et la revue | Inclus sous `skills/` ; installer avec `zealakit skill install` |
| Plugin hôte | Permet à Claude, Codex, DSH, Antigravity ou Grok de charger les commandes Zealakit et le serveur MCP | `zealakit plugin install` ou `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Contrats partagés pour les chemins, les artefacts et les satellites | Paquet de workspace dans ce checkout ; non publié sur npm |
| Pack coding | Templates et recipes | `@zealakit/zlk-pack-coding`, installé par `zealakit setup`, non publié |
| Pack UX/UI | Spécifications texte et audits | `@zealakit/zlk-pack-uxui`, installé par `zealakit setup`, non publié |
| Pack multimédia | Spécifications d'image, de vidéo et d'audio | `@zealakit/zlk-pack-multimedia`, installé par `zealakit setup`, non publié |
| Pack 3D | Spécifications de scène, fichiers de construction de modèle et audits de budget | `@zealakit/zlk-pack-3d`, installé par `zealakit setup`, non publié |

`npm install --global zealakit` installe le CLI. Exécutez `zealakit setup` pour choisir une langue, revoir les packs déjà installés, et conserver, ajouter ou retirer des packs. Le CLI peut prévisualiser et générer le scaffold lorsqu'un pack manque. Une commande de pack s'arrête lorsque ce pack manque. Node.js, pnpm et toute chaîne d'outils d'écosystème restent externes.

Une personne décide toujours de la promesse produit, approuve une capture d'écran ou une vidéo, et autorise la publication.

## Installer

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

## Obtenir le premier résultat utile

### Avec un agent IA

Ouvrez le dossier du nouveau projet dans votre agent de codage IA.

Collez cette invite :

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Lorsque l'agent affiche le plan, approuvez-le ou demandez un changement. Lorsque l'agent vous donne la commande de démarrage, exécutez-la. Pour cet exemple :

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` affiche une URL locale. Ouvrez cette URL dans un navigateur.

Après `zealakit plugin install`, l'hôte peut exécuter une commande d'étape. Ajoutez la demande sur la même ligne :

```text
/zlk-analyze Write the product facts for a todo app
```

La liste des commandes et les noms Claude et Codex sont dans [Travailler avec un agent IA](../agents/agents.fr-FR.md).

### Avec le CLI

Commencez dans un répertoire de travail vide.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

Résultat vérifié : sortie `0`, un aperçu intitulé `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` marquée auto, et la ligne `No files were written.` Le répertoire d'aperçu reste vide.

`create` n'a pas d'option `--cwd`. Exécutez-la depuis le répertoire de travail qui doit recevoir le projet.

Appliquez le même plan seulement lorsque vous voulez des fichiers sur le disque :

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

Cela écrit `~/zealakit-preview/contact-preview/`, y compris `zealakit.json`, les fichiers source et les fichiers de skill agent. Cela saute l'installation des paquets et le premier commit git lorsque vous passez `--no-install` et `--no-git`. Vérifiez le succès avec :

```bash
zealakit check ~/zealakit-preview/contact-preview
```

Récupération :

| Ce que vous voyez | Que faire |
| --- | --- |
| `unknown option '--cwd'` sur `create` | `cd` dans le répertoire de travail et exécutez à nouveau `create` |
| L'aperçu dit que la destination n'est pas vide | Choisissez un nouveau nom de projet, ou passez `--force` seulement après avoir inspecté le répertoire |
| `zealakit` est introuvable | Exécutez `npm install --global zealakit`, puis ouvrez un nouveau terminal |
| `zealakit --version` affiche `1.0.0-beta.12` | Le npm public installe encore cette version. Le choix de packs par `setup`, `plugin install` et `recipe resolve` ont besoin de `1.0.0-beta.13` |

Suivant : [suivre une fonctionnalité](../feature/feature.fr-FR.md).
