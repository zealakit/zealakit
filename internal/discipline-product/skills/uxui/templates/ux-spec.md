---
schemaVersion: 1
docType: ux-spec
id: UX-01
title: Feature Screen UX Specification
status: draft
surfaceMode: operate
designSystem: docs/product/design-system.md
---

# Feature Screen UX Specification

## Overview & Surface Context

- Linked requirements: `REQ-01`
- Surface mode: `operate` (inherits tokens from `designSystem`; if standalone without `designSystem`, add a `## Design Tokens` section here).
- Primary user task: One sentence describing what the user completes on this surface.

## Component & Slot Map

*(Map directly to your project's actual UI kit or `app-local` components. Add optional frontmatter `primitives:` only when referencing `@zealakit/*` packages.)*

| Slot | Layer | Component / Primitive | Notes |
| :--- | :--- | :--- | :--- |
| Page shell | `app-local` | App layout shell | Responsive navigation + main content region |
| Confirmation dialog | UI Wrapper / Overlay | Project dialog component | Portal/native modal escapes clipping ancestors |
| Primary actions | UI Wrapper | Project button component | Reusable styled wrapper matching design tokens |

## State Matrix

*(Required states: all 8 for `operate`; `default`, `loading`, `error`, `responsive` for `read`/`showcase` — unused optional states may note `N/A — <reason>`.)*

| State | Visual Behavior | Recovery / Action |
| :--- | :--- | :--- |
| `default` | Renders populated content with clear primary CTA | User proceeds with main task |
| `loading` | Skeleton rows matching final layout bounds | Avoid full-screen spinners |
| `empty` | Short explanation + one clear next action | Primary create/import button |
| `error` | Inline alert naming failed operation + cause | Retry button naming affected item |
| `validation` | Field-level message beside invalid control | Keep entered values; focus first error |
| `permission-denied` | Clear explanation of missing role/access | Link back or contact guidance |
| `overflow` | Ellipsis / `line-clamp` for long text and lists | Tooltip or detail pane reveal |
| `responsive` | Single-column stack / collapsed sidebar on narrow widths | No horizontal scroll at 375px |

## Accessibility & Keyboard

- Logical tab order following visual reading order; visible focus ring on every control.
- Dialogs trap focus while open, close on `Esc`, and return focus to trigger.
- Icon-only controls include accessible labels; decorative icons beside text use `aria-hidden`.
- Live status updates use polite ARIA live regions.

## Microcopy & Flows

| Slot / State | Locale Key | Copy Direction |
| :--- | :--- | :--- |
| Primary CTA | `action.saveItem` | 2–4 word verb + object ("Save item") |
| Validation hint | `field.emailInvalid` | State exact fix beside the input |
| Error message | `message.saveFailed` | Name cause + smallest fix + retry target |

- **Regression Test Note:** Verify static/component tests cover untrusted-content rendering, URL scheme validation, and overlay/focus boundary wiring (or document explicit rationale if inapplicable).
