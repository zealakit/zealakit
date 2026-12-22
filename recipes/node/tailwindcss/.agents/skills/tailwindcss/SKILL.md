---
name: tailwindcss
description: Style components and headless primitives with Tailwind CSS utility classes and theme tokens.
---

# Tailwind CSS

## Tailwind v4 Conventions

- Always use CSS-first Tailwind v4: `@import "tailwindcss";`, `@theme` design tokens, and `@layer base` / `@layer components` / `@layer utilities` hygiene.
- Do **not** add legacy Tailwind v3 files or directives (`tailwind.config.js`, `tailwind.config.ts`, `@tailwind base;`, `@tailwind components;`, `@tailwind utilities;`) in web apps (Vite, React, Vue, Svelte, Next, Astro, Nuxt).
- Keep unlayered CSS resets out of app stylesheets; wrap global resets/base rules in `@layer base { ... }` so Tailwind utility classes are never overridden.
- Prefer semantic CSS custom properties / `@theme` tokens for surfaces, borders, text, focus rings, and radius scales (`--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`, `--radius-full`) rather than scattering arbitrary hex values across components.
- When pairing with headless UI primitives (such as `@zealakit/*`), target component state attributes (`data-state`, `data-side`, `data-align`, `aria-*`) directly with attribute selectors.
- Wire the installed framework adapter (`@tailwindcss/vite` for Vite/Nuxt/Astro or `@tailwindcss/postcss` for Next.js) in the bundler config and import Tailwind in the app entry stylesheet.
