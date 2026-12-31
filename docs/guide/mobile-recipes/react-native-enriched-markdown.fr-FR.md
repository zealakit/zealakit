# Référence d'intégration mobile : `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

Recipe de référence optionnelle et non embarquée pour intégrer **`react-native-enriched-markdown`** de Software Mansion dans un projet `zealakit` `react-native` (Expo) pour le rendu natif CommonMark / GFM, le streaming IA/LLM, la coloration syntaxique du code (tree-sitter) et les maths LaTeX (RaTeX) sans WebView.

> **Référence documentation seulement :** `zealakit` et `@zealakit/rn-foundation` n'ajoutent **pas** `react-native-enriched-markdown` aux dépendances ou peerDependencies de `package.json`.

## Prérequis

- **New Architecture (Fabric) activée :** Prise en charge d'emblée sur le template `react-native` de `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` dans `app.json`, Android `minSdk 24+`). L'architecture legacy n'est pas prise en charge.
- **Expo Development Build requis (pas d'Expo Go) :** Inclut des modules natifs et exige un Development Build personnalisé (`npx expo run:ios` / `npx expo run:android`).

## Étapes d'installation, de configuration de fonctionnalités et de rebuild

```bash
npx expo install react-native-enriched-markdown
```

Si vous activez des fonctionnalités natives optionnelles (comme la coloration syntaxique du code ou les maths LaTeX), configurez le bloc `"enriched-markdown"` dans le **`package.json` du workspace de l'application mobile** (pas le `package.json` racine du monorepo dans les monorepos full-stack) :

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

Ensuite exécutez un prebuild natif propre et rebuildez votre client de développement natif :

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- Tout changement des options `"enriched-markdown"` dans `package.json` exige de relancer `npx expo prebuild --clean` (ou `cd ios && pod install` dans les projets bare) et de rebuilder le client de développement natif.
- Sous **Expo CNG**, gardez les dossiers générés `ios/` et `android/` non commités sauf si vous maintenez explicitement un projet Bare RN.

## Disposition du template et limites (`templates/node/react-native`)

- **Encapsulation des composants :** Encapsulez `react-native-enriched-markdown` dans `src/components/markdown/` (ex. `src/components/markdown/markdown-view.tsx`) afin que les écrans de fonctionnalité dans `src/app/features/<feature>/` n'importent jamais les primitives brutes de la bibliothèque directement.
- **Style :** Mappez les titres, blocs de code, liens et espacements vers les tokens `@/theme` (`StyleSheet.create`) ou les classes NativeWind si `nativewind` est installé.
- **Sécurité des liens et du contenu :** Validez et autorisez toujours les schémas d'URL (`https:` / `mailto:`) dans `onLinkPress` avant d'appeler `Linking.openURL(url)` sur des liens Markdown non fiables issus de l'utilisateur ou d'un LLM.
- **Natif vs. WebView (`@zealakit/rn-foundation/webview`) :**
  - Utilisez `react-native-enriched-markdown` pour la documentation, les bases de connaissances et les réponses IA en streaming où la performance de défilement native et l'absence de démarrage à froid WebView comptent.
  - Utilisez `@zealakit/rn-foundation/webview` pour des widgets HTML/JS pleine page arbitraires ou des embeds web interactifs.
- **Association avec `@zealakit/rn-foundation` :** Composez avec `./viewport` (`useViewportClass()`) pour la mise en page iPad Split View, `./overlay` (`useOverlayLayer`), `./keyboard` (`useKeyboard({ enabled: isFocused })`) et `./announcer` débouncé (`delayMs`) pendant les mises à jour en streaming. Voir [le guide `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) pour les détails de composition des primitives.
