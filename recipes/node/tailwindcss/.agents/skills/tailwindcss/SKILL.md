---
name: tailwindcss
description: Style components and headless primitives with Tailwind CSS utility classes and theme tokens.
---

# Tailwind CSS

## Styling & Integration Patterns

- Prefer semantic CSS custom properties / theme tokens for colors, spacing, radii, and typography rather than scattering arbitrary hex values across components.
- When pairing with headless UI primitives (such as `@zealakit/*`), target component state attributes (`data-state`, `data-side`, `data-align`, `aria-*`) directly with attribute selectors.
- Keep global styles minimal (reset, token definitions, base typography) and colocate component styling with component modules.
- Wire the installed framework adapter (`@tailwindcss/vite` for Vite/Nuxt/Astro or `@tailwindcss/postcss` for Next.js) in the bundler config and import Tailwind in the app entry stylesheet.
