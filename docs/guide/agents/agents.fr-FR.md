# Travailler avec un agent IA

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [Parcours de fonctionnalité](../feature/feature.fr-FR.md)

Installez d'abord le CLI, comme décrit dans [Démarrer](../../overview/overview.fr-FR.md#install). Donnez à l'agent le chemin du projet, l'id de fonctionnalité et la commande suivante. Collez tout le dépôt seulement lorsqu'une passation courte ne suffit pas. Demandez le paquet de workflow complet seulement lorsque le résumé est bloqué ou omet une référence dont vous avez besoin.

## Utiliser comme plugin IA

Claude, Codex, DSH, Antigravity et Grok utilisent un plugin :

```bash
zealakit plugin install claude
zealakit plugin install
```

Pour un agent qui n'est pas dans cette liste, installez le skill dans le dossier du projet :

```bash
zealakit skill install
```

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

Vous décidez toujours du produit, vous approuvez le plan, et vous revoyez toute capture d'écran ou vidéo.

## Résumé compact

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Le résumé JSON vérifié pour Contact Desk est resté sous le budget de 4096 octets, y compris le saut de ligne final. L'implémentation plafonne le résumé sérialisé à 4096 octets UTF-8. Lorsqu'un champ ne tient pas, le résumé incrémente `omittedCount` et omet des références, des chemins de preuves ou des diagnostics. Il conserve le statut et l'action suivante lorsque ceux-ci tiennent encore.

`workflow --feature F-EXPORT --json` sans `--summary` se termine avec `2` et demande les deux flags.

Forme illustrative, pas un paquet complet :

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` peut être `pending`, `stale`, `verified`, `ready` ou `blocked`. `blocked` signifie que le workflow s'est arrêté, y compris lorsqu'un pack requis manque. Un artefact stale est un problème de revue, pas la preuve que le résumé lui-même n'a pas pu s'exécuter.

## Invite réutilisable

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## Portée des recipes

`recipe resolve fetch-client` peut choisir `axios` pour un template client compatible. `recipe resolve relational-storage` peut choisir `drizzle-orm` pour un template serveur ou hybride compatible, et il rapporte encore le travail manuel de base de données. Aucun de ces résultats ne signifie que chaque template prend en charge cette recipe. Prévisualisez avec `add <recipe> --dry-run` et lisez les raisons de rejet avant d'appliquer quoi que ce soit.

Suivant : [vérifier les livrables](../deliverables/deliverables.fr-FR.md).
