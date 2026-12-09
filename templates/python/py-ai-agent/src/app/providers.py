from typing import Protocol


class AgentModelProvider(Protocol):
    def decide(self, prompt: str) -> str: ...


class StubAgentModelProvider:
    """Default local stub provider; swap for an LLM adapter without touching tools or runner."""

    def decide(self, prompt: str) -> str:
        return prompt.strip()


_default_provider: AgentModelProvider | None = None


def get_agent_model_provider() -> AgentModelProvider:
    """Singleton accessor for the configured agent model provider."""
    global _default_provider
    if _default_provider is None:
        _default_provider = StubAgentModelProvider()
    return _default_provider
