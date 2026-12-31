# Suivre une fonctionnalité

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [Démarrer](../../overview/overview.fr-FR.md#install)

Ce parcours utilise le fixture Contact Desk dans `tests/fixtures/product-factory/contact-desk`. L'id de la fonctionnalité publiée est `F-EXPORT`. Son libellé est `Export contacts to CSV`. `F-SYNC` est proposé et reste hors du texte de lancement.

Le fixture fournit le brief, `context.json`, le CSV attendu, le quickstart et la page de lancement. Il ne remplace pas l'application que vous devez encore implémenter. Un scaffold `vite-react` neuf ne contient pas le bouton d'export ni `contacts.csv`.

Gardez cet exemple dans un répertoire jetable. Ne pointez pas les commandes vers un checkout de démo personnel.

## Préparer l'exemple

Installez le CLI comme décrit dans [Démarrer](../../overview/overview.fr-FR.md#install). Le fixture Contact Desk se trouve dans le dépôt Zealakit. Remplacez `/path/to/zealakit` par le chemin de ce dépôt. Ensuite :

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` est l'enregistrement de fonctionnalité. Lisez `features` et utilisez un id qui y existe. L'id publié de ce fixture est `F-EXPORT`. N'inventez pas d'id.

Vous implémentez encore la liste de contacts et l'export CSV dans l'application, puis vous la compilez pour que `dist/index.html` existe. Le guide, la page de lancement, la capture d'écran et la démo sont des sorties séparées. La capture d'écran et la vidéo ont besoin d'une vraie capture après que l'interface s'exécute.

## Résoudre une recipe

Depuis le projet généré :

```bash
zealakit recipe resolve fetch-client --json
```

Sur `vite-react`, le résultat vérifié choisit `axios`. `fetch-client` est une intention, pas un id de recipe. Prévisualisez la recipe avant de l'appliquer :

```bash
zealakit add axios --dry-run
```

L'aperçu vérifié ajoute `src/lib/fetcher/index.ts` et `axios` dans `package.json`. Il n'installe pas le paquet.

`relational-storage` sur le même projet `vite-react` rejette `drizzle-orm` parce que cette recipe ne prend pas en charge la portée client. Sur un projet `hono`, `relational-storage` choisit `drizzle-orm` et liste encore une étape manuelle de base de données. Ce pilote n'est pas une prise en charge de chaque template.

Une intention inconnue se termine avec `0` et `chosenId` défini à `null`. Lisez `nextAction` au lieu de traiter la sortie `0` comme une correspondance.

## Revoir les artefacts et reprendre

Prévisualisez l'inventaire, puis écrivez-le :

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

Le dry run affiche cinq entrées et n'écrit rien : `app`, `guide`, `page`, `screenshot` et `demo`. La forme d'écriture crée `docs/product/artifacts.json`.

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

Avant que ces fichiers existent, chaque contrôle est `pending` et la commande se termine avec `3`. Après que les sorties existent, enregistrez un artefact déterministe réussi avec `review --record-artifact <id>`. Une capture d'écran ou une vidéo a aussi besoin de votre `--approve-creative` après que vous l'avez revue. Le parcours dans [Vérifier les livrables](../deliverables/deliverables.fr-FR.md) couvre les résultats stale et les captures manquantes.

Reprenez à partir du résumé compact :

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` et `--feature` sont exigés ensemble. Le résumé nomme l'action suivante. Il ne recompile pas l'application et n'approuve pas les fichiers créatifs.

Suivant : [travailler avec un agent IA](../agents/agents.fr-FR.md).
