# Referencia de integración móvil: `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

Recipe de referencia opcional y no empaquetado para integrar **`react-native-enriched-markdown`** de Software Mansion en un proyecto `zealakit` `react-native` (Expo) para renderizado nativo de CommonMark / GFM, streaming de IA/LLM, resaltado de sintaxis de código (tree-sitter) y matemáticas LaTeX (RaTeX) sin un WebView.

> **Referencia solo de documentación:** `zealakit` y `@zealakit/rn-foundation` **no** añaden `react-native-enriched-markdown` a las dependencias ni a peerDependencies de `package.json`.

## Requisitos previos

- **New Architecture (Fabric) activada:** Compatible de inmediato en el template `react-native` de `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` en `app.json`, Android `minSdk 24+`). La arquitectura legado no está admitida.
- **Se requiere Expo Development Build (sin Expo Go):** Incluye módulos nativos y requiere un Development Build personalizado (`npx expo run:ios` / `npx expo run:android`).

## Pasos de instalación, configuración de funciones y reconstrucción

```bash
npx expo install react-native-enriched-markdown
```

Si activas funciones nativas opcionales (como el resaltado de sintaxis de código o las matemáticas LaTeX), configura el bloque `"enriched-markdown"` en el **`package.json` del workspace de la app móvil** (no en el `package.json` de la raíz del monorepo en monorepos full-stack):

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

Luego ejecuta un prebuild nativo limpio y reconstruye tu cliente de desarrollo nativo:

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- Cualquier cambio en las opciones `"enriched-markdown"` de `package.json` requiere volver a ejecutar `npx expo prebuild --clean` (o `cd ios && pod install` en proyectos bare) y reconstruir el cliente de desarrollo nativo.
- Bajo **Expo CNG**, deja sin commit las carpetas generadas `ios/` y `android/` salvo que mantengas de forma explícita un proyecto Bare RN.

## Disposición del template y límites (`templates/node/react-native`)

- **Encapsulación de componentes:** Envuelve `react-native-enriched-markdown` dentro de `src/components/markdown/` (p. ej., `src/components/markdown/markdown-view.tsx`) para que las pantallas de funcionalidad en `src/app/features/<feature>/` nunca importen primitivas crudas de la biblioteca de forma directa.
- **Estilos:** Mapea encabezados, bloques de código, enlaces y espaciado a tokens de `@/theme` (`StyleSheet.create`) o a clases de NativeWind si `nativewind` está instalado.
- **Seguridad de enlaces y contenido:** Valida siempre y incluye en una lista de permitidos los esquemas de URL (`https:` / `mailto:`) dentro de `onLinkPress` antes de llamar a `Linking.openURL(url)` en enlaces Markdown de usuario o generados por LLM que no sean de confianza.
- **Nativo frente a WebView (`@zealakit/rn-foundation/webview`):**
  - Usa `react-native-enriched-markdown` para documentación, bases de conocimiento y respuestas de IA en streaming donde importan el rendimiento de desplazamiento nativo y la ausencia de arranque en frío del WebView.
  - Usa `@zealakit/rn-foundation/webview` para widgets HTML/JS arbitrarios de página completa o incrustaciones web interactivas.
- **Emparejamiento con `@zealakit/rn-foundation`:** Compón con `./viewport` (`useViewportClass()`) para la disposición de iPad Split View, `./overlay` (`useOverlayLayer`), `./keyboard` (`useKeyboard({ enabled: isFocused })`) y `./announcer` con debounce (`delayMs`) durante las actualizaciones en streaming. Consulta [la guía de `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) para los detalles de composición de primitivas.
