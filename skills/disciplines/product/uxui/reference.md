# UX/UI Craft Reference (`uxui`)

Load on demand before authoring a `ux-system` / `ux-spec` or running a Refine audit.

## 1. Universal Craft Floor (Platform-Adaptive)

Apply across all surface modes unless the user explicitly pins an alternative inside `ux-system`:

- **Contrast (verified independently per theme):** Body and placeholder text `>= 4.5:1`; large text and meaningful UI control boundaries/icons `>= 3:1`. Do not infer dark-mode contrast from light-mode values.
- **Tinted secondary text on colored surfaces:** Derive muted text from the surface hue or foreground ink rather than raw gray.
- **No nested card-in-card grids:** Separate inner content with spacing, quiet fills, or hairline dividers rather than stacking bordered cards inside cards.
- **Single elevation mechanism:** Choose either border OR shadow per layer, never a 1px border stacked under a wide soft shadow.
- **Vector icons only:** Use one consistent SVG/vector icon library and stroke width. Do not use Unicode pictographs/emoji as structural navigation or system icons.
- **No modal-as-first-thought:** Exhaust inline editing, disclosure, or side panels before introducing blocking modals.
- **Overlays escape clipping containers:**
  - _Web:_ Use portals, native dialog elements, or the Popover API so dropdowns/dialogs are not clipped by `overflow: hidden` or `overflow: auto` ancestors.
  - _Mobile (`react-native`):_ Use the project's overlay provider or native modal primitives, respecting top/bottom safe areas and system bars.
- **Interaction & target sizing:**
  - _Web:_ Visible keyboard focus rings, logical tab order, hover and active states, `prefers-reduced-motion` honored.
  - _Mobile:_ Touch targets `>= 44x44pt` (iOS) / `>= 48x48dp` (Android), pressed feedback without layout shift, one primary gesture per region.

## 2. Per-Surface-Mode Deltas

| Surface Mode | Typography & Scale | Visual Restraint & Effects | Layout & Motion |
| :-- | :-- | :-- | :-- |
| **`operate`** _(default for apps, dashboards, CMS, forms)_ | Single well-tuned sans family; fixed `rem` scale (1.125–1.2 step); tabular numerals for metrics | Restrained accent reserved for primary action, selection, and status; avoid decorative blur/glass and marketing hero bloat | Structural responsive layout (sidebar collapse, responsive table); skeleton loading; 150–250ms state-only motion |
| **`read`** _(docs, articles, guides)_ | Clear heading hierarchy; 65–75ch prose measure; generous line-height (`1.5–1.7`) | Calm surface contrast; code blocks distinct from prose; minimal accent noise | Predictable TOC/sidebar navigation; skip links; no distracting entrance choreography |
| **`showcase`** _(landing, portfolio, product showcases)_ | Earned display/body pairing; clear scale contrast; balanced headings | Intentional monochrome (`#000000`/`#FFFFFF`) or restrained glass permitted when contrast and `prefers-reduced-motion` pass | Strong single focal point; zero card-trio filler; at most one authored reveal moment |

## 3. Plain-Language Microcopy Rubric (`locales`-Mapped)

Map every user-visible string to workspace `locales` keys (`common`, `action`, `field`, `message`) rather than encouraging hardcoded inline JSX strings:

- **2–4 word verb + object actions:** Button labels name the action and object clearly (for example, "Save draft", "Delete item"). "Send" must send.
- **Limits beside controls:** Place format rules, quotas, prices, or terms directly next to the control they govern.
- **Actionable errors:** State what failed, the smallest concrete fix, and a retry action naming the affected item. Never expose raw stack traces or generic "Something went wrong" text alone.
- **Honest sample labeling:** Label illustrative/mock values clearly; never fabricate customer claims, counts, or success outcomes.
- **Truncation rules:** Specify `line-clamp` or ellipsis plus tooltip/detail reveal for overflowing labels, badges, and long table cells.

## 4. Focused Refine Audit Checklist

Use on existing UI surfaces without triggering an unsolicited redesign:

1. **Preservation lock:** Record incumbent token prefix (e.g., `--color-*`, `--surface-*`, or the project's existing namespace), theme selector (`data-theme` vs. `html.dark` vs. native theme), UI kit, and approved factual copy with `[FACT source=<path>]`.
2. **Hierarchy & craft floor:** Flag nested cards, double-elevation (border + soft shadow), emoji icons, raw gray on colored fills, clipped overlays, and unrequested modals.
3. **State coverage:** Confirm `default`, `loading`, `error`, `responsive` (plus `empty`, `validation`, `permission-denied`, `overflow` on `operate` surfaces).
4. **Contrast & accessibility:** Verify `>= 4.5:1` / `>= 3:1` in every shipped theme, visible keyboard focus, accessible names on icon-only controls, and `aria-hidden` on decorative icons beside text.
5. **Microcopy & `locales`:** Verify action labels, inline validation errors, and empty-state CTAs use `locales` keys and plain recovery guidance.
6. **Platform parity:** Confirm mobile screens enforce safe areas, `>= 44pt`/`48dp` targets, and no web DOM assumptions.
7. **Minimal fix list:** Report defects ordered by UX priority (`Accessibility & Contrast > Task Clarity & Feedback > Mode Fit > Visual Polish`).
