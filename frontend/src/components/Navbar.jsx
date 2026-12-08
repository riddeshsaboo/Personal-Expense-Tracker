import { Download, LogOut, Plus, Wallet } from "lucide-react";

export default function Navbar({ user, onAddExpense, onExportCsv, onLogout }) {
  return (
    <nav className="navbar navbar-light bg-white border-bottom sticky-top">
      <div className="container py-1 d-flex justify-content-between align-items-center gap-2 flex-wrap">
        <span className="navbar-brand fw-bold d-flex align-items-center gap-2 mb-0">
          <span className="bg-primary text-white rounded p-1 d-inline-flex">
            <Wallet size={18} />
          </span>
          Personal Expense Tracker
        </span>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddExpense}>
            <Plus size={16} className="me-1" />
            Add Expense
          </button>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onExportCsv}>
            <Download size={16} className="me-1" />
            Export CSV
          </button>
          <span className="badge rounded-pill text-bg-light border py-2 px-3" title={user?.email}>
            {user?.name}
          </span>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={onLogout}
            aria-label="Sign out"
          >
            <LogOut size={15} className="me-1" />
            Sign Out
          </button>
        </div>
      </div>
    </nav>
  );
}
