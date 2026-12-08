from dataclasses import dataclass

from app.application.feature_a.create_item import CreateItem
from app.infrastructure.persistence.database import create_session_factory
from app.infrastructure.persistence.feature_a.sqlalchemy_item_repository import (
    SqlAlchemyItemRepository,
)


@dataclass(frozen=True)
class Container:
    """Composition root: the only place that knows concrete adapters."""

    create_item: CreateItem


def build_container() -> Container:
    repository = SqlAlchemyItemRepository(create_session_factory())
    return Container(create_item=CreateItem(repository))
