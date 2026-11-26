from tests.conftest import auth_headers, register_user


def _create_prompt(client, token: str, title: str, visibility: str):
    res = client.post(
        "/api/prompts",
        json={
            "title": title,
            "description": f"Description for {title}",
            "content": f"Secret or public prompt body for {title}",
            "category_slug": "coding-dev",
            "ai_tool": "Claude",
            "visibility": visibility,
            "tags": ["y2k", "testing"],
        },
        headers=auth_headers(token),
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_visibility_and_ownership_security(client):
    alice = register_user(client, "alice", "alice@example.com")
    bob = register_user(client, "bob", "bob@example.com")
    alice_hdrs = auth_headers(alice["access_token"])
    bob_hdrs = auth_headers(bob["access_token"])

    priv = _create_prompt(client, bob["access_token"], "Bob Private Vault", "PRIVATE")
    conn_only = _create_prompt(client, bob["access_token"], "Bob Squad Only", "CONNECTIONS")
    pub = _create_prompt(client, bob["access_token"], "Bob Public Gem", "PUBLIC")

    # 1. User A (Alice) cannot view User B's (Bob's) private prompt
    assert client.get(f"/api/prompts/{priv['id']}", headers=alice_hdrs).status_code == 403
    assert client.get(f"/api/prompts/{priv['id']}").status_code == 403

    # 2. User A cannot edit or delete User B's prompts
    assert (
        client.patch(
            f"/api/prompts/{pub['id']}",
            json={"title": "Hacked Title"},
            headers=alice_hdrs,
        ).status_code
        == 403
    )
    assert client.delete(f"/api/prompts/{pub['id']}", headers=alice_hdrs).status_code == 403

    # 3. Non-connections cannot view connections-only prompt
    assert client.get(f"/api/prompts/{conn_only['id']}", headers=alice_hdrs).status_code == 403
    assert client.get(f"/api/prompts/{conn_only['id']}").status_code == 403
    # Search/list should also never expose Bob's private or connections-only prompts to Alice
    discover_res = client.get("/api/prompts?scope=all", headers=alice_hdrs).json()
    visible_ids = {p["id"] for p in discover_res["items"]}
    assert pub["id"] in visible_ids
    assert priv["id"] not in visible_ids
    assert conn_only["id"] not in visible_ids

    # 5. Public prompts can be viewed by everyone (including unauthenticated)
    anon_pub = client.get(f"/api/prompts/{pub['id']}")
    assert anon_pub.status_code == 200
    assert anon_pub.json()["title"] == "Bob Public Gem"

    # 4. Accepted connections CAN view connections-only prompts
    req = client.post(f"/api/connections/request/{bob['user']['id']}", headers=alice_hdrs)
    assert req.status_code == 201
    req_id = req.json()["id"]

    # Still pending -> Alice still cannot view connections-only prompt
    assert client.get(f"/api/prompts/{conn_only['id']}", headers=alice_hdrs).status_code == 403

    # Alice cannot accept her own sent request
    assert client.post(f"/api/connections/accept/{req_id}", headers=alice_hdrs).status_code == 403

    # Bob accepts
    acc = client.post(f"/api/connections/accept/{req_id}", headers=bob_hdrs)
    assert acc.status_code == 200

    # Now Alice can view Bob's connections-only prompt, but STILL NOT his private prompt!
    assert client.get(f"/api/prompts/{conn_only['id']}", headers=alice_hdrs).status_code == 200
    assert client.get(f"/api/prompts/{priv['id']}", headers=alice_hdrs).status_code == 403
    # And Alice can see it in scope=connections
    conn_feed = client.get("/api/prompts?scope=connections", headers=alice_hdrs).json()
    assert conn_only["id"] in {p["id"] for p in conn_feed["items"]}


def test_duplicate_likes_and_bookmarks_prevented(client):
    alice = register_user(client, "alice2", "alice2@example.com")
    bob = register_user(client, "bob2", "bob2@example.com")
    alice_hdrs = auth_headers(alice["access_token"])

    pub = _create_prompt(client, bob["access_token"], "Remixable Prompt", "PUBLIC")
    pid = pub["id"]

    # Like once -> ok; like twice -> 409
    r1 = client.post(f"/api/prompts/{pid}/like", headers=alice_hdrs)
    assert r1.status_code == 200
    assert r1.json()["like_count"] == 1
    r2 = client.post(f"/api/prompts/{pid}/like", headers=alice_hdrs)
    assert r2.status_code == 409

    # Bookmark once -> ok; bookmark twice -> 409
    b1 = client.post(f"/api/prompts/{pid}/bookmark", headers=alice_hdrs)
    assert b1.status_code == 200
    assert b1.json()["bookmark_count"] == 1
    b2 = client.post(f"/api/prompts/{pid}/bookmark", headers=alice_hdrs)
    assert b2.status_code == 409

    # Unlike and remove bookmark
    assert client.delete(f"/api/prompts/{pid}/like", headers=alice_hdrs).json()["like_count"] == 0
    assert client.delete(f"/api/prompts/{pid}/bookmark", headers=alice_hdrs).json()["bookmark_count"] == 0
