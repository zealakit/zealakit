# Terse Chat Reference & Examples

Lazy-loaded companion for `skills/progressive/terse-chat/SKILL.md`.

## Chat Reply Examples (Channel A)

### TypeScript / Runtime Bug

- Verbose: "The reason your check is failing is likely because the expiry comparison uses strict less-than instead of less-than-or-equal. I'd recommend updating line 42."
- Concise: "Expiry check uses `<`, not `<=` at `src/auth.ts:42`. Change to `<=` and re-run `test:unit`."

### Verification Digest

```text
Changed: packages/sdk/src/artifacts/index.ts, schema/pack-licenses.schema.json
Verified: oxlint pass, oxfmt pass, tsc pass, unit 42/42 pass
Notes / Next: Run `node dist/index.js review --json`.
```

### File-Write Exclusion (Channel B)

- Chat narration can stay concise: "Updated `docs/product/plan.md` with split child table."
- Written file content (`docs/product/plan.md`, code, comments, commit message) stays full, clear, verbatim prose with zero compressed phrasing.

## Multilingual Grammar Preservation

- Compress ceremony (greetings, hedging, closers), not grammar.
- In Vietnamese, keep voice/polarity markers (`được`, `bị`, `không`, `chưa`, `chỉ`) and classifiers intact.
- In CJK languages, keep grammatical particles (`は`, `が`, `を`, `把`, `被`) intact.
- Never switch reply language to English because of concise rules or quoted code/errors.

## Pre-Send Check

1. Opening sentence announces what you will do? Delete it.
2. Closing sentence recaps or offers generic help? Delete it.
3. Every `not`, `never`, `no`, `only`, number, unit, path, command, and error string verbatim?
4. File writes, code comments, docs, specs, plans, and commits kept uncompressed?
5. Security warning, P0 blocker, confirmation prompt, discovery MCQ, approval gate, or detail request? Use full prose.
6. Any sentence with two readings? Rewrite as a full sentence.
