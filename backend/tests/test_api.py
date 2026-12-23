import io
import os
import sys
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend package is importable
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base
from app.dependencies import get_db
from app import auth, models
from app.main import app
from app.rate_limit import rate_limiter


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_instafeed.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(bind=engine)
    Base.metadata.create_all(bind=engine)

    # Seed one superuser for admin tests
    db = TestingSessionLocal()
    admin_user = models.User(
        username="admin",
        email="admin@example.com",
        hashed_password=auth.hash_password("adminpass123"),
        is_superuser=True,
        can_upload=True,
        upload_permission_status="approved",
    )
    db.add(admin_user)
    db.commit()
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    rate_limiter.reset()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    rate_limiter.reset()


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _register_and_login(client: TestClient, username: str, email: str, password: str = "secret123"):
    reg = client.post(
        "/auth/register",
        json={"username": username, "email": email, "password": password},
    )
    assert reg.status_code == 201, reg.text
    login = client.post(
        "/auth/login",
        data={"username": username, "password": password},
    )
    assert login.status_code == 200, login.text
    return login.json()


def test_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"


def test_register_validation_and_duplicate_checks(client):
    # Short password rejected
    bad = client.post(
        "/auth/register",
        json={"username": "ab", "email": "bad@example.com", "password": "123"},
    )
    assert bad.status_code == 422

    _register_and_login(client, "alice", "alice@example.com")
    dup = client.post(
        "/auth/register",
        json={"username": "alice", "email": "alice2@example.com", "password": "secret123"},
    )
    assert dup.status_code == 400


def test_upload_permission_and_moderation_flow(client):
    alice_tok = _register_and_login(client, "alice", "alice@example.com")["access_token"]
    bob_tok = _register_and_login(client, "bob", "bob@example.com")["access_token"]
    admin_tok = client.post(
        "/auth/login",
        data={"username": "admin", "password": "adminpass123"},
    ).json()["access_token"]

    # Without permission, upload is blocked
    img_bytes = b"\x89PNG\r\n\x1a\n" + b"0" * 64
    res = client.post(
        "/posts",
        headers=_auth_header(alice_tok),
        data={"caption": "First photo"},
        files={"image": ("test.png", io.BytesIO(img_bytes), "image/png")},
    )
    assert res.status_code == 403

    # Request upload permission
    req = client.post("/auth/request-upload-permission", headers=_auth_header(alice_tok))
    assert req.status_code == 200
    assert req.json()["upload_permission_status"] == "pending"

    # Admin sees pending request and grants it
    reqs = client.get("/admin/upload-requests", headers=_auth_header(admin_tok))
    assert reqs.status_code == 200
    alice_id = reqs.json()[0]["id"]

    grant = client.post(f"/admin/users/{alice_id}/grant-upload", headers=_auth_header(admin_tok))
    assert grant.status_code == 200
    assert grant.json()["can_upload"] is True

    # Now Alice can upload
    created = client.post(
        "/posts",
        headers=_auth_header(alice_tok),
        data={"caption": "Sunset #travel"},
        files={"image": ("sunset.png", io.BytesIO(img_bytes), "image/png")},
    )
    assert created.status_code == 201, created.text
    post_id = created.json()["id"]
    assert created.json()["is_approved"] is False

    # Bob cannot like or comment on unapproved post
    assert (
        client.post(f"/posts/{post_id}/like", headers=_auth_header(bob_tok)).status_code
        == 403
    )

    # Admin approves post
    approved = client.post(f"/admin/posts/{post_id}/approve", headers=_auth_header(admin_tok))
    assert approved.status_code == 200
    assert approved.json()["is_approved"] is True

    # Bob sees it in /posts/others and can like & comment
    others = client.get("/posts/others", headers=_auth_header(bob_tok))
    assert others.status_code == 200
    assert len(others.json()) == 1

    liked = client.post(f"/posts/{post_id}/like", headers=_auth_header(bob_tok))
    assert liked.status_code == 200
    assert liked.json()["like_count"] == 1
    assert liked.json()["liked_by_me"] is True

    commented = client.post(
        f"/posts/{post_id}/comments",
        headers=_auth_header(bob_tok),
        json={"content": "Amazing view!"},
    )
    assert commented.status_code == 200
    comment_id = commented.json()["comments"][0]["id"]

    # Bob can delete his own comment
    deleted_c = client.delete(
        f"/posts/{post_id}/comments/{comment_id}",
        headers=_auth_header(bob_tok),
    )
    assert deleted_c.status_code == 200
    assert deleted_c.json()["comments"] == []

    # Clean up uploaded post
    deleted_p = client.delete(f"/posts/{post_id}", headers=_auth_header(alice_tok))
    assert deleted_p.status_code == 204


def test_reject_invalid_image_type_and_whitespace_comment(client):
    admin_tok = client.post(
        "/auth/login",
        data={"username": "admin", "password": "adminpass123"},
    ).json()["access_token"]

    bad_file = client.post(
        "/posts",
        headers=_auth_header(admin_tok),
        data={"caption": "bad"},
        files={"image": ("script.txt", io.BytesIO(b"hello"), "text/plain")},
    )
    assert bad_file.status_code == 400

    img_bytes = b"\x89PNG\r\n\x1a\n" + b"0" * 64
    post = client.post(
        "/posts",
        headers=_auth_header(admin_tok),
        data={"caption": "Admin post"},
        files={"image": ("ok.png", io.BytesIO(img_bytes), "image/png")},
    ).json()

    bad_comment = client.post(
        f"/posts/{post['id']}/comments",
        headers=_auth_header(admin_tok),
        json={"content": "   "},
    )
    assert bad_comment.status_code == 422

    # Clean up uploaded post
    client.delete(f"/posts/{post['id']}", headers=_auth_header(admin_tok))


def test_security_headers_and_admin_settings_persistence(client):
    res = client.get("/health")
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"

    admin_tok = client.post(
        "/auth/login",
        data={"username": "admin", "password": "adminpass123"},
    ).json()["access_token"]

    # Disable registration via admin settings
    updated = client.put(
        "/admin/settings",
        headers=_auth_header(admin_tok),
        json={"allow_registration": False, "max_upload_mb": 5},
    )
    assert updated.status_code == 200
    assert updated.json()["allow_registration"] is False
    assert updated.json()["max_upload_mb"] == 5

    # Registration should now be blocked
    blocked = client.post(
        "/auth/register",
        json={"username": "newuser", "email": "newuser@example.com", "password": "secret123"},
    )
    assert blocked.status_code == 403
