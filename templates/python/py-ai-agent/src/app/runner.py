import json
import time
from collections.abc import Callable

from app.guardrails import assert_step_budget, assert_time_budget
from app.state import AgentMessage, AgentState
from app.tools import ToolRegistry
from app.tracing import StepTrace


def run_step(
    registry: ToolRegistry,
    state: AgentState,
    tool_name: str,
    args: dict[str, object],
    max_steps: int = 6,
    max_elapsed_ms: float = 30_000.0,
    approval_hook: Callable[[str, dict[str, object]], bool] | None = None,
) -> tuple[dict[str, object], StepTrace]:
    assert_step_budget(state.step_count, max_steps)
    spec = registry.specs.get(tool_name)
    if spec is None:
        raise KeyError(f"Unknown tool '{tool_name}'")
    validated = registry.validate(tool_name, args)
    if spec.requires_approval and (
        approval_hook is None or not approval_hook(tool_name, validated)
    ):
        raise PermissionError(f"Tool '{tool_name}' requires explicit approval.")

    start = time.perf_counter()
    output = registry.call_validated(tool_name, validated)
    elapsed_ms = (time.perf_counter() - start) * 1000
    assert_time_budget(elapsed_ms, max_elapsed_ms)

    payload = json.dumps(output, default=str).replace("<", "\\u003c").replace(">", "\\u003e")
    state.step_count += 1
    state.messages.append(
        AgentMessage(
            role="tool",
            content=f'<untrusted_tool_output tool="{tool_name}">{payload}</untrusted_tool_output>',
        )
    )
    trace = StepTrace(step=state.step_count, tool=tool_name, latency_ms=round(elapsed_ms, 2))
    return output, trace
