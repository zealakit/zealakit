---
name: zealakit-notice
description: Use @zealakit/notice and its framework adapter for Toast, Alert, and Banner notifications decoupled from @zealakit/overlay.
---

# Zealakit Notice

## Architecture & Decoupling

- `@zealakit/notice` exports `toast`, `createToastStore`, `Toast` / `ToastRegion`, `Alert`, and `Banner` from `.`.
- **Strictly decoupled from `@zealakit/overlay`:** Never add `@zealakit/overlay` as a dependency for notices; live-region announcements and modal coexistence are coordinated directly through `@zealakit/ui-engine`.

## Integration Rules

- Mount **one** `<ToastRegion />` per store at the app root (never conditionally unmount it). Timers pause automatically on hover, focus, blur, or hidden tabs (`F8` focuses region, `Escape` dismisses).
- **Next.js App Router:** In Server Components, import flat exports (`AlertRoot`, `BannerRoot`, etc.) rather than dotted namespaces (`<Alert.Root>`), because RSC cannot dot into `"use client"` namespaces.
- **Framework versions:** Vue adapter requires `vue ^3.5.2`; Svelte adapter requires `svelte ^5.26.0`. Ships zero CSS—style via `data-notice-*` attributes and `--notice-*` variables.
