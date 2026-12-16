---
name: react-native-reusables
description: >-
  React Native Reusables UI wrapper rules for Expo: semantic tokens in
  global.css + tailwind.config.js and strict @rn-primitives/* encapsulation.
---

# React Native Reusables (`react-native-reusables`)

## 1. Strict Encapsulation Rule

- Screens and feature modules under `src/app/` (including `src/app/features/`) MUST import UI primitives only from `@/components/ui` (`src/components/ui/*`).
- NEVER import `@rn-primitives/*` directly outside `src/components/ui/`.
- Keep all component files in `kebab-case`, declare props using `type` (never `interface`), and merge `className` with `cn()` from `@/utils`.

## 2. Semantic Tokens

- Light/dark HSL CSS variables live in `global.css` (`:root` and `.dark:root`) and are mapped in `tailwind.config.js` (`darkMode: "class"`).
