from fastapi.testclient import TestClient

from tests.conftest import signup_and_headers


def test_signup_login_and_me(client: TestClient):
    signup_resp = client.post(
        "/api/auth/signup",
        json={"name": "Alice", "email": "Alice@Example.com", "password": "Password123!"},
    )
    assert signup_resp.status_code == 201
    data = signup_resp.json()
    assert data["user"]["email"] == "alice@example.com"
    assert data["token_type"] == "bearer"

    dup_resp = client.post(
        "/api/auth/signup",
        json={"name": "Alice 2", "email": "alice@example.com", "password": "Password123!"},
    )
    assert dup_resp.status_code == 409

    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "WrongPassword1!"},
    )
    assert bad_login.status_code == 401

    login_resp = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "Password123!"},
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]

    me_resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["name"] == "Alice"

    unauth_resp = client.get("/api/auth/me")
    assert unauth_resp.status_code == 401


def test_password_validation_rules(client: TestClient):
    weak_passwords = [
        "Pass1!",
        "password123!",
        "PASSWORD123!",
        "Password!",
        "Password123",
    ]
    for idx, weak_pw in enumerate(weak_passwords):
        resp = client.post(
            "/api/auth/signup",
            json={"name": "User", "email": f"u{idx}@example.com", "password": weak_pw},
        )
        assert resp.status_code == 422


def test_user_data_isolation(client: TestClient):
    alice_headers = signup_and_headers(client, "Alice", "alice@example.com")
    bob_headers = signup_and_headers(client, "Bob", "bob@example.com")

    cat_resp = client.post(
        "/api/categories",
        json={"name": "Food", "color": "#10b981"},
        headers=alice_headers,
    )
    assert cat_resp.status_code == 201
    alice_cat_id = cat_resp.json()["id"]

    exp_resp = client.post(
        "/api/expenses",
        json={
            "amount": "24.50",
            "category_id": alice_cat_id,
            "expense_date": "2026-12-01",
            "note": "Lunch",
        },
        headers=alice_headers,
    )
    assert exp_resp.status_code == 201
    alice_exp_id = exp_resp.json()["id"]

    assert client.get("/api/categories", headers=bob_headers).json() == []
    bob_expenses = client.get("/api/expenses", headers=bob_headers).json()
    assert bob_expenses["items"] == []
    assert bob_expenses["overall_total"] == "0.00"

    assert (
        client.post(
            "/api/expenses",
            json={
                "amount": "10.00",
                "category_id": alice_cat_id,
                "expense_date": "2026-12-01",
            },
            headers=bob_headers,
        ).status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/expenses/{alice_exp_id}",
            json={"amount": "99.00"},
            headers=bob_headers,
        ).status_code
        == 404
    )
    assert client.delete(f"/api/expenses/{alice_exp_id}", headers=bob_headers).status_code == 404
    assert client.delete(f"/api/categories/{alice_cat_id}", headers=bob_headers).status_code == 404
