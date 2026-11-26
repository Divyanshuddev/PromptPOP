from collections.abc import Generator
from typing import Any, Dict
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from app.core.config import settings


def _build_engine(database_url: str):
    connect_args: Dict[str, Any] = {}
    engine_kwargs: Dict[str, Any] = {
        "pool_pre_ping": True,
    }

    if database_url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
    else:
        # PgBouncer / Neon pooler compatibility & serverless wake-from-suspend resilience
        engine_kwargs["pool_recycle"] = 300
        engine_kwargs["pool_size"] = 5
        engine_kwargs["max_overflow"] = 10
        if "-pooler" in database_url or ".neon.tech" in database_url:
            connect_args["prepare_threshold"] = None

    return create_engine(
        database_url,
        connect_args=connect_args,
        **engine_kwargs,
    )


engine = _build_engine(settings.db_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
