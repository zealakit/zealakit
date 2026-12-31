# Vérifier les livrables

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [Passation à l'agent](../agents/agents.fr-FR.md)

Les fichiers générés ne sont pas des preuves revues. Un contrôle écrit `docs/product/evidence/<id>.json`. L'acceptation écrit `docs/product/evidence/<id>.accepted.json` et met à jour les empreintes dans `docs/product/artifacts.json`.

## Initialiser et vérifier

Le projet a besoin de `docs/product/context.json` et d'un id de fonctionnalité issu de ce fichier.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run affiche l'inventaire et n'écrit rien. La forme d'écriture crée `docs/product/artifacts.json` lorsqu'il manque. Si l'inventaire existe déjà et ne couvre pas la fonctionnalité, l'initialisation se termine avec `3` et `Artifact inventory does not include feature <id>.` et n'écrit rien.

`--check-artifacts` écrit les preuves techniques actuelles. Les sorties manquantes restent `pending`. La commande se termine avec `3` tant qu'un contrôle n'est pas `pass`.

## Accepter, résultats stale et revue créative

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

N'enregistrez qu'après que le contrôle correspondant a réussi pour les octets actuels. Enregistrer `app` avant un contrôle réussi se termine avec `3` et `Current evidence is missing, stale or incomplete.`

Un artefact accepté devient `stale` lorsque ses entrées changent, y compris `kind`, `path`, les entrées de fonctionnalité, ou une empreinte amont. Il devient `review-required` lorsque les octets de sortie changent. Relancez le contrôle, inspectez la nouvelle sortie, et enregistrez à nouveau.

Les artefacts de capture d'écran, de vidéo et de scène ont besoin d'une décision humaine :

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

Ne laissez pas un agent ajouter `--approve-creative`. Revoyez d'abord l'image ou l'enregistrement. Les statuts du CLI sont `pending`, `stale`, `review-required` et `verified`. Il n'y a pas de statut pending-review séparé.

## Capture d'écran, vidéo ou CSV manquant

| Sortie manquante | Que faire |
| --- | --- |
| `dist/index.html` | Compilez l'application, puis vérifiez à nouveau `app` |
| Guide ou page de lancement | Écrivez le libellé de la fonctionnalité publiée dans ce fichier, puis vérifiez à nouveau |
| `docs/launch/export.png` | Capturez la vraie interface et enregistrez ce PNG, puis vérifiez `screenshot` |
| `docs/launch/export.webm` | Enregistrez un clip de 5–30 secondes de l'export, puis vérifiez `demo` |
| CSV | Exécutez l'export de l'application et comparez le fichier téléchargé avec les contacts attendus, y compris le nom accentué et la virgule dans la société |

Un contrôle en attente est l'action suivante. Ce n'est pas une revue réussie.

Suivant : [dépannage](../troubleshoot/troubleshoot.fr-FR.md).
