import { formatCurrency, formatMonthLabel } from "../utils/format";

export default function SummaryCards({ overallTotal, totalCount, categoriesCount, budgetStatus }) {
  const hasBudget = budgetStatus && budgetStatus.budget_amount !== null;
  const overBy = hasBudget ? Math.abs(Number(budgetStatus.remaining_amount || 0)) : 0;

  return (
    <div className="d-flex flex-column gap-3">
      {hasBudget && budgetStatus.is_over_budget && (
        <div className="alert alert-danger mb-0" role="alert">
          <strong>Monthly Budget Exceeded ({formatMonthLabel(budgetStatus.month)}):</strong> You
          have spent {formatCurrency(budgetStatus.spent_amount)} against your{" "}
          {formatCurrency(budgetStatus.budget_amount)} budget — over by{" "}
          <strong>{formatCurrency(overBy)}</strong>.
        </div>
      )}

      {hasBudget && !budgetStatus.is_over_budget && budgetStatus.is_near_limit && (
        <div className="alert alert-warning mb-0" role="alert">
          <strong>Approaching Monthly Limit ({formatMonthLabel(budgetStatus.month)}):</strong> You
          have used <strong>{budgetStatus.percentage_used}%</strong> of your{" "}
          {formatCurrency(budgetStatus.budget_amount)} budget (
          {formatCurrency(budgetStatus.remaining_amount)} remaining).
        </div>
      )}

      <div className="row g-3">
        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small fw-semibold mb-1">Total Amount Spent</div>
              <div className="fs-3 fw-bold">{formatCurrency(overallTotal)}</div>
              <div className="text-muted small">
                Across {totalCount} {totalCount === 1 ? "expense" : "expenses"}
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small fw-semibold mb-1">
                {budgetStatus ? formatMonthLabel(budgetStatus.month) : "Current Month"} Spend
              </div>
              <div className="fs-3 fw-bold">
                {formatCurrency(budgetStatus?.spent_amount || 0)}
              </div>
              <div className="text-muted small">
                {hasBudget
                  ? budgetStatus.is_over_budget
                    ? `Over ${formatCurrency(budgetStatus.budget_amount)} budget`
                    : `${formatCurrency(budgetStatus.remaining_amount)} left of ${formatCurrency(
                        budgetStatus.budget_amount
                      )}`
                  : "No monthly budget set yet"}
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small fw-semibold mb-1">Your Categories</div>
              <div className="fs-3 fw-bold">{categoriesCount}</div>
              <div className="text-muted small">Custom categories linked to your expenses</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
