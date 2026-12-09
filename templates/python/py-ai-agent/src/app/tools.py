from collections.abc import Callable
from pydantic import BaseModel


class ToolSpec(BaseModel):
    name: str
    description: str


class ToolRegistry:
    def __init__(self) -> None:
        self._handlers: dict[str, Callable[[dict[str, object]], dict[str, object]]] = {}
        self.specs: dict[str, ToolSpec] = {}

    def register(
        self,
        name: str,
        description: str,
        handler: Callable[[dict[str, object]], dict[str, object]],
    ) -> None:
        self.specs[name] = ToolSpec(name=name, description=description)
        self._handlers[name] = handler

    def call(self, name: str, args: dict[str, object]) -> dict[str, object]:
        if name not in self._handlers:
            raise KeyError(f"Unknown tool '{name}'")
        return self._handlers[name](args)
