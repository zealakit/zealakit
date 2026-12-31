# Requisitos de negocio de Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md)

**Checkout:** `1.0.0-beta.13` sin publicar. Las superficies y los comandos del agente están en la [especificación técnica](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md).

## Para quién es esto

Estás construyendo un producto pequeño con un agente de programación con IA. Necesitas que el agente reutilice los mismos datos del proyecto, la misma disposición de archivos y una lista clara de lo que aún espera tu revisión.

## El problema

Los datos del producto se repiten en cada sesión. La app, la guía y la demo pueden desalinearse tras un cambio de nombre. Una sesión posterior tiene que volver a descubrir lo que ya se decidió y lo que sigue sin terminar.

## En qué ayuda Zealakit

Zealakit apoya al agente de programación. Un plugin, un skill o una conexión MCP permiten que el agente previsualice un cambio, espere tu aprobación, escriba el proyecto y compruebe el resultado. Los datos de producto aprobados y los registros de revisión quedan en el proyecto, de modo que una sesión posterior puede preguntar qué hacer a continuación.

Tú sigues decidiendo el producto, revisando capturas y vídeos, y aprobando un release. Zealakit no publica el producto y no elige un modelo por ti.

## Ejemplo

Un freelancer necesita una lista de contactos local. Apruebas una funcionalidad: `Export contacts to CSV`. La sincronización en la nube sigue propuesta, así que queda fuera de la página de lanzamiento y de la guía.

Empiezas desde el template Vite React, añades la exportación y mantienes un color y una voz de marca. Luego preparas una guía breve, una página de lanzamiento, una captura real y una demo corta. Una sesión posterior lee los mismos archivos y muestra el siguiente paso sin terminar. Si cambias el nombre de la funcionalidad de exportación, los resultados relacionados se marcan para revisión.

El recorrido comprobado está en [Seguir una funcionalidad](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.es-ES.md).

## Cómo sabes que funcionó

| ID | Puedes | Una comprobación superada muestra |
| --- | --- | --- |
| B1 | Obtener la misma estructura de proyecto en una ejecución nueva | Dos creates limpios planifican las mismas rutas y dependencias. Añadir de nuevo el mismo recipe conserva una edición manual. |
| B2 | Escribir una vez la audiencia, los términos, las funcionalidades y la marca | Otra carpeta con datos distintos permanece separada. Una sesión nueva puede reabrir una funcionalidad desde los archivos locales. |
| B3 | Pedir una capacidad y ver por qué encaja un recipe | Un recipe simple y un recipe guiado muestran la coincidencia, la opción rechazada y el paso manual que queda. |
| B4 | Terminar un ejemplo que funciona | La app de ejemplo se construye, y el CSV exportado coincide con los contactos esperados. |
| B5 | Mantener la guía, la página, la captura y la demo con el mismo nombre de funcionalidad | Cada resultado usa el nombre de la funcionalidad publicada. Cambiar ese nombre marca los resultados afectados. |
| B6 | Ver un estado breve y el siguiente paso | El resumen se mantiene dentro de su límite de tamaño. Un elemento sin terminar nombra el bloqueo o la acción siguiente. |
| B7 | Mantener en funcionamiento la instalación y el flujo de trabajo actuales | Las instalaciones del núcleo y de los pack siguen pasando, y un informe puede separar las comprobaciones superadas, fallidas y pendientes. |

Estas filas son los resultados que hay que comprobar. No son un registro de que beta.13 ya haya superado la aceptación de release.

## Lo que queda fuera de Zealakit

Tú apruebas la promesa del producto y los archivos creativos. El agente de programación, o tú, implementa la app y obtiene la captura de pantalla y la demo. Comparar el CSV exportado con los contactos esperados es una comprobación manual. La publicación, la programación y el alojamiento del modelo quedan contigo o con la herramienta que ejecuta el agente.
