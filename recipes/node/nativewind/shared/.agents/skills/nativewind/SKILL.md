---
name: nativewind
description: >-
  NativeWind v4 styling conventions for Expo React Native: babel/metro wiring,
  global.css entry import, and cn() class merging helper in src/utils/cn.ts.
---

# NativeWind (`nativewind`)

## 1. Setup & Wiring

- `babel.config.js` enables `jsxImportSource: "nativewind"` and `"nativewind/babel"`.
- `metro.config.js` wraps the Expo config with `withNativeWind(config, { input: "./global.css" })`.
- `src/app/index.tsx` imports `../../global.css` at startup, and `nativewind-env.d.ts` enables `className` typing on React Native primitives.

## 2. Class Merging & Conventions

- Merge conditional classes with `cn()` from `@/utils` (`src/utils/cn.ts`, combining `clsx` + `tailwind-merge`).
- Keep filenames in `kebab-case` and prefer `type` aliases over `interface`.
