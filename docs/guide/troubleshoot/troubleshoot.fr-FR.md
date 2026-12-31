# Dépanner et contribuer

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [Livrables](../deliverables/deliverables.fr-FR.md)

| Symptôme | Cause probable | Commande suivante |
| --- | --- | --- |
| `satellite_missing` et sortie `3` | Le pack n'est pas installé à côté du CLI ou dans le magasin d'outils utilisateur | Lisez le diagnostic, puis exécutez `zealakit setup` et conservez ce pack. Les paquets de pack beta.13 ne sont toujours pas publiés sur npm |
| `Choose a project root with a valid zealakit.json.` | La commande s'est exécutée hors du projet généré | `cd` dans le projet, ou passez `--cwd` sur les commandes qui l'acceptent |
| `Provide a readable docs/product/context.json` | Les commandes de fonctionnalité se sont exécutées avant que le contexte produit existe | Copiez ou écrivez `docs/product/context.json`, puis réessayez |
| `No artifacts match that feature ID.` | L'id est absent de l'inventaire ou du contexte | Lisez `features` dans `docs/product/context.json` et utilisez cet id |
| Statut d'artefact `stale` | Les entrées, `kind`, `path`, ou un artefact amont ont changé | `review --check-artifacts --feature F-EXPORT`, inspectez, puis enregistrez à nouveau |
| `create` signale `unknown option '--cwd'` | `create` utilise le répertoire courant | `cd` d'abord vers le répertoire de travail |
| Le CLI publié n'a pas `recipe resolve` ou `plugin install` | npm `latest` est encore `1.0.0-beta.12` | Vérifiez `zealakit --version`. Ces commandes ont besoin de `1.0.0-beta.13` |

La préparation contributeur, l'organisation du dépôt et les contrôles mainteneur ont été déplacés vers [Contribuer](../contributing/contributing.fr-FR.md).
