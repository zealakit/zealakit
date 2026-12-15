from datetime import UTC, datetime
import logging
import os
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("app.http.errors")

_STATUS_CODES: dict[int, str] = {
    400: "BAD_REQUEST",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    405: "METHOD_NOT_ALLOWED",
    409: "CONFLICT",
    422: "VALIDATION_ERROR",
    429: "TOO_MANY_REQUESTS",
}


class AppError(Exception):
    """Structured application/HTTP error mapped to the unified error envelope."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


def _build_error_payload(
    path: str,
    status_code: int,
    code: str,
    message: str,
    details: Any = None,
) -> dict[str, Any]:
    return {
        "success": False,
        "statusCode": status_code,
        "code": code,
        "message": message,
        "details": details,
        "timestamp": datetime.now(UTC).isoformat(),
        "path": path,
    }


def register_exception_handlers(app: FastAPI) -> None:
    """Register global handlers for AppError, Starlette/FastAPI HTTPException, validation, and 500s."""

    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_build_error_payload(
                request.url.path,
                exc.status_code,
                exc.code,
                exc.message,
                exc.details,
            ),
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(
        request: Request,
        exc: StarletteHTTPException,
    ) -> JSONResponse:
        message = exc.detail if isinstance(exc.detail, str) else "HTTP error"
        details = None if isinstance(exc.detail, str) else exc.detail
        code = _STATUS_CODES.get(exc.status_code, "HTTP_EXCEPTION")
        return JSONResponse(
            status_code=exc.status_code,
            headers=exc.headers,
            content=_build_error_payload(
                request.url.path,
                exc.status_code,
                code,
                message,
                details,
            ),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        issues = [
            {
                "field": ".".join(str(part) for part in err.get("loc", []) if part != "body")
                or "body",
                "constraints": [err.get("msg", "Invalid value")],
            }
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content=_build_error_payload(
                request.url.path,
                422,
                "VALIDATION_ERROR",
                "Validation failed",
                issues,
            ),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        # Fail-closed: only expose internal exception text when APP_ENV=development.
        is_development = os.getenv("APP_ENV", "").lower() == "development"
        logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=500,
            content=_build_error_payload(
                request.url.path,
                500,
                "INTERNAL_SERVER_ERROR",
                "Internal server error",
                str(exc) if is_development else None,
            ),
        )
