from fastapi.testclient import TestClient

from tests.conftest import signup_and_headers


def test_category_crud_and_restrictions(client: TestClient):
    headers = signup_and_headers(client)

    food_resp = client.post(
        "/api/categories",
        json={"name": "Food", "color": "#ef4444"},
        headers=headers,
    )
    assert food_resp.status_code == 201
    food_id = food_resp.json()["id"]

    travel_resp = client.post(
        "/api/categories",
        json={"name": "Travel", "color": "#3b82f6"},
        headers=headers,
    )
    assert travel_resp.status_code == 201
    travel_id = travel_resp.json()["id"]

    # Case-insensitive duplicate rejected
    dup_resp = client.post(
        "/api/categories",
        json={"name": "food"},
        headers=headers,
    )
    assert dup_resp.status_code == 409

    # Attach an expense to Food
    exp_resp = client.post(
        "/api/expenses",
        json={"amount": "12.00", "category_id": food_id, "expense_date": "2026-12-02"},
        headers=headers,
    )
    assert exp_resp.status_code == 201

    list_resp = client.get("/api/categories", headers=headers)
    assert list_resp.status_code == 200
    cats = {item["name"]: item for item in list_resp.json()}
    assert cats["Food"]["expense_count"] == 1
    assert cats["Travel"]["expense_count"] == 0

    # Cannot delete Food while it has expenses
    del_food = client.delete(f"/api/categories/{food_id}", headers=headers)
    assert del_food.status_code == 409

    # Can delete unused Travel category
    del_travel = client.delete(f"/api/categories/{travel_id}", headers=headers)
    assert del_travel.status_code == 204
