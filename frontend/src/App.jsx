import { useCallback, useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken } from "./api/client";
import AnalyticsPanel from "./components/AnalyticsPanel";
import AuthView from "./components/AuthView";
import CategoryManager from "./components/CategoryManager";
import ExpenseFormModal from "./components/ExpenseFormModal";
import ExpenseList from "./components/ExpenseList";
import Navbar from "./components/Navbar";
import SummaryCards from "./components/SummaryCards";
import Toast from "./components/Toast";
import { getCurrentMonthKey } from "./utils/format";

const DEFAULT_FILTERS = {
  category_id: "",
  start_date: "",
  end_date: "",
  q: "",
};

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [categories, setCategories] = useState([]);
  const [expensesData, setExpensesData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [budgetMonth, setBudgetMonth] = useState(getCurrentMonthKey());
  const [budgetStatus, setBudgetStatus] = useState(null);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loadingExpenses, setLoadingExpenses] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me()
      .then((me) => setUser(me))
      .catch(() => setStoredToken(null))
      .finally(() => setAuthChecking(false));
  }, []);

  const refreshMetadata = useCallback(async () => {
    const [cats, sum, budget] = await Promise.all([
      api.listCategories(),
      api.getSummary(),
      api.getBudget(budgetMonth),
    ]);
    setCategories(cats);
    setSummary(sum);
    setBudgetStatus(budget);
  }, [budgetMonth]);

  const refreshExpenses = useCallback(async () => {
    setLoadingExpenses(true);
    try {
      const data = await api.listExpenses({
        ...filters,
        page,
        page_size: pageSize,
      });
      setExpensesData(data);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingExpenses(false);
    }
  }, [filters, page, pageSize, showToast]);

  useEffect(() => {
    if (!user) return;
    refreshMetadata().catch((err) => showToast(err.message, "error"));
  }, [user, refreshMetadata, showToast]);

  useEffect(() => {
    if (!user) return;
    refreshExpenses();
  }, [user, refreshExpenses]);

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setCategories([]);
    setExpensesData(null);
    setSummary(null);
    setBudgetStatus(null);
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }

  async function handleCreateCategory(payload) {
    try {
      const created = await api.createCategory(payload);
      await refreshMetadata();
      showToast(`Category "${created.name}" created`);
      return created;
    } catch (err) {
      showToast(err.message, "error");
      return null;
    }
  }

  async function handleDeleteCategory(category) {
    try {
      await api.deleteCategory(category.id);
      if (String(filters.category_id) === String(category.id)) {
        setFilters((prev) => ({ ...prev, category_id: "" }));
      }
      await refreshMetadata();
      showToast(`Category "${category.name}" deleted`);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleSaveExpense(payload, editingId) {
    if (editingId) {
      await api.updateExpense(editingId, payload);
      showToast("Expense updated");
    } else {
      await api.createExpense(payload);
      showToast("Expense added");
      setPage(1);
    }
    await Promise.all([refreshMetadata(), refreshExpenses()]);
  }

  async function handleDeleteExpense(expense) {
    try {
      await api.deleteExpense(expense.id);
      showToast("Expense deleted");
      await Promise.all([refreshMetadata(), refreshExpenses()]);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleSaveBudget(payload) {
    try {
      const updated = await api.upsertBudget(payload);
      setBudgetStatus(updated);
      showToast("Monthly budget saved");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleDeleteBudget(month) {
    try {
      await api.deleteBudget(month);
      const refreshed = await api.getBudget(month);
      setBudgetStatus(refreshed);
      showToast("Monthly budget cleared");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleExportCsv() {
    try {
      await api.exportExpensesCsv(filters);
      showToast("Exported expenses.csv");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  if (authChecking) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center text-muted fw-semibold">
        Loading Personal Expense Tracker...
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthenticated={setUser} />;
  }

  return (
    <div className="min-vh-100 d-flex flex-column">
      <Navbar
        user={user}
        onAddExpense={() => {
          setEditingExpense(null);
          setModalOpen(true);
        }}
        onExportCsv={handleExportCsv}
        onLogout={handleLogout}
      />

      <main className="container py-4 d-flex flex-column gap-4">
        <SummaryCards
          overallTotal={summary?.overall_total ?? expensesData?.overall_total ?? 0}
          totalCount={summary?.total_count ?? 0}
          categoriesCount={categories.length}
          budgetStatus={budgetStatus}
        />

        <CategoryManager
          categories={categories}
          onCreateCategory={handleCreateCategory}
          onDeleteCategory={handleDeleteCategory}
        />

        <ExpenseList
          expensesData={expensesData}
          categories={categories}
          filters={filters}
          loading={loadingExpenses}
          onFilterChange={(patch) => {
            setPage(1);
            setFilters((prev) => ({ ...prev, ...patch }));
          }}
          onResetFilters={() => {
            setPage(1);
            setFilters(DEFAULT_FILTERS);
          }}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPage(1);
            setPageSize(size);
          }}
          onAddExpense={() => {
            setEditingExpense(null);
            setModalOpen(true);
          }}
          onEditExpense={(expense) => {
            setEditingExpense(expense);
            setModalOpen(true);
          }}
          onDeleteExpense={handleDeleteExpense}
        />

        <AnalyticsPanel
          summary={summary}
          budgetMonth={budgetMonth}
          budgetStatus={budgetStatus}
          onBudgetMonthChange={setBudgetMonth}
          onSaveBudget={handleSaveBudget}
          onDeleteBudget={handleDeleteBudget}
        />
      </main>

      <ExpenseFormModal
        isOpen={modalOpen}
        editingExpense={editingExpense}
        categories={categories}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        onQuickCreateCategory={handleCreateCategory}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
