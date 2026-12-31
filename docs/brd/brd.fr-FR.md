# Exigences métier de Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md)

**Checkout :** `1.0.0-beta.13` non publié. Les surfaces agent et les commandes sont dans la [spécification technique](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md).

## À qui s'adresse ce document

Vous construisez un petit produit avec un agent de codage IA. Vous avez besoin que l'agent réutilise les mêmes faits projet, la même organisation des fichiers, et une liste claire de ce qui attend encore votre revue.

## Le problème

Les faits produit sont répétés à chaque session. L'application, le guide et la démo peuvent diverger après un renommage. Une session ultérieure doit alors redécouvrir ce qui a déjà été décidé et ce qui reste inachevé.

## Ce que Zealakit aide à faire

Zealakit soutient l'agent de codage. Un plugin, un skill ou une connexion MCP permet à l'agent de prévisualiser un changement, d'attendre votre approbation, d'écrire le projet et de vérifier le résultat. Les faits produit approuvés et les traces de revue restent dans le projet, afin qu'une session ultérieure puisse demander la suite.

Vous décidez toujours du produit, vous revoyez les captures d'écran et les vidéos, et vous approuvez une publication. Zealakit ne publie pas le produit et ne choisit pas de modèle à votre place.

## Exemple

Un freelance a besoin d'une liste de contacts locale. Vous approuvez une fonctionnalité : `Export contacts to CSV`. La synchronisation cloud reste proposée, donc elle reste hors de la page de lancement et du guide.

Vous partez du template Vite React, vous ajoutez l'export, et vous conservez une couleur et une voix de marque. Ensuite vous préparez un guide court, une page de lancement, une vraie capture d'écran et une courte démo. Une session ultérieure lit les mêmes fichiers et affiche la prochaine étape inachevée. Si vous renommez la fonctionnalité d'export, les sorties liées sont marquées pour revue.

Le parcours vérifié est [Suivre une fonctionnalité](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.fr-FR.md).

## Comment savoir que cela a fonctionné

| ID | Vous pouvez | Un contrôle réussi montre |
| --- | --- | --- |
| B1 | Obtenir la même structure de projet lors d'une nouvelle exécution | Deux créations propres planifient les mêmes chemins et dépendances. Ajouter à nouveau la même recipe conserve une modification manuelle. |
| B2 | Écrire une fois le public, les termes, les fonctionnalités et la marque | Un autre dossier avec des faits différents reste séparé. Une nouvelle session peut rouvrir une fonctionnalité à partir des fichiers locaux. |
| B3 | Demander une capacité et voir pourquoi une recipe convient | Une recipe simple et une recipe guidée montrent la correspondance, le choix rejeté et l'étape manuelle restante. |
| B4 | Terminer un exemple fonctionnel | L'application d'exemple se compile, et le CSV exporté correspond aux contacts attendus. |
| B5 | Garder le guide, la page, la capture d'écran et la démo sur le même nom de fonctionnalité | Chaque sortie utilise le nom de la fonctionnalité publiée. Renommer cette fonctionnalité marque les sorties concernées. |
| B6 | Voir un statut court et l'étape suivante | Le résumé reste dans sa limite de taille. Un élément inachevé nomme le blocage ou l'action suivante. |
| B7 | Garder l'installation et le workflow actuels fonctionnels | Les installations du cœur et des packs passent encore, et un rapport peut séparer les contrôles réussis, échoués et en attente. |

Ces lignes sont les résultats à vérifier. Elles ne sont pas la preuve que beta.13 a déjà passé l'acceptation de publication.

## Ce qui reste hors de Zealakit

Vous approuvez la promesse produit et les fichiers créatifs. L'agent de codage, ou vous, implémente l'application et capture la capture d'écran et la démo. Comparer le CSV exporté avec les contacts attendus est un contrôle manuel. La publication, la planification et l'hébergement de modèle restent à vous ou à l'outil qui exécute l'agent.
