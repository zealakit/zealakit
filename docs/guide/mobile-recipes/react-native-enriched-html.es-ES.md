# Referencia de integración móvil: `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

Recipe de referencia opcional y no empaquetado para integrar **`react-native-enriched-html`** de Software Mansion (antes `react-native-enriched`) en un proyecto `zealakit` `react-native` (Expo).

> **Referencia solo de documentación:** `zealakit` y `@zealakit/rn-foundation` **no** añaden `react-native-enriched-html` a las dependencias ni a peerDependencies de `package.json`.

## Requisitos previos

- **New Architecture (Fabric) activada:** Compatible de inmediato en el template `react-native` de `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` en `app.json`). `react-native-enriched-html` requiere RN `0.80+` (`1.0–1.1`) o RN `0.82+` (`1.2+`); la arquitectura legado no está admitida.
- **Se requiere Expo Development Build (sin Expo Go):** Incluye código nativo personalizado y requiere `npx expo run:ios` o `npx expo run:android`.

## Pasos de instalación y reconstrucción

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- Bajo **Expo CNG**, deja sin commit las carpetas generadas `ios/` y `android/` (salvo que mantengas de forma explícita un proyecto Bare RN). Vuelve a ejecutar `npx expo prebuild` y reconstruye tu cliente de desarrollo después de actualizar el paquete.

## Disposición del template y límites (`templates/node/react-native`)

- **Encapsulación de componentes:** Envuelve `EnrichedTextInput` y `EnrichedText` dentro de `src/components/editor/` (p. ej., `src/components/editor/html-editor.tsx`) para que las pantallas de funcionalidad en `src/app/features/<feature>/` nunca importen `react-native-enriched-html` de forma directa.
- **Estilos:** Mapea la tipografía, los colores y los bordes del editor a tokens de `@/theme` (`StyleSheet.create`) o a clases de NativeWind si `nativewind` está instalado.
- **Sanitización de HTML y normalización del pegado:** Sanitiza el HTML no confiable en el servidor o antes de persistirlo (y aplica sanitización del DOM en Web) antes de renderizarlo en `EnrichedText`; normaliza el HTML pegado desde editores externos cuando aceptes entrada rica del portapapeles.
- **Nativo frente a WebView (`@zealakit/rn-foundation/webview`):**
  - Usa `react-native-enriched-html` para notas nativas, comentarios y campos CMS ligeros.
  - Usa `@zealakit/rn-foundation/webview` (+ `./webview-bootstrap` / `./webview-client`) con un lienzo web acotado (como `@zealakit/quill`) cuando se requieran plugins web completos, tablas complejas o paridad de CSS web.
- **Emparejamiento con `@zealakit/rn-foundation`:** Compón con `./keyboard` (`useKeyboard({ enabled: isFocused })`), `./overlay` (`useOverlayLayer`), `./measure` (`useMeasure<View>()` con `collapsable={false}`) y `./announcer` (`useAnnouncer()`). Consulta [la guía de `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) para los detalles de composición de primitivas.
