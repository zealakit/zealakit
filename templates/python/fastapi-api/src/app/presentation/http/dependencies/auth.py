import inspect
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.presentation.http.errors.handlers import AppError

_bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True, slots=True)
class Actor:
    id: str
    roles: tuple[str, ...] = ()


TokenVerifier = Callable[[str], Actor | None | Awaitable[Actor | None]]


def require_actor(verifier: TokenVerifier) -> Callable[..., Awaitable[Actor]]:
    """Create a FastAPI dependency that validates a Bearer token via `verifier`."""

    async def _dependency(
        request: Request,
        credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    ) -> Actor:
        if credentials is None or not credentials.credentials.strip():
            raise AppError(401, "UNAUTHORIZED", "Missing or invalid authorization token")
        maybe_actor = verifier(credentials.credentials.strip())
        actor = await maybe_actor if inspect.isawaitable(maybe_actor) else maybe_actor
        if actor is None:
            raise AppError(401, "UNAUTHORIZED", "Invalid or expired authorization token")
        request.state.actor = actor
        return actor

    return _dependency


def require_roles(
    actor_dep: Callable[..., Actor],
    *allowed_roles: str,
) -> Callable[..., Actor]:
    """Create a FastAPI dependency that checks the authenticated Actor's roles."""

    def _dependency(actor: Annotated[Actor, Depends(actor_dep)]) -> Actor:
        if allowed_roles and not any(role in allowed_roles for role in actor.roles):
            raise AppError(403, "FORBIDDEN", "Insufficient permissions")
        return actor

    return _dependency
