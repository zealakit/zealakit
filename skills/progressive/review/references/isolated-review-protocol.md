# Isolated Review Protocol & Drift Report Template

Lazy-loaded reference for `skills/progressive/review/SKILL.md`.

## Isolated Input Checklist

- Load only: target artifact(s), explicit `--target` paths, referenced symbols/source files, and deterministic CLI output (`zealakit review --json`).
- Exclude: prior conversation history, earlier chat rationales, and unrelated workspace files.
- Stamp isolation honestly inside `## Executive Contract` and `## Remaining Risks & Unverified Items`:
  - `Context Isolation: Fresh Subagent (Isolated)` — only when executed inside a fresh-context isolated subagent with `--isolation subagent`.
  - `Context Isolation: Fallback (Single-Pass)` — default when fresh subagents are unavailable (`Unverified Fresh Context`).
- Respect `review.resourceBudget.effectiveMaxSubagents` before launching parallel isolated reviewer sub-agents (queue excess reviewers when host RAM/CPU headroom is tight; pass `--max-agents <n>` or `ZEALAKIT_MAX_SUBAGENTS` to lower the cap).

## Severity Mapping (`P0` / `P1` / `P2`)

| Review Severity | Security Scanner | Structure / Doc Check | CLI Exit Code | Meaning |
| :-: | :-: | :-: | :-: | --- |
| `P0` | `block` | `error` | `3` | Fail-closed blocker: security, schema, license, unreadable target, active contract error |
| `P1` | `warn` | `warn` | `0` | Warning: drift candidate, budget alert, draft/planned gap, missing pack |
| `P2` | `info` | `info` | `0` | Advisory note: informational metadata or optional improvement |

Staged finding fields: `file`, `symbolOrRuleId`, `severity`, `evidence`, `remediation`.

## Drift Report Format (`docs/product/drift/YYYY-MM-DD_DRIFT_REPORT.md`)

Store dated drift reports under `docs/product/drift/` so `collectProductDocs()` excludes them from future `StagePacket.existingDocs`.

```markdown
## <repo-relative-doc-path>

- **[High | Medium | Low] <missing-implementation | intentional-deviation | unexplained-deviation>:** <summary>
  - Design: `<doc-path>:<line>` — <requirement>
  - Code: `<code-path>:<line>` or search result showing absence
  - Record: <commit/issue/comment if intentional-deviation; omit otherwise>
  - Priority: <one-sentence impact>
  - Proposed action: `<Code change | Design correction | Accept deviation>`
```
