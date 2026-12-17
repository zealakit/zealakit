---
name: structure
description: >-
  Module layout and scaling rules for py-ai-agent: config, errors, schemas,
  providers, tools, state, guardrails, tracing, runner.
---

# AI Agent Runtime Structure

## 1. Canonical Directory Layout

```text
src/app/
  errors.py         # Typed guardrail/tool exceptions (StepLimitExceeded, StepTimeoutExceeded)
  schemas/          # Pydantic ToolSpec, AgentState, StepTrace contracts
  providers/        # Protocol adapters & Singleton model/HTTP clients
  tools/            # Typed input/output tool registry & handlers (tools.py initially)
  state/            # Session memory & message history (state.py initially)
  guardrails/       # Step budgets, timeouts, output validation (guardrails.py)
  tracing/          # Step/token/latency trace records (tracing.py)
  runner/           # Bounded execution loop (runner.py)
  main.py           # Composition & CLI/service entrypoint
tests/              # Mirrors src/app/ (test_agent.py, test_tools.py, test_guardrails.py)
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `schemas`, `errors`, `config` | stdlib, `pydantic` | `providers`, `tools`, `state`, `guardrails`, `tracing`, `runner` |
| `providers` | `config`, `errors`, `schemas`, vendor SDKs | `tools`, `state`, `runner` |
| `tools`, `state`, `guardrails`, `tracing` | `errors`, `schemas` | `runner`, raw vendor LLM SDKs |
| `runner` | `config`, `errors`, `schemas`, `providers`, `tools`, `state`, `guardrails`, `tracing` | — |

`tools/` must not bypass `guardrails/` or invoke `runner/` recursively.

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When a module exceeds **~200–250 lines** or holds **2+ tools/providers**, promote `<module>.py` into `<module>/__init__.py` + focused files (e.g., `tools/__init__.py`, `tools/search.py`, `tools/sql_read.py`) keeping `__init__.py` exports stable.
- **No dumping grounds:** Never create catch-all `helpers.py`, `misc/`, or `utils/` folders.

## 4. Boundary Data Contracts

- Every tool input/output, `AgentState`, and `StepTrace` must use **Pydantic `BaseModel`** or **`@dataclass`** schemas — never raw untyped `dict` blobs across runtime boundaries.

## 5. Config & Test Mirroring

- Centralize all budgets, timeouts, and model settings when promoted to `src/app/config.py`.
- Mirror `src/app/` modules in `tests/` (`test_agent.py`, `test_guardrails.py`, etc.) using deterministic stub providers.
- Enforce Pydantic `input_schema` validation, `requires_approval` confirmation gates on mutating tools, typed `AgentMessage` roles, `assert_time_budget`, and `<untrusted_tool_output>` framing for tool responses.
