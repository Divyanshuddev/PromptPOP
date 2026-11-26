import os

os.environ["DATABASE_URL"] = "sqlite+pysqlite:///./test_promptpop.db"

from collections.abc import Generator
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.database import Base, get_db
import app.main as main_module
from app.services.seed_service import seed_initial_data

TEST_DB_URL = "sqlite+pysqlite:///./test_promptpop.db"


@pytest.fixture(scope="session")
def engine():
    if os.path.exists("./test_promptpop.db"):
        os.remove("./test_promptpop.db")
    eng = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=eng)
    yield eng
    Base.metadata.drop_all(bind=eng)
    eng.dispose()
    if os.path.exists("./test_promptpop.db"):
        os.remove("./test_promptpop.db")


@pytest.fixture(autouse=True)
def reset_db(engine) -> Generator[None, None, None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    main_module.SessionLocal = TestingSessionLocal
    db = TestingSessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


@pytest.fixture()
def db(engine) -> Generator[Session, None, None]:
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db: Session) -> Generator[TestClient, None, None]:
    def override_get_db():
        try:
            yield db
        finally:
            pass

    main_module.app.dependency_overrides[get_db] = override_get_db
    with TestClient(main_module.app) as c:
        yield c
    main_module.app.dependency_overrides.clear()


def register_user(client: TestClient, username: str, email: str, password: str = "SuperPass123!"):
    res = client.post(
        "/api/auth/register",
        json={
            "username": username,
            "full_name": f"{username.title()} User",
            "email": email,
            "password": password,
        },
    )
    assert res.status_code == 201, res.text
    client.cookies.clear()
    return res.json()


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}
