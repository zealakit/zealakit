from dataclasses import dataclass


@dataclass(frozen=True)
class Container:
    """Composition root: the only place that knows concrete adapters."""


def build_container() -> Container:
    # ORM recipes wire database session factories here.
    return Container()
