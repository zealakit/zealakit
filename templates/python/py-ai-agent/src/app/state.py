from pydantic import BaseModel, Field


class AgentState(BaseModel):
    session_id: str
    step_count: int = 0
    messages: list[str] = Field(default_factory=list)
