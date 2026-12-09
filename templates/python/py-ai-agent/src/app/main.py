from app.runner import run_step
from app.state import AgentState
from app.tools import ToolRegistry


def create_default_registry() -> ToolRegistry:
    registry = ToolRegistry()
    registry.register("echo", "Echo input text", lambda args: {"echo": str(args.get("text", ""))})
    return registry


if __name__ == "__main__":
    reg = create_default_registry()
    st = AgentState(session_id="demo")
    out, trace = run_step(reg, st, "echo", {"text": "hello"})
    print(out, trace)
