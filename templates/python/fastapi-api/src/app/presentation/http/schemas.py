import re
from typing import Any, Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict

from app.presentation.http.errors.handlers import AppError

T = TypeVar("T")

_ID_PATTERN = re.compile(r"^[a-zA-Z0-9_-]{1,128}$")


class StrictRequestModel(BaseModel):
    """Base input DTO that forbids unknown fields and trims string inputs."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ApiResponse(BaseModel, Generic[T]):
    """Unified success response envelope."""

    success: Literal[True] = True
    data: T
    meta: dict[str, Any] | None = None


class ErrorEnvelope(BaseModel):
    """Unified error response envelope."""

    success: Literal[False] = False
    statusCode: int
    code: str
    message: str
    details: Any = None
    timestamp: str
    path: str


def parse_id_param(value: str, param_name: str = "id") -> str:
    """Validate and normalize a path identifier parameter."""
    trimmed = value.strip()
    if not trimmed or not _ID_PATTERN.match(trimmed):
        raise AppError(
            status_code=400,
            code="INVALID_ID",
            message=f"Invalid '{param_name}' parameter",
            details=[{"field": param_name, "constraints": ["must be a valid identifier"]}],
        )
    return trimmed
