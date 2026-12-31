# Referencia de integración móvil: `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

Recipe de referencia opcional y no empaquetado para integrar **`react-native-calendars`** (`Calendar`, `CalendarList`, `CalendarProvider`, `ExpandableCalendar`, `AgendaList`, `TimelineList`, `LocaleConfig`) en un proyecto `zealakit` `react-native` (Expo).

> **Referencia solo de documentación:** `zealakit` y `@zealakit/rn-foundation` **no** añaden `react-native-calendars` a las dependencias ni a peerDependencies de `package.json`.

## Cuándo usarlo

- Usa **`react-native-calendars`** para cuadrículas de mes en línea, `markedDates` (puntos, periodos, marcadores personalizados), selectores de rango de fechas y pantallas de horario/agenda.
- Prefiere un selector nativo del sistema más simple (`@react-native-community/datetimepicker`) cuando solo necesitas un diálogo de fecha/hora del sistema sin una cuadrícula de calendario en línea.

## Requisitos previos e instalación

- **JavaScript / TypeScript puro:** Funciona de inmediato en el template `react-native` de `zealakit` (`react-native 0.88.2` / `Expo ~58`) tanto en **Expo Go** como en **Expo Development Builds**; no se requiere `npx expo prebuild` ni una reconstrucción nativa.

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## Disposición del template, estado de la app y límites (`templates/node/react-native`)

- **Encapsulación de componentes y composición de proveedores:** Envuelve `Calendar` o `CalendarList` dentro de `src/components/calendar/` (p. ej., `src/components/calendar/date-calendar.tsx`) para que las pantallas de funcionalidad en `src/app/features/<feature>/` nunca importen primitivas crudas de la biblioteca ni dupliquen objetos `theme`. Para flujos expandibles/agenda/línea de tiempo, `ExpandableCalendar`, `AgendaList` y `TimelineList` **requieren `<CalendarProvider date={...}>`**; prefiere `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>` (o `<Calendar>` + `FlatList`/`SectionList` propiedad de la app) frente al `Agenda` legado.
- **Fechas locales `"YYYY-MM-DD"`, memoización y límites de desplazamiento:** Formatea `"YYYY-MM-DD"` a partir de `getFullYear()` / `getMonth() + 1` / `getDate()` locales (evita `toISOString().slice(0, 10)` y los desplazamientos UTC de `new Date("YYYY-MM-DD")`). Mantén las fechas seleccionadas, el mes `current` controlado y los filtros de horario en el estado de la app/funcionalidad (estado de React, Zustand o parámetros de TanStack Query), memoiza `markedDates` con `useMemo`, acota `pastScrollRange`/`futureScrollRange` de `CalendarList` y nunca anides `CalendarList`/`AgendaList` dentro de un `ScrollView` de la misma orientación.
- **Objeto `theme` plano y `LocaleConfig` global:** Pasa `theme` como un objeto de tokens plano mapeado desde `@/theme` (usa `StyleSheet.create` solo para estilos de disposición del envoltorio exterior, no para `theme`). `LocaleConfig` es un singleton mutable global cuya clave inglesa integrada es `""` (no `"en"`): registra los locales al arrancar, recurre a `""` cuando no hay mapeo, actualiza `LocaleConfig.defaultLocale` de forma síncrona **antes** de incrementar la `key` del envoltorio (`key={`${locale}-${themeMode}`}`), y pasa `current` controlado en `CalendarList` para conservar la posición de desplazamiento entre remontajes.
- **Emparejamiento con `@zealakit/rn-foundation`:** Compón con `./viewport` (`useViewportClass()`, pasando un `calendarWidth` explícito + reasignación de clave al cambiar el ancho para `CalendarList` en paneles de iPad Split View), `./overlay` (`useOverlayLayer` para hojas de selector de fecha y cajones de eventos **renderizados en JS**, nunca el `<Modal>` nativo), `./measure` (`useMeasure<View>()` con `collapsable={false}` solo para disparadores de encabezado estáticos o `dayComponent` personalizado de `<Calendar>` sin desplazamiento; cierra los popovers al desplazar), `./announcer` con debounce (`delayMs`) y `./app-state` (`useAppStateTransition({ onForeground })` actualizando un estado local `todayKey` + la `key` del envoltorio al cruzar la medianoche para volver a pintar `"today"`). Consulta [la guía de `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) para los detalles de composición de primitivas.
