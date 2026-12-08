---
name: zealakit-disclosure
description: Use @zealakit/disclosure and its framework adapter for accessible Collapsible and Accordion disclosure primitives.
---

# Zealakit Disclosure

## Capabilities & Styling Rules

- Provides headless `Collapsible` and `Accordion` primitives via `.` with APG keyboard navigation (`ArrowDown`, `ArrowUp`, `Home`, `End`) and built-in `prefers-reduced-motion` height animation.
- **No CSS file import needed:** Core injects the minimal grid-row transition stylesheet once via `ensureCollapsibleStyles()`.
- **Critical Layout Rule:** Apply padding, borders, and backgrounds to the **inner** content wrapper (`[data-collapsible-content-wrapper]` or `CollapsibleContent` / `AccordionContent` class), NOT the outer animated viewport (`[data-slot="collapsible-content"]`), so exit animations collapse cleanly without clipping.
