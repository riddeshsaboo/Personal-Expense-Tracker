import { useEffect, useState } from "react";
import { getTodayDateString } from "../utils/format";

export default function ExpenseFormModal({
  isOpen,
  editingExpense,
  categories,
  onClose,
  onSave,
  onQuickCreateCategory,
}) {
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [expenseDate, setExpenseDate] = useState(getTodayDateString());
  const [note, setNote] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setCategoryId(String(editingExpense.category_id));
      setExpenseDate(editingExpense.expense_date);
      setNote(editingExpense.note || "");
    } else {
      setAmount("");
      setCategoryId(categories[0] ? String(categories[0].id) : "");
      setExpenseDate(getTodayDateString());
      setNote("");
    }
    setNewCategoryName("");
  }, [isOpen, editingExpense, categories]);

  if (!isOpen) return null;

  async function handleQuickCategory() {
    if (!newCategoryName.trim()) return;
    const created = await onQuickCreateCategory({ name: newCategoryName.trim(), color: "#0d6efd" });
    if (created) {
      setCategoryId(String(created.id));
      setNewCategoryName("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter an amount greater than 0.");
      return;
    }
    if (!categoryId) {
      setError("Please select or create a category first.");
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          amount: parsedAmount.toFixed(2),
          category_id: Number(categoryId),
          expense_date: expenseDate,
          note: note.trim(),
        },
        editingExpense?.id
      );
      onClose();
    } catch (err) {
      setError(err.message || "Could not save expense");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title h5 mb-0">
              {editingExpense ? "Edit Expense" : "Add Expense"}
            </h2>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}

              <div className="mb-3">
                <label className="form-label">Amount (₹)</label>
                <input
                  className="form-control"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="expense-category-select">
                  Category
                </label>
                {categories.length > 0 ? (
                  <select
                    id="expense-category-select"
                    className="form-select"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="input-group">
                    <input
                      className="form-control"
                      type="text"
                      placeholder="Create first category (e.g. Food)"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={handleQuickCategory}
                    >
                      Create
                    </button>
                  </div>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label">Date</label>
                <input
                  className="form-control"
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                />
              </div>

              <div className="mb-0">
                <label className="form-label">Note / Description (optional)</label>
                <input
                  className="form-control"
                  type="text"
                  maxLength={500}
                  placeholder="Lunch with team, train ticket, etc."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? "Saving..." : editingExpense ? "Save Changes" : "Add Expense"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
