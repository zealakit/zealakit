---
name: lynx
description: >-
  Lynx (@lynx-js/react + Rspeedy) dual-thread runtime, Lynx primitives, CSS
  subset, and state/API rules. Use when authoring Lynx UI, gesture handlers,
  stylesheets, or background API logic.
---

# Lynx (`@lynx-js/react` + `@lynx-js/rspeedy`)

## Core Runtime Rules

1. **Lynx primitives only (never HTML DOM):** Render `<view>`, `<text>`, `<scroll-view>`, `<image>`, `<input>`, and `<list>` — never HTML `<div>`, `<span>`, `<button>`, `<h1>`, or `react-router-dom`.
2. **Respect dual-thread boundaries (`'main thread'` vs `'background only'`):**
   - Keep UI animations and main-thread event handlers (`main-thread:bindtap`) annotated with `'main thread'` and free of network/filesystem/Node calls.
   - Keep API requests, token storage adapters, and heavy data work in `src/lib/apis/` and hooks marked `'background only'` (never assume `window`, `document`, or `localStorage` exists).
3. **Lynx CSS subset:** Use `display: flex`, explicit dimensions/padding, CSS custom properties (`src/styles/tokens.css`), and component `.css` files. Avoid unsupported web selectors, CSS Grid assumptions, or Tailwind web utilities.
4. **ReactLynx JSX & localization:** `tsconfig.json` uses `jsxImportSource: "@lynx-js/react"`. Use the built-in `useTranslation()` hook from `@/configs/i18n` rather than adding browser-bound i18n plugins.
5. **Rspeedy env & build:** Expose public env vars with the `PUBLIC_` prefix (`PUBLIC_API_URL` in `.env`, typed in `src/rspeedy-env.d.ts`, read in `src/configs/env.ts`) and verify bundles offline with `pnpm build` (`rspeedy build` emits `dist/main.lynx.bundle` for embedding inside a native host app or Lynx Explorer rather than shipping standalone `ios/`/`android/` trees).
