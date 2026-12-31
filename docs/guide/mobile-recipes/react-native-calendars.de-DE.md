# Mobile-Integrationsreferenz: `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

Optionales, nicht gebündeltes Referenz-recipe zur Integration von **`react-native-calendars`** (`Calendar`, `CalendarList`, `CalendarProvider`, `ExpandableCalendar`, `AgendaList`, `TimelineList`, `LocaleConfig`) in ein `zealakit`-`react-native`-(Expo)-Projekt.

> **Nur-Dokumentationsreferenz:** `zealakit` und `@zealakit/rn-foundation` fügen `react-native-calendars` **nicht** zu den `package.json`-dependencies oder peerDependencies hinzu.

## Wann verwenden

- Nutzen Sie **`react-native-calendars`** für eingebettete Monatsraster, `markedDates` (Punkte, Zeiträume, eigene Marker), Datumsbereichsauswahl und Zeitplan-/Agenda-Bildschirme.
- Bevorzugen Sie einen einfacheren OS-nativen Picker (`@react-native-community/datetimepicker`), wenn Sie nur einen Systemdialog für Datum/Uhrzeit ohne eingebettetes Kalenderraster brauchen.

## Voraussetzungen & Installation

- **Reines JavaScript / TypeScript:** Funktioniert sofort auf dem `react-native`-template von `zealakit` (`react-native 0.88.2` / `Expo ~58`) sowohl in **Expo Go** als auch in **Expo Development Builds** — kein `npx expo prebuild` und kein nativer Rebuild ist erforderlich.

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## Template-Layout, App-Zustand & Grenzen (`templates/node/react-native`)

- **Komponenten-Kapselung & Provider-Komposition:** Kapseln Sie `Calendar` oder `CalendarList` in `src/components/calendar/` (z. B. `src/components/calendar/date-calendar.tsx`), damit Feature-Bildschirme in `src/app/features/<feature>/` nie rohe Bibliotheksprimitive importieren oder `theme`-Objekte duplizieren. Für Expandable-/Agenda-/Timeline-Abläufe **erfordern** `ExpandableCalendar`, `AgendaList` und `TimelineList` **`<CalendarProvider date={...}>`**; bevorzugen Sie `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>` (oder `<Calendar>` + app-eigene `FlatList`/`SectionList`) gegenüber dem älteren `Agenda`.
- **Lokale `"YYYY-MM-DD"`-Daten, Memoization & Scroll-Grenzen:** Formatieren Sie `"YYYY-MM-DD"` aus lokalem `getFullYear()` / `getMonth() + 1` / `getDate()` (vermeiden Sie `toISOString().slice(0, 10)` und UTC-Verschiebungen durch `new Date("YYYY-MM-DD")`). Halten Sie ausgewählte Daten, den gesteuerten Monat `current` und Zeitplanfilter im App-/Feature-Zustand (React-State, Zustand oder TanStack-Query-Parameter), memoizen Sie `markedDates` mit `useMemo`, begrenzen Sie `CalendarList` `pastScrollRange`/`futureScrollRange` und verschachteln Sie `CalendarList`/`AgendaList` nie in einer `ScrollView` gleicher Ausrichtung.
- **Einfaches `theme`-Objekt & globales `LocaleConfig`:** Übergeben Sie `theme` als einfaches Token-Objekt, abgebildet von `@/theme` (nutzen Sie `StyleSheet.create` nur für äußere Wrapper-Layoutstile, nicht für `theme`). `LocaleConfig` ist ein globales mutierbares Singleton, dessen eingebauter englischer Schlüssel `""` ist (nicht `"en"`): registrieren Sie Locales beim Start, fallen Sie auf `""` zurück, wenn nicht zugeordnet, aktualisieren Sie `LocaleConfig.defaultLocale` synchron **bevor** Sie den Wrapper-`key` erhöhen (`key={`${locale}-${themeMode}`}`), und übergeben Sie gesteuertes `current` an `CalendarList`, um die Scrollposition über Remounts zu erhalten.
- **Paarung mit `@zealakit/rn-foundation`:** Kombinieren Sie mit `./viewport` (`useViewportClass()`, mit explizitem `calendarWidth` + Re-Keying bei Breitenänderung für `CalendarList` in iPad-Split-View-Bereichen), `./overlay` (`useOverlayLayer` für **JS-gerenderte** Datumsauswahl-Sheets und Ereignis-Schubladen, nie natives `<Modal>`), `./measure` (`useMeasure<View>()` mit `collapsable={false}` nur für statische Header-Auslöser oder nicht scrollendes `<Calendar>`-eigenes `dayComponent`; Popover beim Scrollen schließen), entprelltem `./announcer` (`delayMs`) und `./app-state` (`useAppStateTransition({ onForeground })`, das einen lokalen `todayKey`-Zustand + Wrapper-`key` über Mitternacht aktualisiert, um `"today"` neu zu zeichnen). Details zur Primitiv-Komposition stehen in [der Anleitung zu `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md).
