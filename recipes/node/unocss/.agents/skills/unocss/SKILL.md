---
name: unocss
description: Style components and headless primitives with UnoCSS atomic utilities, shortcuts, and theme tokens.
---

# UnoCSS

## Styling & Integration Patterns

- Centralize design tokens and reusable semantic shortcuts in `uno.config.ts` so component markup stays readable and consistent.
- When pairing with headless UI primitives (such as `@zealakit/*`), style interactive states through `data-*` and `aria-*` variants rather than imperative class toggling.
- Wire the matching framework integration (`unocss/vite` for Vite, `@unocss/nuxt` for Nuxt, `@unocss/astro` for Astro, or `@unocss/postcss` for Next.js) and import the virtual entry stylesheet once at the app root.
