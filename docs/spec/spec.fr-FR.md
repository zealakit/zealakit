# Spécification technique de Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout :** `1.0.0-beta.13` non publié. Les résultats métier sont dans les [exigences métier](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md).

Zealakit est conçu pour soutenir un agent de codage IA. L'agent lit les faits projet, prévisualise un changement, attend votre approbation, écrit les fichiers et vérifie le résultat. Le CLI, le plugin hôte, le skill et le serveur MCP sont les moyens par lesquels cet agent atteint le même moteur local. Vous pouvez aussi exécuter le CLI vous-même.

Cette page décrit ce que le checkout actuel peut faire. Le paquet npm publié est `1.0.0-beta.12`. Ce paquet n'inclut pas l'installation de plugin ni les commandes produit ci-dessous. Compilez ce checkout avant d'utiliser ces fonctionnalités. Le parcours est [Suivre une fonctionnalité](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.fr-FR.md). La passation à l'agent est [Travailler avec un agent IA](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.fr-FR.md).

## Comment l'agent est soutenu

| Surface | Qui l'utilise | Ce qu'elle donne à l'agent |
| --- | --- | --- |
| Plugin hôte | Claude, Codex, DSH, Antigravity ou Grok | Une installation locale qui oriente l'hôte vers le CLI Zealakit et le serveur MCP |
| Skill | Un agent hors de cette liste d'hôtes, ou un projet qui a besoin du skill routeur | Des instructions dans `.agents/skills/zealakit/` pour prévisualiser, approuver, créer et vérifier |
| Serveur MCP | Un éditeur qui peut appeler des outils | 17 outils confinés à la racine pour planifier, créer, ajouter et vérifier |
| CLI | L'agent ou vous | Les mêmes commandes, y compris une sortie JSON pour l'étape suivante |

Le plugin n'embarque pas les templates, les recipes ni le binaire Zealakit. Il appelle la commande locale `zealakit`. L'agent prévisualise toujours les écritures, demande l'approbation et s'arrête lorsqu'un pack manque. Vous approuvez toujours le plan, la capture d'écran et la vidéo.

## Installer les packs

`npm install --global zealakit` installe le CLI. `zealakit setup` demande l'anglais ou le vietnamien, affiche les packs déjà installés, et conserve les packs que vous sélectionnez. Il installe un pack sélectionné qui manque et retire un pack décoché que setup a installé. Les identifiants de pack sont `coding`, `uxui`, `multimedia` et `3d`. `zealakit setup --all` conserve chaque pack. `zealakit setup --packs coding,uxui` conserve cette liste. `zealakit setup --packs none` retire chaque pack que setup a installé.

## Installer le plugin

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` indique si chaque hôte pris en charge est présent. `plugin install <host>` installe un hôte. `plugin install` sans hôte installe chaque hôte détecté. Les hôtes pris en charge sont `claude`, `codex`, `dsh`, `antigravity` et `grok`. Les alias `claude-code`, `deepseek` et `agy` sélectionnent les mêmes hôtes.

| Hôte | Ce que le plugin installé connecte |
| --- | --- |
| `claude` | Le serveur MCP, 10 commandes `/zlk-*`, et les mêmes commandes sans le préfixe `zlk-` |
| `codex` | Le serveur MCP, un skill Zealakit court, les skills de commande `/zlk-*`, et les mêmes skills de commande sans le préfixe `zlk-` |
| `antigravity` | La configuration MCP, un skill Zealakit court, et les skills de commande `/zlk-*` copiés à l'installation |
| `dsh` | Le client MCP qui démarre `zealakit mcp --root .`, et les 10 commandes `/zlk-*` |
| `grok` | Le serveur MCP et les commandes `/zlk-*` copiées à l'installation |

`--dry-run` affiche le plan et ne change rien. `--force` réinstalle un plugin déjà présent. `--profile <name>` sélectionne un profil DSH. Sans `--profile`, l'installation DSH utilise chaque profil existant, ou `web` lorsqu'aucun profil n'existe. Un hôte inconnu se termine avec `2`. Une commande d'hôte manquante, ou une installation d'hôte échouée, se termine avec `3`.

Les plugins Claude et Grok ne livrent pas de skill Zealakit. Codex et Antigravity livrent un skill Zealakit court qui dit à l'agent d'utiliser le CLI local et le serveur MCP. L'installation DSH active ce client MCP et enregistre les 10 commandes `/zlk-*`. Le skill routeur complet vient de `zealakit skill install`. DSH lit ce skill dans le dossier `.agents/skills` du projet.

## Skill et MCP pour les autres agents

Pour un agent qui n'est pas dans la liste des plugins, installez le skill routeur dans le projet :

```bash
zealakit skill install
```

Cette commande écrit `.agents/skills/zealakit/SKILL.md`, `reference.md` et `manifest.json`. Le skill dit à l'agent de prévisualiser avant d'écrire, d'attendre à la porte d'approbation, et d'éviter d'installer un pack manquant. Un projet créé reçoit aussi ses propres skills de structure, comme `project-structure`, `reactjs` et `solid` sur `vite-react`. Ces skills de scaffold décrivent où les fichiers appartiennent après `create`. Ils sont séparés du skill routeur.

Un éditeur peut appeler le même moteur via MCP :

```bash
zealakit mcp --root .
```

Le serveur reste à l'intérieur de `--root`. Les outils d'écriture exigent un `planToken` issu d'une prévisualisation antérieure. `create` et `create_stack` exigent aussi `confirm: true`. `--read-only` désactive les outils d'écriture. Les détails sont dans le [guide MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md).

## Commandes que l'agent ou vous pouvez exécuter

| Commande | Ce qu'elle fait | Ce qu'elle écrit |
| --- | --- | --- |
| `zealakit create` | Génère un projet à partir d'un template | Les fichiers du projet après votre confirmation ou le passage de `-y` |
| `zealakit recipe resolve <intent>` | Trouve une recipe compatible pour une intention | Rien |
| `zealakit add <recipe> --dry-run` | Prévisualise le changement de la recipe | Rien |
| `zealakit review --init-artifacts <id>` | Crée la liste de livrables par défaut pour une fonctionnalité | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | Exécute les contrôles intégrés pour cette fonctionnalité | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | Accepte un contrôle réussi pour les fichiers actuels | Les preuves acceptées et les empreintes de l'inventaire |
| `zealakit workflow --summary --feature <id>` | Affiche le statut et l'action suivante | Rien |

`zealakit add <recipe>` applique la recipe prévisualisée. `--dry-run` avec `--init-artifacts` liste les chemins par défaut et n'écrit rien. `--summary` et `--feature` sont exigés ensemble. L'agent doit suivre `nextAction` et n'ouvrir que le fichier ou le skill référencé.

## Enregistrer les faits produit

Placez les faits approuvés dans `docs/product/context.json`. Zealakit lit ce fichier. Il ne crée pas le fichier pour vous. L'exemple Contact Desk est `tests/fixtures/product-factory/contact-desk/context.json`.

Le fichier suit [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json) :

| Champ                | Règle                               |
| -------------------- | ----------------------------------- |
| `schemaVersion`      | `1`                                 |
| `productId`          | Texte obligatoire, jusqu'à 64 caractères |
| `audience`           | Texte obligatoire, jusqu'à 512 caractères |
| `brand.primaryColor` | `#RRGGBB`                           |
| `brand.voice`        | Texte obligatoire, jusqu'à 512 caractères |
| `terminology`        | Jusqu'à 32 paires de terme et définition |
| `features`           | De 1 à 100 fonctionnalités avec des ID uniques |

Chaque fonctionnalité a `id`, `label`, `status` et `acceptance`. `status` est `proposed` ou `released`. Utilisez un ID stable tel que `F-EXPORT`. Le fichier doit rester dans le projet et faire au plus 256 KiB.

Une commande qui a besoin de ce fichier se termine avec `3` lorsque le fichier est absent, illisible, invalide, ou ne contient pas l'ID de fonctionnalité demandé. `zealakit workflow` sans `--summary` s'exécute encore lorsque le fichier est absent.

## Choisir une recipe

Exécutez ceci dans un projet qui a `zealakit.json` :

```bash
zealakit recipe resolve fetch-client --json
```

Sur `vite-react`, le résultat vérifié choisit `axios` et vous dit de le prévisualiser :

```bash
zealakit add axios --dry-run
```

`fetch-client` est une intention, pas un ID de recipe. Sur le même projet `vite-react`, `relational-storage` rejette `drizzle-orm` parce que cette recipe ne prend pas en charge un template client. Resolve n'installe pas et n'applique pas la recipe. Une recipe correspondante définit `chosenId`. Plusieurs correspondances laissent `chosenId` à `null` jusqu'à ce que vous en choisissiez une. Une intention inconnue se termine avec `0` et `chosenId` défini à `null`, donc lisez `nextAction`. Un dossier sans `zealakit.json` valide se termine avec `3`.

Une recipe correspondante reste `pending`. Resolve ne la marque pas comme vérifiée.

## Vérifier les livrables

Le projet a besoin de `docs/product/context.json` et d'un ID de fonctionnalité issu de ce fichier.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

La liste par défaut pour une fonctionnalité est :

| ID           | Kind         | Path                      | Dépend de      |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | none           |
| `guide`      | `guide`      | `docs/user/export.md`     | none           |
| `page`       | `page`       | `docs/launch/index.html`  | none           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init conserve un inventaire qui existe déjà. Si cet inventaire n'a pas d'entrée pour la fonctionnalité demandée, init se termine avec `3` et n'écrit rien. Dry-run utilise le même contrôle. L'inventaire suit [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) et peut aussi contenir une entrée `scene`.

`--check-artifacts` écrit le résultat de contrôle actuel et se termine avec `3` tant qu'un contrôle n'est pas `pass`. Les fichiers manquants restent `pending`.

| Kind            | Contrôle intégré                                                 |
| --------------- | ---------------------------------------------------------------- |
| `app`           | Le fichier d'entrée est lisible et ses fichiers de bundle locaux existent |
| `guide`, `page` | Le fichier contient le libellé exact de la fonctionnalité publiée |
| `screenshot`    | Le fichier est un PNG qui peut être décodé                       |
| `video`         | Le fichier est un WebM qui peut être décodé et dure de 5 à 30 secondes |
| `scene`         | Le fichier de scène passe la spécification de scène et les budgets d'assets |

Les contrôles de capture d'écran et de vidéo ont besoin de FFmpeg et ffprobe. Sans ces outils, le contrôle média reste `pending`. Zealakit ne compare pas le CSV exporté. Vous comparez ce fichier vous-même.

N'acceptez un résultat réussi qu'après que le contrôle correspond aux fichiers actuels :

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`, `guide` et `page` utilisent `--record-artifact` sans `--approve-creative`. La capture d'écran, la vidéo et la scène ont besoin de `--approve-creative` après que vous avez revu le fichier. L'agent doit vous demander avant d'utiliser ce flag. Enregistrer avant un contrôle réussi se termine avec `3` et `Current evidence is missing, stale or incomplete.`

| Statut | Signification |
| --- | --- |
| `pending` | La sortie est manquante, ou elle n'a pas encore été acceptée |
| `stale` | Une entrée a changé après l'acceptation, y compris le libellé de fonctionnalité, les champs de marque, le kind, le path, ou une dépendance |
| `review-required` | Le fichier de sortie a changé après l'acceptation |
| `verified` | Les fichiers actuels correspondent au contrôle accepté |

Zealakit conserve un fichier modifié. Il ne recompile pas l'application, n'écrit pas le guide, et ne capture pas la capture d'écran ou la démo.

## Reprendre avec un résumé court

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Le résumé suit [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json). Il rapporte `status`, `nextAction`, les `refs` locales, et les fichiers de preuves existants. Sans `--json`, il affiche le statut, la première référence et l'action suivante. C'est la passation que l'agent lit avant de charger un paquet plus large.

| Statut     | Signification                                              |
| ---------- | ---------------------------------------------------------- |
| `blocked`  | Le contexte est manquant ou invalide, ou le workflow s'est arrêté |
| `stale`    | Un livrable est `stale` ou `review-required`               |
| `pending`  | Un livrable a encore besoin de travail ou d'acceptation    |
| `verified` | Chaque livrable de cette fonctionnalité est vérifié        |
| `ready`    | Cette fonctionnalité n'a encore aucun enregistrement de livrable |

Un `docs/product/context.json` manquant renvoie `blocked` et se termine avec `3`. Un résumé en attente peut se terminer avec `0`. Le JSON reste dans 4096 octets UTF-8, y compris le saut de ligne final. Si le résumé doit omettre une référence, il augmente `omittedCount`. Le résumé ne crée pas de fichiers, ne recompile pas l'application, et n'approuve pas une capture d'écran ou une vidéo.

## Parcourir une fonctionnalité

1. Connectez l'agent avec un plugin, le skill ou MCP.
2. Créez ou ouvrez le projet, puis écrivez `docs/product/context.json` avec la fonctionnalité approuvée.
3. Exécutez `zealakit workflow --summary --feature F-EXPORT --json` et suivez `nextAction`.
4. Prévisualisez et créez la liste de livrables avec `review --init-artifacts`.
5. Compilez l'application, écrivez le guide et la page de lancement, et capturez la capture d'écran et la démo.
6. Exécutez `review --check-artifacts --feature F-EXPORT`, puis enregistrez chaque livrable réussi.
7. Comparez vous-même le CSV exporté avec les contacts attendus.
8. Après un renommage ou un changement de fichier, vérifiez et enregistrez à nouveau les livrables concernés.

## Limites actuelles

Zealakit soutient l'agent de codage avec une organisation de projet, des faits approuvés, une courte étape suivante et des contrôles hors ligne. L'agent ou vous implémentez toujours le produit, capturez les médias, approuvez les fichiers créatifs et publiez le résultat. Zealakit n'héberge pas de modèle et ne publie pas le produit.
