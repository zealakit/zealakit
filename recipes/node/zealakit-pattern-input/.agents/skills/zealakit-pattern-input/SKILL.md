---
name: zealakit-pattern-input
description: Use @zealakit/pattern-input and its framework adapter for NumberInput, MaskedInput, and InputOTP primitives.
---

# Zealakit Pattern Input

## Capabilities & Boundaries

- Provides headless behavioral controllers and components for `NumberInput` (`number | null`), `MaskedInput` (multi-mask raw string), and `InputOTP` (roving tabindex, paste distribution, hidden form input).
- Preserves caret position across formatting/paste, handles IME composition (`compositionend`), and supports undo/redo.
- **Not a validation engine:** Pair with your form/schema validation layer (e.g., Zod, React Hook Form, VeeValidate) for domain rules; never wrap plain text inputs.
- Ships zero CSS—consumer owns all markup and styling.
