import pytest

from app.guardrails import StepLimitExceeded
from app.main import create_default_registry
from app.runner import run_step
from app.state import AgentState


def test_agent_step_and_guardrail() -> None:
    reg = create_default_registry()
    st = AgentState(session_id="t1")
    out, trace = run_step(reg, st, "echo", {"text": "ok"}, max_steps=1)
    assert out == {"echo": "ok"}
    assert trace.step == 1
    with pytest.raises(StepLimitExceeded):
        run_step(reg, st, "echo", {"text": "blocked"}, max_steps=1)
