import time

from app.guardrails import assert_step_budget
from app.state import AgentState
from app.tools import ToolRegistry
from app.tracing import StepTrace


def run_step(
    registry: ToolRegistry,
    state: AgentState,
    tool_name: str,
    args: dict[str, object],
    max_steps: int = 6,
) -> tuple[dict[str, object], StepTrace]:
    assert_step_budget(state.step_count, max_steps)
    start = time.perf_counter()
    output = registry.call(tool_name, args)
    elapsed_ms = (time.perf_counter() - start) * 1000
    state.step_count += 1
    trace = StepTrace(step=state.step_count, tool=tool_name, latency_ms=round(elapsed_ms, 2))
    return output, trace
