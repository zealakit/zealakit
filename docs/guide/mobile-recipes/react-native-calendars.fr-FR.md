# Référence d'intégration mobile : `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

Recipe de référence optionnelle et non embarquée pour intégrer **`react-native-calendars`** (`Calendar`, `CalendarList`, `CalendarProvider`, `ExpandableCalendar`, `AgendaList`, `TimelineList`, `LocaleConfig`) dans un projet `zealakit` `react-native` (Expo).

> **Référence documentation seulement :** `zealakit` et `@zealakit/rn-foundation` n'ajoutent **pas** `react-native-calendars` aux dépendances ou peerDependencies de `package.json`.

## Quand l'utiliser

- Utilisez **`react-native-calendars`** pour les grilles de mois en ligne, `markedDates` (points, périodes, marqueurs personnalisés), les sélecteurs de plage de dates, et les écrans de planning/agenda.
- Préférez un sélecteur natif OS plus simple (`@react-native-community/datetimepicker`) lorsque vous n'avez besoin que d'une boîte de dialogue système de date/heure sans grille de calendrier en ligne.

## Prérequis et installation

- **JavaScript / TypeScript pur :** Fonctionne d'emblée sur le template `react-native` de `zealakit` (`react-native 0.88.2` / `Expo ~58`) à la fois dans **Expo Go** et les **Expo Development Builds** — aucun `npx expo prebuild` ni rebuild natif n'est requis.

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## Disposition du template, état de l'application et limites (`templates/node/react-native`)

- **Encapsulation des composants et composition de providers :** Encapsulez `Calendar` ou `CalendarList` dans `src/components/calendar/` (ex. `src/components/calendar/date-calendar.tsx`) afin que les écrans de fonctionnalité dans `src/app/features/<feature>/` n'importent jamais les primitives brutes de la bibliothèque ni ne dupliquent des objets `theme`. Pour les flux expandable/agenda/timeline, `ExpandableCalendar`, `AgendaList` et `TimelineList` **exigent `<CalendarProvider date={...}>`** ; préférez `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>` (ou `<Calendar>` + un `FlatList`/`SectionList` appartenant à l'application) plutôt que l'`Agenda` historique.
- **Dates locales `"YYYY-MM-DD"`, mémoïsation et bornes de défilement :** Formatez `"YYYY-MM-DD"` à partir des `getFullYear()` / `getMonth() + 1` / `getDate()` locaux (évitez les décalages UTC de `toISOString().slice(0, 10)` et `new Date("YYYY-MM-DD")`). Gardez les dates sélectionnées, le mois `current` contrôlé et les filtres de planning dans l'état de l'application/de la fonctionnalité (état React, Zustand ou paramètres TanStack Query), mémoïsez `markedDates` avec `useMemo`, bornez `pastScrollRange`/`futureScrollRange` de `CalendarList`, et n'imbriquez jamais `CalendarList`/`AgendaList` dans un `ScrollView` de même orientation.
- **Objet `theme` simple et `LocaleConfig` global :** Passez `theme` comme objet de tokens simple mappé depuis `@/theme` (utilisez `StyleSheet.create` seulement pour les styles de mise en page du wrapper externe, pas pour `theme`). `LocaleConfig` est un singleton mutable global dont la clé anglaise intégrée est `""` (pas `"en"`) : enregistrez les locales au démarrage, repliez-vous sur `""` lorsqu'elles ne sont pas mappées, mettez à jour `LocaleConfig.defaultLocale` de façon synchrone **avant** d'incrémenter la `key` du wrapper (`key={`${locale}-${themeMode}`}`), et passez `current` contrôlé sur `CalendarList` pour préserver la position de défilement lors des remontages.
- **Association avec `@zealakit/rn-foundation` :** Composez avec `./viewport` (`useViewportClass()`, en passant un `calendarWidth` explicite + un re-keying au changement de largeur pour `CalendarList` dans les volets iPad Split View), `./overlay` (`useOverlayLayer` pour les feuilles de sélecteur de date et les tiroirs d'événements **rendus en JS**, jamais un `<Modal>` natif), `./measure` (`useMeasure<View>()` avec `collapsable={false}` seulement pour les déclencheurs d'en-tête statiques ou un `dayComponent` personnalisé de `<Calendar>` non défilant ; fermez les popovers au défilement), `./announcer` débouncé (`delayMs`), et `./app-state` (`useAppStateTransition({ onForeground })` mettant à jour un état local `todayKey` + la `key` du wrapper au passage de minuit pour repeindre `"today"`). Voir [le guide `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) pour les détails de composition des primitives.
