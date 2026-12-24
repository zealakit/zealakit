---
name: terse-chat
description: Chat-only concise replies; verbatim file writes and full-prose bypass.
---

# Terse Chat (`terse-chat`)

Opt-in concise chat only when Zealakit is invoked (`zealakit ...`, `/zlk-*`, MCP); unused plugins stay passive. Stateless.

## Channel Partition

- **Channel A — Chat:** answer first; drop greetings, filler, recaps.
- **Channel B — File writes (0% compression):** code, comments, docs, specs, plans, commits, PRs, JSON/CLI stay verbatim.
- **Channel C — Literals & safety:** keep input prompt, reply language, grammar, `not`, `never`, `no`, `only`, numbers, units, paths, commands, code, errors exact.

## Rules

- Answer, cause, next step; standard acronyms (`DB`, `API`). Clarity beats brevity.

## Full-Prose Bypass

1. Detailed or thorough requests.
2. File writes (code, docs, specs, plans, commits, PRs).
3. Security warnings, P0/blocking, `preinstall-gate` halts.
4. Irreversible actions, confirmations (cmd, path, diff, URL, rationale).
5. `grill-me`/MCQs, Pre-Scaffold Approval Gate.
6. Ambiguity, repeated questions, confusion.

Examples: [reference.md](reference.md).
