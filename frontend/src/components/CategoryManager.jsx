import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const PRESET_COLORS = ["#0d6efd", "#198754", "#ffc107", "#dc3545", "#0dcaf0", "#6f42c1", "#d63384"];
const STARTER_SUGGESTIONS = [
  { name: "Food", color: "#198754" },
  { name: "Travel", color: "#0d6efd" },
  { name: "Bills", color: "#ffc107" },
  { name: "Shopping", color: "#6f42c1" },
];

export default function CategoryManager({ categories, onCreateCategory, onDeleteCategory }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);

  const existingNames = new Set(categories.map((c) => c.name.toLowerCase()));
  const availableStarters = STARTER_SUGGESTIONS.filter(
    (s) => !existingNames.has(s.name.toLowerCase())
  );

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const ok = await onCreateCategory({ name: name.trim(), color });
      if (ok) {
        setName("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card shadow-sm">
      <div className="card-body">
        <h2 className="h6 fw-bold mb-1">Expense Categories</h2>
        <p className="text-muted small mb-3">Create custom categories to organize your spending</p>

        <form onSubmit={handleSubmit} className="d-flex gap-2 align-items-center flex-wrap mb-3">
          <input
            className="form-control form-control-sm"
            style={{ maxWidth: 260 }}
            type="text"
            placeholder="New category (e.g. Groceries)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
          <div className="d-flex gap-1 align-items-center" aria-label="Category color">
            {PRESET_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Color ${swatch}`}
                className="rounded-circle p-0"
                style={{
                  width: 22,
                  height: 22,
                  backgroundColor: swatch,
                  border: color === swatch ? "2px solid #212529" : "2px solid transparent",
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
          <button
            className="btn btn-primary btn-sm"
            type="submit"
            disabled={submitting || !name.trim()}
          >
            <Plus size={15} className="me-1" />
            Add
          </button>
        </form>

        {categories.length === 0 ? (
          <p className="text-muted small mb-2">
            No categories yet. Add one above or pick a starter below:
          </p>
        ) : (
          <div className="d-flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat.id}
                className="badge rounded-pill text-bg-light border d-inline-flex align-items-center gap-2 py-2 px-3"
              >
                <span className="color-dot" style={{ backgroundColor: cat.color }} />
                <span>{cat.name}</span>
                <span className="text-muted">({cat.expense_count})</span>
                <button
                  type="button"
                  className="btn btn-link btn-sm text-danger p-0 border-0"
                  onClick={() => onDeleteCategory(cat)}
                  aria-label={`Delete category ${cat.name}`}
                >
                  <Trash2 size={13} />
                </button>
              </span>
            ))}
          </div>
        )}

        {availableStarters.length > 0 && (
          <div className="d-flex align-items-center flex-wrap gap-2 mt-3">
            <span className="text-muted small">Quick add:</span>
            {availableStarters.map((starter) => (
              <button
                key={starter.name}
                type="button"
                className="btn btn-outline-secondary btn-sm py-0 px-2"
                onClick={() => onCreateCategory(starter)}
              >
                + {starter.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
