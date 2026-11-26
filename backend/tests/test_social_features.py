from tests.conftest import auth_headers, register_user


def test_remix_copy_collections_notifications_and_dashboard(client):
    creator = register_user(client, "creator", "creator@example.com")
    remixer = register_user(client, "remixer", "remixer@example.com")
    c_hdrs = auth_headers(creator["access_token"])
    r_hdrs = auth_headers(remixer["access_token"])

    # Creator creates a public prompt
    p = client.post(
        "/api/prompts",
        json={
            "title": "Neon Shader Generator",
            "description": "Creates WebGL neon shader code",
            "content": "Write a GLSL fragment shader with Y2K neon grid waves.",
            "category_slug": "coding-dev",
            "ai_tool": "Gemini",
            "visibility": "PUBLIC",
            "tags": ["glsl", "shader"],
        },
        headers=c_hdrs,
    ).json()
    pid = p["id"]

    # Edit prompt -> version 2 created
    patched = client.patch(
        f"/api/prompts/{pid}",
        json={"content": "Write a GLSL fragment shader with Y2K neon grid waves and CRT scanlines."},
        headers=c_hdrs,
    )
    assert patched.status_code == 200
    assert len(patched.json()["versions"]) == 2

    # Copy prompt
    copy_res = client.post(f"/api/prompts/{pid}/copy", headers=r_hdrs)
    assert copy_res.status_code == 200
    assert copy_res.json()["copy_count"] == 1

    # Remix prompt
    remix_res = client.post(f"/api/prompts/{pid}/remix", headers=r_hdrs)
    assert remix_res.status_code == 201
    remixed = remix_res.json()
    assert remixed["remixed_from_id"] == pid
    assert remixed["owner_id"] == remixer["user"]["id"]
    assert remixed["visibility"] == "PRIVATE"

    # Creator received remix notification
    notifs = client.get("/api/notifications", headers=c_hdrs).json()
    assert notifs["unread_count"] >= 1
    notif_id = notifs["items"][0]["id"]
    assert client.patch(f"/api/notifications/{notif_id}/read", headers=c_hdrs).json()["is_read"] is True

    # Collections: Remixer creates a public collection and adds the public prompt + remixed private prompt
    col = client.post(
        "/api/collections",
        json={"name": "Shader Vault", "description": "My shaders", "visibility": "PUBLIC"},
        headers=r_hdrs,
    ).json()
    cid = col["id"]
    assert client.post(f"/api/collections/{cid}/prompts/{pid}", headers=r_hdrs).status_code == 200
    assert client.post(f"/api/collections/{cid}/prompts/{remixed['id']}", headers=r_hdrs).status_code == 200

    # Creator views remixer's public collection -> sees public prompt, NOT remixer's private remix!
    col_view = client.get(f"/api/collections/{cid}", headers=c_hdrs).json()
    col_prompt_ids = {item["id"] for item in col_view["prompts"]}
    assert pid in col_prompt_ids
    assert remixed["id"] not in col_prompt_ids

    # Dashboard & global search
    dash = client.get("/api/dashboard", headers=r_hdrs)
    assert dash.status_code == 200
    assert dash.json()["stats"]["total_saved_prompts"] == 1
    assert dash.json()["stats"]["collections_count"] == 1

    search = client.get("/api/search?q=Shader")
    assert search.status_code == 200
    assert len(search.json()["prompts"]) >= 1
