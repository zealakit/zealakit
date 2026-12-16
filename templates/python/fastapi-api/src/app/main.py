from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.bootstrap.config import get_settings
from app.bootstrap.container import Container, build_container
from app.presentation.http import health
from app.presentation.http.errors import register_exception_handlers
from app.presentation.http.middleware import (
    RequestLoggingMiddleware,
    SecurityHeadersMiddleware,
)

# zealakit-protocol-imports


@asynccontextmanager
async def lifespan(app: FastAPI):
    # zealakit-protocol-startup
    try:
        yield
    finally:
        # zealakit-protocol-shutdown
        pass


def create_app(container: Container | None = None) -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name, lifespan=lifespan)
    app.state.container = container or build_container()
    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)
    register_exception_handlers(app)
    app.include_router(health.router)
    # zealakit-protocol-mounts
    return app


app = create_app()
