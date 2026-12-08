---
name: zealakit-css-doctor
description: Use @zealakit/css-doctor-cli and bundler adapters for static CSS diagnostics, health scoring, baseline regression gates, and build-time CSS splitting.
---

# Zealakit CSS Doctor

## Purpose & Roles

- **CLI (`@zealakit/css-doctor-cli`, `css:check`):** Runs static diagnostics, 0–100 health scoring, baseline regression diffs (`.css-doctor/baseline.json`), and safe AST autofixes. Does **not** emit split production CSS bundles on its own.
- **Bundler Adapters (`@zealakit/css-doctor-vite`, `-next`, `-nuxt`):** Perform build-time page-coverage CSS splitting, byte-size budget chunking, `:root` / `@theme` variable isolation, dead-code elimination, and LightningCSS minification.

## Integration Pattern

- Inspect the project's existing bundler config (`vite.config.*`, `next.config.*`, `nuxt.config.*`, or `astro.config.*`) and Tailwind/CSS setup before wiring the adapter plugin.
- Keep optional configuration in `.css-doctor/config.json`. Dynamic class helpers (`cn`, `clsx`) require explicit `pageUsage` or `forceCommon` entries when class names are not string literals.
- No runtime CSS imports are required; this is purely a dev/build/CI quality tool.
