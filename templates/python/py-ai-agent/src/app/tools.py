from collections.abc import Callable

from pydantic import BaseModel


class ToolSpec(BaseModel):
    name: str
    description: str
    input_schema: type[BaseModel]
    output_schema: type[BaseModel] | None = None
    requires_approval: bool = False


class ToolRegistry:
    def __init__(self) -> None:
        self._handlers: dict[str, Callable[[dict[str, object]], dict[str, object]]] = {}
        self.specs: dict[str, ToolSpec] = {}

    def register(
        self,
        name: str,
        description: str,
        handler: Callable[[dict[str, object]], dict[str, object]],
        *,
        input_schema: type[BaseModel],
        output_schema: type[BaseModel] | None = None,
        requires_approval: bool = False,
    ) -> None:
        self.specs[name] = ToolSpec(
            name=name,
            description=description,
            input_schema=input_schema,
            output_schema=output_schema,
            requires_approval=requires_approval,
        )
        self._handlers[name] = handler

    def validate(self, name: str, args: dict[str, object]) -> dict[str, object]:
        if name not in self._handlers:
            raise KeyError(f"Unknown tool '{name}'")
        spec = self.specs[name]
        return spec.input_schema.model_validate(args).model_dump()

    def call_validated(self, name: str, validated: dict[str, object]) -> dict[str, object]:
        if name not in self._handlers:
            raise KeyError(f"Unknown tool '{name}'")
        spec = self.specs[name]
        result = self._handlers[name](validated)
        if spec.output_schema is not None:
            return spec.output_schema.model_validate(result).model_dump(mode="json")
        return result

    def call(self, name: str, args: dict[str, object]) -> dict[str, object]:
        validated = self.validate(name, args)
        return self.call_validated(name, validated)
