import { useState } from "react";
import { Wallet } from "lucide-react";
import { api, setStoredToken } from "../api/client";

function validatePassword(password) {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one special character.";
  }
  return "";
}

export default function AuthView({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (mode === "signup") {
      const passwordError = validatePassword(password);
      if (passwordError) {
        setError(passwordError);
        return;
      }
    }

    setSubmitting(true);
    try {
      const result =
        mode === "signup"
          ? await api.signup({ name: name.trim(), email: email.trim(), password })
          : await api.login({ email: email.trim(), password });

      setStoredToken(result.access_token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="card shadow-sm w-100" style={{ maxWidth: 420 }}>
        <div className="card-body p-4">
          <div className="d-flex align-items-center gap-2 mb-3">
            <span className="bg-primary text-white rounded p-2 d-inline-flex">
              <Wallet size={20} />
            </span>
            <div>
              <h1 className="h5 mb-0 fw-bold">Personal Expense Tracker</h1>
              <small className="text-muted">Track your daily spending</small>
            </div>
          </div>

          <ul className="nav nav-pills nav-fill mb-3 bg-light p-1 rounded" role="tablist">
            <li className="nav-item">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={`nav-link ${mode === "login" ? "active" : "text-secondary"}`}
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
              >
                Log In
              </button>
            </li>
            <li className="nav-item">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={`nav-link ${mode === "signup" ? "active" : "text-secondary"}`}
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
              >
                Sign Up
              </button>
            </li>
          </ul>

          {error && (
            <div className="alert alert-danger py-2" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <div className="mb-3">
                <label className="form-label">Full Name</label>
                <input
                  className="form-control"
                  type="text"
                  required
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                className="form-control"
                type="email"
                required
                placeholder="alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Password</label>
              <input
                className="form-control"
                type="password"
                required
                placeholder={mode === "signup" ? "Create a strong password" : "Enter your password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "signup" && (
                <div className="form-text">
                  Min 8 chars, with uppercase, lowercase, number, and special character.
                </div>
              )}
            </div>

            <button className="btn btn-primary w-100" type="submit" disabled={submitting}>
              {submitting ? "Please wait..." : mode === "signup" ? "Create Account" : "Log In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
