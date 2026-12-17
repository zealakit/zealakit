from typing import Literal

from pydantic import BaseModel, Field


class AgentMessage(BaseModel):
    role: Literal["system", "user", "assistant", "tool"]
    content: str


class AgentState(BaseModel):
    session_id: str
    step_count: int = 0
    messages: list[AgentMessage] = Field(default_factory=list)
