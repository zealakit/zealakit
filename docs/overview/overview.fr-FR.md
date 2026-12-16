# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Échafaudage de projets multilingages léger et garde-fous d'architecture pour agents IA et développeurs.**

Choisissez un modèle, ajoutez uniquement ce dont vous avez besoin et obtenez un dépôt autonome avec dépendances, scripts et règles claires pour les agents — sans démon en arrière-plan, sans manifeste de workspace superflu et sans conflit avec vos outils IA existants.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Important** Zealakit est un outil d'assistance à l'échafaudage et aux garde-fous d'architecture — les résultats générés par l'IA dépendent encore fortement du modèle sous-jacent et de l'effort de raisonnement. Une revue et une vérification humaines restent indispensables avant d'adopter ou de livrer du code généré, des décisions d'architecture ou des dépendances, et chaque équipe doit évaluer si l'arborescence et les conventions de Zealakit conviennent à sa base de code et à ses standards d'ingénierie avant de l'adopter.

---

## Install

```bash
npm install --global zealakit@beta
```

Ou exécutez-le à la demande sans installation globale :

```bash
npx zealakit@beta create
```

Nécessite **Node.js 22.12+** (voir [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) pour les chaînes d'outils Go, Python et Rust).

---

## Quick start

### With your AI coding assistant

1. Installez globalement (`npm install --global zealakit@beta`) ou connectez MCP (`zealakit mcp --root .`).
2. Décrivez ce que vous souhaitez en langage naturel :

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

Consultez [Modèles de Prompts](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.fr-FR.md) pour des modèles de prompts prêts à copier pour SPA, applications full-stack, monorepos, desktop (Tauri v2), APIs backend, Python IA/données et CLI Rust.

### With the CLI

```bash
zealakit create                              # configuration interactive
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # prévisualise les recettes avant application
zealakit check                               # vérifie la structure, les skills, i18n et .env
```

Après génération, démarrez votre application vous-même dans `<project-name>/` :

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Clarifier (`grill-me`) :** Lorsqu'un prompt est sous-spécifié, l'agent pose 3 à 4 courtes questions à choix multiples (incluant le choix du kit UI, par défaut **Zealakit Headless `@zealakit/*`**) au lieu de deviner silencieusement.
2. **Approbation du plan (`system-design`) :** Avant de créer des fichiers, l'agent présente un tableau compact **System Design & Tech Stack** et attend votre validation en une étape.
3. **Génération propre :** Les projets sont créés dans leur propre répertoire `<project-name>/` (avec `pnpm`, des valeurs `.env` actives, un `.env.example` avec clés uniquement, i18n/layouts câblés et `.agents/skills/*` par workspace). Les projets non liés dans un même chat restent isolés.
4. **Vérification statique :** Avant de terminer, l'agent exécute `zealakit check`, audite `.agents/skills/*` et lance `oxlint --deny-warnings`, `oxfmt --check`, `typecheck` et `build` — vous laissant démarrer et tester l'application en direct.

---

## Commands

Points d'entrée principaux du CLI (options complètes, stacks, commandes `skill`/`tools` de Lighthouse et exemples dans [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) et [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md)) :

- `zealakit create [name]` — génère des dépôts simples ou `--stack` (`monorepo` / `polyrepo`), avec `--dry-run` et `--json`
- `zealakit add <recipes...>` — fusionne de nouvelles recettes en toute sécurité dans un projet existant
- `zealakit check` / `doctor` / `outdated` — audite la structure, les skills, `.env`, les dépendances et les chaînes d'outils
- `zealakit skill` / `tools` / `info` — gère les skills intégrés/progressifs, les outils externes Lighthouse et les métadonnées du registre

---

## Configuration

Chaque projet généré enregistre `kitVersion`, `template`, `recipes` et `createdAt` dans `zealakit.json` (avec `$schema` pointant vers `./node_modules/zealakit/schema/zealakit.schema.json` en local, ou l'URL figée par `kitVersion`). Les valeurs par défaut globales/locales du CLI (`pm`, `git`, `install`) se chargent depuis `~/.config/zealakit/config.json`, `./zealakit.config.json` ou `--config <file>` — voir [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) et [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) / [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md).

---

## Exit codes

`0` = succès / prompt annulé · `1` = erreur interne · `2` = usage invalide · `3` = échec de validation ou de `zealakit check`. Voir [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) et [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md).

---

## Limitations & sizing guidance

- **Pas un générateur d'applications autonome en un seul coup :** Zealakit fournit une structure propre, un câblage initial et des garde-fous, mais la qualité du résultat dépend fortement du contexte métier fourni — et les réponses des agents IA peuvent varier selon le modèle et l'effort de raisonnement.
- **Décrivez votre domaine réel et votre échelle :** Partagez vos workflows métier réels ainsi que l'échelle actuelle et future (prototype/outil interne vs système multi-utilisateurs à forte concurrence). Un contexte clair évite à la fois le **over-engineering** (complexité et coûts inutiles) et le **under-sizing** (raccourcis difficiles à faire évoluer ensuite).

---

## FAQs

**Zealakit installe-t-il les dépendances ou démarre-t-il l'application automatiquement ?** En mode interactif, il demande avant d'installer ; avec `-y` ou `--json`, il ignore l'installation sauf si `--install` est passé. Les agents exécutent les vérifications statiques et de build, puis vous donnent la commande exacte (`pnpm dev`, etc.) pour démarrer l'application vous-même.

**Zealakit m'enferme-t-il dans son runtime ou écrase-t-il mes règles d'éditeur ?** Non. Les projets générés n'ont aucune dépendance runtime envers Zealakit, et Zealakit ne modifie jamais `.claude/`, `.cursor/rules/` ni vos autres configurations d'outils.

**Puis-je choisir plusieurs linters, bibliothèques d'état ou kits UI ?** Les catégories exclusives n'autorisent qu'un seul choix (`oxc`, `biome`, `eslint` ; kits UI ; gestion d'état). Les recettes non exclusives (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) se combinent librement.

**Zealakit prend-il en charge les monorepos et les stacks multilingages ?** Oui — utilisez `--stack web=next,api=hono` (`monorepo` par défaut avec `pnpm` workspaces et option `--turbo`, ou `--mode polyrepo` pour des dépôts frères Node/Go/Python/Rust).

---

## License

- **Core CLI, scaffolder, schémas & `skills/` :** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (voir [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)) — utilisation commerciale et communautaire libre avec contributions selon la Section 5, concession explicite de brevets avec résiliation en cas de litige, attribution/mention des modifications et non-cession des marques (`zealakit skill install` / `add` copie des guides markdown Apache-2.0 dans `.agents/skills/`). Les contributions exigent la signature [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md).
- **Modèles (`templates/`) et recettes (`recipes/`) :** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)), afin que les projets générés n'aient aucune obligation `NOTICE` Apache-2.0.

Source : [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
