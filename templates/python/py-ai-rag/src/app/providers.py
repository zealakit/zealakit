from typing import Protocol


class LLMProvider(Protocol):
    def complete(self, prompt: str) -> str: ...


class EchoLLMProvider:
    """Default local stub provider; swap for an OpenAI/Anthropic/Ollama adapter."""

    def complete(self, prompt: str) -> str:
        return f"[stub-answer] {prompt.splitlines()[-1]}"


_default_llm: LLMProvider | None = None


def get_llm_provider() -> LLMProvider:
    """Singleton accessor for the configured LLM provider."""
    global _default_llm
    if _default_llm is None:
        _default_llm = EchoLLMProvider()
    return _default_llm
