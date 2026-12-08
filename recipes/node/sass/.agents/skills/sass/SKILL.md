---
name: sass
description: Author modular SCSS/Sass stylesheets using @use/@forward and CSS custom properties.
---

# Sass

## Styling & Integration Patterns

- Use the modern Sass module system (`@use` and `@forward`) instead of deprecated `@import`.
- Expose runtime theme values (colors, spacing, dark/light surfaces) as CSS custom properties (`--*`) so headless UI primitives and feature modules can adapt without recompiling stylesheets.
- Keep nesting shallow (avoid deep selector chains) and prefer CSS Modules (`.module.scss`) or scoped component styles to prevent unintended style leakage across features.
