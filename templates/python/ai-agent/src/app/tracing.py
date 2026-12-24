from pydantic import BaseModel


class StepTrace(BaseModel):
    step: int
    tool: str
    latency_ms: float
    tokens: int = 0
