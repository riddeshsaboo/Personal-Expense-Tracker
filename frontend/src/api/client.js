const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const TOKEN_KEY = "expense_tracker_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...options.headers };

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (data && typeof data === "object") {
      if (Array.isArray(data.detail)) {
        message = data.detail[0]?.msg || "Validation error";
      } else {
        message = data.detail || data.message || message;
      }
    } else if (typeof data === "string" && data) {
      message = data;
    }
    throw new Error(message);
  }

  return data;
}

function buildExpenseQuery(params = {}) {
  const qs = new URLSearchParams();
  if (params.category_id) qs.set("category_id", String(params.category_id));
  if (params.start_date) qs.set("start_date", params.start_date);
  if (params.end_date) qs.set("end_date", params.end_date);
  if (params.q && params.q.trim()) qs.set("q", params.q.trim());
  if (params.page) qs.set("page", String(params.page));
  if (params.page_size) qs.set("page_size", String(params.page_size));
  const query = qs.toString();
  return query ? `?${query}` : "";
}

export const api = {
  signup(payload) {
    return request("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload) {
    return request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  me() {
    return request("/api/auth/me");
  },

  listCategories() {
    return request("/api/categories");
  },

  createCategory(payload) {
    return request("/api/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteCategory(id) {
    return request(`/api/categories/${id}`, { method: "DELETE" });
  },

  listExpenses(params) {
    return request(`/api/expenses${buildExpenseQuery(params)}`);
  },

  createExpense(payload) {
    return request("/api/expenses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateExpense(id, payload) {
    return request(`/api/expenses/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteExpense(id) {
    return request(`/api/expenses/${id}`, { method: "DELETE" });
  },

  getSummary() {
    return request("/api/summary");
  },

  getBudget(month) {
    const query = month ? `?month=${encodeURIComponent(month)}` : "";
    return request(`/api/budgets${query}`);
  },

  upsertBudget(payload) {
    return request("/api/budgets", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteBudget(month) {
    return request(`/api/budgets?month=${encodeURIComponent(month)}`, {
      method: "DELETE",
    });
  },

  async exportExpensesCsv(params) {
    const token = getStoredToken();
    const response = await fetch(`${API_BASE}/api/expenses/export${buildExpenseQuery(params)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error("Failed to export expenses CSV");
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "expenses.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
