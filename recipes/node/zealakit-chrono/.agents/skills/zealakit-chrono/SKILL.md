---
name: zealakit-chrono
description: Use @zealakit/chrono and its framework adapter for headless date, time, datetime, availability, and calendar views.
---

# Zealakit Chrono

## Capabilities & Entrypoints

- Independent domains over immutable plain objects (`PlainDate`, `PlainTime`, `PlainDateTime`, `ZonedDateTime`): `.`, `./date`, `./time`, `./datetime`, `./calendar` (core also `./foundation`).
- Core and main adapters ship **no popup/overlay code** and **zero CSS**. Style via `data-*` attributes, ARIA roles, and `--chrono-*` CSS variables.

## Integration Pattern & Constraints

- **Popup Pickers included:** `@zealakit/chrono-picker-{react,vue,svelte}` is installed alongside `@zealakit/chrono-*` (uses `@zealakit/ui-engine/floating` and `/position` directly, with zero `@zealakit/overlay` dependency) providing `DatePicker`, `DateRangePicker`, `TimePicker`, `TimeRangePicker`, `DateTimePicker`, and `DateTimeRangePicker`.
- **SSR & i18n:** Pass `timeZone`, `now`, and `locale` explicitly in SSR (`values/` never reads host timezone); supply `messages` for non-English labels.
- **Upstream peer note:** `@zealakit/chrono@1.0.0-beta.4` declares `@zealakit/ui-engine: "1.0.0-beta.1"` in peerDependencies (adapters use `^1.0.0-beta.1`); keep an eye on peer resolution when combining with `1.0.0-beta.2`.
