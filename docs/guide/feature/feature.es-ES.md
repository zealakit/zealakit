# Seguir una funcionalidad

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [Empezar](../../overview/overview.es-ES.md#install)

Este recorrido usa el fixture de Contact Desk en `tests/fixtures/product-factory/contact-desk`. El id de la funcionalidad publicada es `F-EXPORT`. Su etiqueta es `Export contacts to CSV`. `F-SYNC` está propuesta y queda fuera del texto de lanzamiento.

El fixture proporciona el brief, `context.json`, el CSV esperado, el inicio rápido y la página de lanzamiento. No sustituye la app que aún implementas. Un scaffold nuevo de `vite-react` no contiene el botón de exportación ni `contacts.csv`.

Mantén este ejemplo en un directorio desechable. No apuntes los comandos a un checkout de demo personal.

## Preparar el ejemplo

Instala el CLI como se describe en [Empezar](../../overview/overview.es-ES.md#install). El fixture de Contact Desk vive en el repositorio de Zealakit. Sustituye `/path/to/zealakit` por la ruta de ese repositorio. Luego:

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` es el registro de funcionalidades. Lee `features` y usa un id que exista allí. El id publicado de este fixture es `F-EXPORT`. No inventes un id.

Aún implementas la lista de contactos y la exportación CSV en la app, y luego la construyes para que exista `dist/index.html`. La guía, la página de lanzamiento, la captura y la demo son resultados separados. La captura de pantalla y el vídeo necesitan una toma real después de que la UI se ejecute.

## Resolver un recipe

Desde el proyecto generado:

```bash
zealakit recipe resolve fetch-client --json
```

En `vite-react`, el resultado comprobado elige `axios`. `fetch-client` es una intención, no un id de recipe. Previsualiza el recipe antes de aplicarlo:

```bash
zealakit add axios --dry-run
```

La previsualización comprobada añade `src/lib/fetcher/index.ts` y `axios` en `package.json`. No instala el paquete.

`relational-storage` en el mismo proyecto `vite-react` rechaza `drizzle-orm` porque ese recipe no admite el ámbito de cliente. En un proyecto `hono`, `relational-storage` elige `drizzle-orm` y sigue listando un paso manual de base de datos. Ese piloto no implica soporte para todos los templates.

Una intención desconocida sale con `0` y `chosenId` establecido en `null`. Lee `nextAction` en lugar de tratar la salida `0` como una coincidencia.

## Revisar artefactos y reanudar

Previsualiza el inventario y luego escríbelo:

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

El dry run imprime cinco entradas y no escribe nada: `app`, `guide`, `page`, `screenshot` y `demo`. La forma de escritura crea `docs/product/artifacts.json`.

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

Antes de que existan esos archivos, cada comprobación es `pending` y el comando sale con `3`. Cuando existan los resultados, registra un artefacto determinista superado con `review --record-artifact <id>`. Una captura o un vídeo también necesita tu `--approve-creative` después de revisarlo. El recorrido de [Comprobar entregables](../deliverables/deliverables.es-ES.md) cubre los resultados stale y las capturas que faltan.

Reanuda desde el resumen compacto:

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` y `--feature` son obligatorios juntos. El resumen nombra la acción siguiente. No reconstruye la app ni aprueba archivos creativos.

Siguiente: [trabajar con un agente de IA](../agents/agents.es-ES.md).
