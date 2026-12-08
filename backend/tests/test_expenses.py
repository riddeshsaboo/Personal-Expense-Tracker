import csv
import io

from fastapi.testclient import TestClient

from tests.conftest import signup_and_headers


def _create_category(client: TestClient, headers: dict[str, str], name: str) -> int:
    resp = client.post("/api/categories", json={"name": name}, headers=headers)
    assert resp.status_code == 201
    return resp.json()["id"]


def test_expense_crud_ordering_filters_search_and_export(client: TestClient):
    headers = signup_and_headers(client)
    food_id = _create_category(client, headers, "Food")
    bills_id = _create_category(client, headers, "Bills")

    entries = [
        {"amount": "15.50", "category_id": food_id, "expense_date": "2026-12-01", "note": "Coffee shop"},
        {"amount": "120.00", "category_id": bills_id, "expense_date": "2026-12-05", "note": "Internet bill"},
        {"amount": "45.25", "category_id": food_id, "expense_date": "2026-12-03", "note": "=Grocery run"},
    ]
    created_ids = []
    for entry in entries:
        resp = client.post("/api/expenses", json=entry, headers=headers)
        assert resp.status_code == 201
        created_ids.append(resp.json()["id"])

    # Newest first ordering: 2026-12-05, 2026-12-03, 2026-12-01
    list_resp = client.get("/api/expenses", headers=headers)
    assert list_resp.status_code == 200
    body = list_resp.json()
    assert [item["expense_date"] for item in body["items"]] == [
        "2026-12-05",
        "2026-12-03",
        "2026-12-01",
    ]
    assert body["overall_total"] == "180.75"
    assert body["filtered_total"] == "180.75"

    # Filter by category
    food_only = client.get(f"/api/expenses?category_id={food_id}", headers=headers).json()
    assert food_only["total_count"] == 2
    assert food_only["filtered_total"] == "60.75"
    assert food_only["overall_total"] == "180.75"

    # Filter by date range
    range_only = client.get(
        "/api/expenses?start_date=2026-12-02&end_date=2026-12-04", headers=headers
    ).json()
    assert range_only["total_count"] == 1
    assert range_only["items"][0]["note"] == "=Grocery run"

    # Search by note
    search_res = client.get("/api/expenses?q=coffee", headers=headers).json()
    assert search_res["total_count"] == 1
    assert search_res["items"][0]["amount"] == "15.50"

    # Edit expense
    edit_resp = client.patch(
        f"/api/expenses/{created_ids[0]}",
        json={"amount": "20.00", "note": "Coffee and pastry"},
        headers=headers,
    )
    assert edit_resp.status_code == 200
    assert edit_resp.json()["amount"] == "20.00"
    assert edit_resp.json()["note"] == "Coffee and pastry"

    # CSV export respects filters and sanitizes formulas
    export_resp = client.get(f"/api/expenses/export?category_id={food_id}", headers=headers)
    assert export_resp.status_code == 200
    assert "text/csv" in export_resp.headers["content-type"]
    rows = list(csv.reader(io.StringIO(export_resp.text)))
    assert rows[0] == ["Date", "Category", "Amount", "Note"]
    assert rows[1] == ["2026-12-03", "Food", "45.25", "'=Grocery run"]
    assert rows[2] == ["2026-12-01", "Food", "20.00", "Coffee and pastry"]

    # Delete expense
    del_resp = client.delete(f"/api/expenses/{created_ids[1]}", headers=headers)
    assert del_resp.status_code == 204
    after_del = client.get("/api/expenses", headers=headers).json()
    assert after_del["total_count"] == 2
    assert after_del["overall_total"] == "65.25"


def test_expense_pagination(client: TestClient):
    headers = signup_and_headers(client)
    cat_id = _create_category(client, headers, "General")

    for i in range(1, 26):
        resp = client.post(
            "/api/expenses",
            json={
                "amount": "10.00",
                "category_id": cat_id,
                "expense_date": f"2026-12-{i:02d}",
                "note": f"Item {i}",
            },
            headers=headers,
        )
        assert resp.status_code == 201

    p1 = client.get("/api/expenses?page=1&page_size=10", headers=headers).json()
    assert p1["total_count"] == 25
    assert p1["total_pages"] == 3
    assert len(p1["items"]) == 10
    assert p1["items"][0]["expense_date"] == "2026-12-25"
    assert p1["overall_total"] == "250.00"

    p3 = client.get("/api/expenses?page=3&page_size=10", headers=headers).json()
    assert len(p3["items"]) == 5
    assert p3["items"][-1]["expense_date"] == "2026-12-01"


def test_validation_and_health(client: TestClient):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}

    headers = signup_and_headers(client)
    cat_id = _create_category(client, headers, "Misc")

    # Non-positive amount rejected
    bad_amount = client.post(
        "/api/expenses",
        json={"amount": "0", "category_id": cat_id, "expense_date": "2026-12-01"},
        headers=headers,
    )
    assert bad_amount.status_code == 422

    # Invalid date range rejected
    bad_range = client.get(
        "/api/expenses?start_date=2026-12-10&end_date=2026-12-01",
        headers=headers,
    )
    assert bad_range.status_code == 400

