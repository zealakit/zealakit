---
name: review
description: Audit workspace diffs, skills, and artifacts against spec.md and plan.md, writing docs/product/review-report.md.
---

# Analytic Review (`review`)

Combine deterministic Core checks (`zealakit check --strict --json`, `zealakit skill audit --json`) with diff-vs-spec traceability.

## Inputs & Outputs

- **Inputs:** `docs/product/spec.md`, `docs/product/plan.md`, and current `git diff`.
- **Outputs:** `docs/product/review-report.md` (`docType: review-report`) — `## Executive Contract` (`<= 30` lines) + `## Verdict` (`Pass` / `Warn` / `Fail`).

## Rules

1. Run `zealakit check --strict --json` and `zealakit skill audit --json`; never yield security or compliance checks.
2. **Verification-Before-Completion:** Never report `Pass` without citing fresh command output from the current session.
3. If `@zealakit/pack-coding` is absent, mark `codeCheck: "skipped"` and report core artifact/security results cleanly.
4. **Spec-to-Diff Convergence & YAGNI:** Map every changed file to `REQ-*` / `plan.md` acceptance criteria; flag scope drift, dead exports, unnecessary abstractions, unrequested packages, or missing tests.
5. Keep the report terse and actionable (`Pass` / `Warn` / `Fail` + concrete fix paths).
