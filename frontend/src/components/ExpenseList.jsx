import { Pencil, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "../utils/format";

export default function ExpenseList({
  expensesData,
  categories,
  filters,
  loading,
  onFilterChange,
  onResetFilters,
  onPageChange,
  onPageSizeChange,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) {
  const {
    items = [],
    total_count = 0,
    page = 1,
    page_size = 10,
    total_pages = 1,
    filtered_total = 0,
  } = expensesData || {};

  const hasActiveFilters = Boolean(
    filters.category_id || filters.start_date || filters.end_date || (filters.q && filters.q.trim())
  );

  return (
    <section className="card shadow-sm">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap mb-3">
          <div>
            <h2 className="h6 fw-bold mb-1">Expenses (Newest First)</h2>
            <p className="text-muted small mb-0">
              Showing {items.length} of {total_count} matching{" "}
              {total_count === 1 ? "expense" : "expenses"} · Filtered total:{" "}
              <strong>{formatCurrency(filtered_total)}</strong>
            </p>
          </div>

          <button type="button" className="btn btn-primary btn-sm" onClick={onAddExpense}>
            <Plus size={15} className="me-1" />
            New Expense
          </button>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-4">
            <label className="form-label small fw-semibold mb-1">Search Note</label>
            <input
              className="form-control form-control-sm"
              type="text"
              placeholder="Search description..."
              value={filters.q}
              onChange={(e) => onFilterChange({ q: e.target.value })}
            />
          </div>

          <div className="col-md-3">
            <label className="form-label small fw-semibold mb-1">Category</label>
            <select
              className="form-select form-select-sm"
              value={filters.category_id}
              onChange={(e) => onFilterChange({ category_id: e.target.value })}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-2">
            <label className="form-label small fw-semibold mb-1">From Date</label>
            <input
              className="form-control form-control-sm"
              type="date"
              value={filters.start_date}
              onChange={(e) => onFilterChange({ start_date: e.target.value })}
            />
          </div>

          <div className="col-md-2">
            <label className="form-label small fw-semibold mb-1">To Date</label>
            <input
              className="form-control form-control-sm"
              type="date"
              value={filters.end_date}
              onChange={(e) => onFilterChange({ end_date: e.target.value })}
            />
          </div>

          <div className="col-md-1 d-grid">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={!hasActiveFilters}
              onClick={onResetFilters}
            >
              Clear
            </button>
          </div>
        </div>

        {loading && items.length === 0 ? (
          <div className="text-center text-muted py-4">Loading expenses...</div>
        ) : items.length === 0 ? (
          <div className="text-center text-muted py-4">
            {hasActiveFilters
              ? "No expenses match your current filters."
              : "No expenses recorded yet. Click 'Add Expense' to record your first one."}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Note</th>
                  <th className="text-end">Amount</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((exp) => (
                  <tr key={exp.id}>
                    <td className="text-nowrap">{exp.expense_date}</td>
                    <td>
                      <span className="badge rounded-pill text-bg-light border d-inline-flex align-items-center gap-1">
                        <span
                          className="color-dot"
                          style={{ backgroundColor: exp.category_color }}
                        />
                        {exp.category_name}
                      </span>
                    </td>
                    <td className={exp.note ? "" : "text-muted"}>{exp.note || "—"}</td>
                    <td className="text-end fw-semibold text-nowrap">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="text-end text-nowrap">
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm me-1"
                        onClick={() => onEditExpense(exp)}
                        aria-label={`Edit expense ${exp.id}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => onDeleteExpense(exp)}
                        aria-label={`Delete expense ${exp.id}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap border-top pt-3 mt-3">
          <div className="d-flex align-items-center gap-2 small text-muted">
            <span>Rows per page:</span>
            <select
              className="form-select form-select-sm"
              style={{ width: "auto" }}
              value={page_size}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="d-flex align-items-center gap-2 small">
            <span className="text-muted">
              Page {page} of {total_pages}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Prev
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page >= total_pages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
