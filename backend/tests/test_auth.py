from tests.conftest import auth_headers, register_user


def test_register_login_refresh_and_me(client):
    reg = register_user(client, "arcadequeen", "arcade@promptpop.io")
    assert reg["user"]["username"] == "arcadequeen"
    assert "password_hash" not in reg["user"]
    token = reg["access_token"]

    me_res = client.get("/api/auth/me", headers=auth_headers(token))
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "arcade@promptpop.io"

    login_res = client.post(
        "/api/auth/login",
        json={"email_or_username": "arcadequeen", "password": "SuperPass123!"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["username"] == "arcadequeen"

    refresh_res = client.post(
        "/api/auth/refresh",
        json={"refresh_token": login_res.json()["refresh_token"]},
    )
    assert refresh_res.status_code == 200
    assert refresh_res.json()["access_token"]

    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200


def test_duplicate_username_and_email_rejected(client):
    register_user(client, "cyberkid", "cyber@promptpop.io")

    dup_user = client.post(
        "/api/auth/register",
        json={
            "username": "cyberkid",
            "full_name": "Other Kid",
            "email": "other@promptpop.io",
            "password": "Password123!",
        },
    )
    assert dup_user.status_code == 409

    dup_email = client.post(
        "/api/auth/register",
        json={
            "username": "otherkid",
            "full_name": "Other Kid",
            "email": "cyber@promptpop.io",
            "password": "Password123!",
        },
    )
    assert dup_email.status_code == 409


def test_protected_route_and_impersonation_prevention(client):
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401

    bad_token = client.get("/api/auth/me", headers={"Authorization": "Bearer forged.jwt.token"})
    assert bad_token.status_code == 401

    # Register two users and ensure User A cannot edit User B's profile or act as User B
    user_a = register_user(client, "alicey2k", "alice@promptpop.io")
    user_b = register_user(client, "boby2k", "bob@promptpop.io")

    patch_a = client.patch(
        "/api/users/me",
        json={"full_name": "Alice Updated"},
        headers=auth_headers(user_a["access_token"]),
    )
    assert patch_a.status_code == 200
    assert patch_a.json()["username"] == "alicey2k"

    # Bob still has his own name
    bob_me = client.get("/api/auth/me", headers=auth_headers(user_b["access_token"]))
    assert bob_me.json()["full_name"] == "Boby2K User"
