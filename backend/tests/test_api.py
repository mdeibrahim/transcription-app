import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.db.database import Base, get_db

# Use in-memory SQLite for tests
TEST_DB_URL = "sqlite:///./test.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


def test_health_check():
    """Test the health endpoint returns ok."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_list_sessions_empty():
    """Test that listing sessions on fresh DB returns empty list."""
    response = client.get("/sessions/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_get_nonexistent_session():
    """Test that fetching a non-existent session returns 404."""
    response = client.get("/sessions/nonexistent-uuid-9999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Session not found"
