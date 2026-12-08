from fastapi.testclient import TestClient

from tests.conftest import signup_and_headers


def test_summary_and_monthly_budget(client: TestClient):
    headers = signup_and_headers(client)

    food_id = client.post("/api/categories", json={"name": "Food", "color": "#10b981"}, headers=headers).json()["id"]
    travel_id = client.post("/api/categories", json={"name": "Travel", "color": "#3b82f6"}, headers=headers).json()["id"]

    for payload in [
        {"amount": "50.00", "category_id": food_id, "expense_date": "2026-11-15", "note": "Dinner"},
        {"amount": "450.00", "category_id": travel_id, "expense_date": "2026-12-02", "note": "Flight"},
        {"amount": "400.00", "category_id": food_id, "expense_date": "2026-12-04", "note": "Groceries"},
    ]:
        assert client.post("/api/expenses", json=payload, headers=headers).status_code == 201

    summary = client.get("/api/summary", headers=headers).json()
    assert summary["overall_total"] == "900.00"
    assert summary["total_count"] == 3
    assert summary["by_category"][0]["category_name"] == "Food"
    assert summary["by_category"][0]["total_amount"] == "450.00"
    assert summary["by_month"][0]["month"] == "2026-12"
    assert summary["by_month"][0]["total_amount"] == "850.00"
    assert summary["by_month"][1]["month"] == "2026-11"
    assert summary["by_month"][1]["total_amount"] == "50.00"

    # Unset budget initially
    initial_budget = client.get("/api/budgets?month=2026-12", headers=headers).json()
    assert initial_budget["budget_amount"] is None
    assert initial_budget["spent_amount"] == "850.00"
    assert initial_budget["is_over_budget"] is False

    # Set budget to 1000 -> 85% used -> near limit, not over
    near_budget = client.put(
        "/api/budgets",
        json={"month": "2026-12", "amount": "1000.00"},
        headers=headers,
    ).json()
    assert near_budget["percentage_used"] == 85.0
    assert near_budget["is_near_limit"] is True
    assert near_budget["is_over_budget"] is False
    assert near_budget["remaining_amount"] == "150.00"

    # Lower budget to 800 -> over budget!
    over_budget = client.put(
        "/api/budgets",
        json={"month": "2026-12", "amount": "800.00"},
        headers=headers,
    ).json()
    assert over_budget["is_over_budget"] is True
    assert over_budget["is_near_limit"] is False
    assert over_budget["remaining_amount"] == "-50.00"

    # Delete budget
    assert client.delete("/api/budgets?month=2026-12", headers=headers).status_code == 204
    after_del = client.get("/api/budgets?month=2026-12", headers=headers).json()
    assert after_del["budget_amount"] is None
