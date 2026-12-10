from sqlalchemy import text

from app.infrastructure.persistence.database import create_session_factory


def test_in_memory_sqlite_session_factory() -> None:
    session_factory = create_session_factory("sqlite://")
    with session_factory() as session:
        result = session.execute(text("SELECT 1")).scalar_one()
        assert result == 1
