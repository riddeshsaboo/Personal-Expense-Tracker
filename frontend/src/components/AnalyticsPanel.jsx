import { useEffect, useState } from "react";
import { formatCurrency, formatMonthLabel } from "../utils/format";

export default function AnalyticsPanel({
  summary,
  budgetMonth,
  budgetStatus,
  onBudgetMonthChange,
  onSaveBudget,
  onDeleteBudget,
}) {
  const [budgetInput, setBudgetInput] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (budgetStatus?.budget_amount !== null && budgetStatus?.budget_amount !== undefined) {
      setBudgetInput(String(budgetStatus.budget_amount));
    } else {
      setBudgetInput("");
    }
  }, [budgetStatus]);

  const byCategory = summary?.by_category || [];
  const byMonth = summary?.by_month || [];
  const maxCategory = Math.max(...byCategory.map((c) => Number(c.total_amount)), 1);
  const maxMonth = Math.max(...byMonth.map((m) => Number(m.total_amount)), 1);
  const overall = Number(summary?.overall_total || 0);

  const hasBudget = budgetStatus && budgetStatus.budget_amount !== null;
  const pct = hasBudget ? Math.min(Number(budgetStatus.percentage_used || 0), 100) : 0;
  const barClass = budgetStatus?.is_over_budget
    ? "bg-danger"
    : budgetStatus?.is_near_limit
    ? "bg-warning"
    : "bg-success";

  async function handleBudgetSubmit(e) {
    e.preventDefault();
    const val = Number(budgetInput);
    if (!Number.isFinite(val) || val <= 0) return;
    setSaving(true);
    try {
      await onSaveBudget({ month: budgetMonth, amount: val.toFixed(2) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-3">
      <section className="card shadow-sm">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap mb-3">
            <div>
              <h2 className="h6 fw-bold mb-1">Monthly Budget</h2>
              <p className="text-muted small mb-0">Set a target limit and track spending alerts</p>
            </div>
            <input
              className="form-control form-control-sm"
              type="month"
              style={{ width: "auto" }}
              value={budgetMonth}
              onChange={(e) => onBudgetMonthChange(e.target.value)}
              aria-label="Budget month"
            />
          </div>

          <form onSubmit={handleBudgetSubmit} className="d-flex gap-2 align-items-center flex-wrap">
            <input
              className="form-control form-control-sm"
              style={{ maxWidth: 240 }}
              type="number"
              min="1"
              step="0.01"
              placeholder="Monthly limit (₹)"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" type="submit" disabled={saving || !budgetInput}>
              {saving ? "Saving..." : hasBudget ? "Update Budget" : "Set Budget"}
            </button>
            {hasBudget && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => onDeleteBudget(budgetMonth)}
              >
                Clear
              </button>
            )}
          </form>

          <div className="mt-3">
            {hasBudget ? (
              <>
                <div className="d-flex justify-content-between small mb-1">
                  <span>
                    Spent: <strong>{formatCurrency(budgetStatus.spent_amount)}</strong>
                  </span>
                  <span>
                    Budget: <strong>{formatCurrency(budgetStatus.budget_amount)}</strong> (
                    {budgetStatus.percentage_used}%)
                  </span>
                </div>
                <div className="progress mb-2" style={{ height: 10 }}>
                  <div className={`progress-bar ${barClass}`} style={{ width: `${pct}%` }} />
                </div>
                <div
                  className={`small fw-semibold ${
                    budgetStatus.is_over_budget ? "text-danger" : "text-muted"
                  }`}
                >
                  {budgetStatus.is_over_budget
                    ? `Over budget by ${formatCurrency(
                        Math.abs(Number(budgetStatus.remaining_amount))
                      )}`
                    : `${formatCurrency(budgetStatus.remaining_amount)} remaining for ${formatMonthLabel(
                        budgetMonth
                      )}`}
                </div>
              </>
            ) : (
              <p className="text-muted small mb-0">
                Spent in {formatMonthLabel(budgetMonth)}:{" "}
                <strong>{formatCurrency(budgetStatus?.spent_amount || 0)}</strong>. Set a monthly
                budget above to get overspend alerts.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="row g-3">
        <div className="col-lg-6">
          <section className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-1">Spend by Category</h2>
              <p className="text-muted small mb-3">Share of total spending per category</p>

              {byCategory.length === 0 ? (
                <div className="text-center text-muted small py-3">
                  Add expenses to see category breakdown.
                </div>
              ) : (
                <>
                  <div className="d-flex flex-column gap-2 mb-3">
                    {byCategory.map((item) => {
                      const amount = Number(item.total_amount);
                      const widthPct = (amount / maxCategory) * 100;
                      const sharePct = overall > 0 ? ((amount / overall) * 100).toFixed(1) : "0.0";
                      return (
                        <div key={item.category_id}>
                          <div className="d-flex justify-content-between small mb-1">
                            <span className="d-inline-flex align-items-center gap-1 fw-semibold">
                              <span
                                className="color-dot"
                                style={{ backgroundColor: item.category_color }}
                              />
                              {item.category_name}
                            </span>
                            <span>
                              {formatCurrency(amount)}{" "}
                              <span className="text-muted">({sharePct}%)</span>
                            </span>
                          </div>
                          <div className="progress" style={{ height: 8 }}>
                            <div
                              className="progress-bar"
                              style={{
                                width: `${widthPct}%`,
                                backgroundColor: item.category_color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="table-responsive">
                    <table className="table table-sm mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Category</th>
                          <th className="text-end">Count</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {byCategory.map((item) => (
                          <tr key={item.category_id}>
                            <td>{item.category_name}</td>
                            <td className="text-end">{item.expense_count}</td>
                            <td className="text-end fw-semibold">
                              {formatCurrency(item.total_amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        <div className="col-lg-6">
          <section className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-1">Spend by Month</h2>
              <p className="text-muted small mb-3">Monthly spending totals</p>

              {byMonth.length === 0 ? (
                <div className="text-center text-muted small py-3">
                  Add expenses to see monthly trends.
                </div>
              ) : (
                <>
                  <div className="d-flex flex-column gap-2 mb-3">
                    {byMonth.slice(0, 6).map((item) => {
                      const amount = Number(item.total_amount);
                      const widthPct = (amount / maxMonth) * 100;
                      return (
                        <div key={item.month}>
                          <div className="d-flex justify-content-between small mb-1">
                            <span className="fw-semibold">{formatMonthLabel(item.month)}</span>
                            <span>{formatCurrency(amount)}</span>
                          </div>
                          <div className="progress" style={{ height: 8 }}>
                            <div className="progress-bar" style={{ width: `${widthPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="table-responsive">
                    <table className="table table-sm mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Month</th>
                          <th className="text-end">Count</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {byMonth.map((item) => (
                          <tr key={item.month}>
                            <td>{formatMonthLabel(item.month)}</td>
                            <td className="text-end">{item.expense_count}</td>
                            <td className="text-end fw-semibold">
                              {formatCurrency(item.total_amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
