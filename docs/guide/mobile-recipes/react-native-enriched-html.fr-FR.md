# Référence d'intégration mobile : `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

Recipe de référence optionnelle et non embarquée pour intégrer **`react-native-enriched-html`** de Software Mansion (anciennement `react-native-enriched`) dans un projet `zealakit` `react-native` (Expo).

> **Référence documentation seulement :** `zealakit` et `@zealakit/rn-foundation` n'ajoutent **pas** `react-native-enriched-html` aux dépendances ou peerDependencies de `package.json`.

## Prérequis

- **New Architecture (Fabric) activée :** Prise en charge d'emblée sur le template `react-native` de `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` dans `app.json`). `react-native-enriched-html` exige RN `0.80+` (`1.0–1.1`) ou RN `0.82+` (`1.2+`) ; l'architecture legacy n'est pas prise en charge.
- **Expo Development Build requis (pas d'Expo Go) :** Inclut du code natif personnalisé et exige `npx expo run:ios` ou `npx expo run:android`.

## Étapes d'installation et de rebuild

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- Sous **Expo CNG**, gardez les dossiers générés `ios/` et `android/` non commités (sauf si vous maintenez explicitement un projet Bare RN). Relancez `npx expo prebuild` et rebuildez votre client de développement après avoir mis à niveau le paquet.

## Disposition du template et limites (`templates/node/react-native`)

- **Encapsulation des composants :** Encapsulez `EnrichedTextInput` et `EnrichedText` dans `src/components/editor/` (ex. `src/components/editor/html-editor.tsx`) afin que les écrans de fonctionnalité dans `src/app/features/<feature>/` n'importent jamais `react-native-enriched-html` directement.
- **Style :** Mappez la typographie, les couleurs et les bordures de l'éditeur vers les tokens `@/theme` (`StyleSheet.create`) ou les classes NativeWind si `nativewind` est installé.
- **Assainissement HTML et normalisation du collage :** Assainissez le HTML non fiable côté serveur ou avant la persistance (et appliquez l'assainissement DOM sur le Web) avant le rendu dans `EnrichedText` ; normalisez le HTML collé depuis des éditeurs externes lorsque vous acceptez une entrée riche du presse-papiers.
- **Natif vs. WebView (`@zealakit/rn-foundation/webview`) :**
  - Utilisez `react-native-enriched-html` pour les notes natives, les commentaires et les champs CMS légers.
  - Utilisez `@zealakit/rn-foundation/webview` (+ `./webview-bootstrap` / `./webview-client`) avec un canevas web à portée (tel que `@zealakit/quill`) lorsque des plugins web complets, des tables complexes ou une parité CSS web sont requis.
- **Association avec `@zealakit/rn-foundation` :** Composez avec `./keyboard` (`useKeyboard({ enabled: isFocused })`), `./overlay` (`useOverlayLayer`), `./measure` (`useMeasure<View>()` avec `collapsable={false}`) et `./announcer` (`useAnnouncer()`). Voir [le guide `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) pour les détails de composition des primitives.
