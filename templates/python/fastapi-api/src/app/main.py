from fastapi import FastAPI

from app.bootstrap.config import get_settings
from app.bootstrap.container import Container, build_container
from app.presentation.http import health


def create_app(container: Container | None = None) -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)
    app.state.container = container or build_container()
    app.include_router(health.router)
    return app


app = create_app()
