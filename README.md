# Personal Expense Tracker

A full-stack personal expense tracker built with **React (Vite + Bootstrap)**, **FastAPI**, and **PostgreSQL**.

## Architecture

- **Frontend (`frontend/`)**: React + Bootstrap 5 single-page application served with Vite in development and Nginx in production (`http://localhost:3000` in Docker).
- **Backend (`backend/`)**: FastAPI REST API with SQLAlchemy 2.0 ORM, Pydantic v2 validation, bcrypt password hashing, and JWT Bearer authentication.
- **Database**: Separate PostgreSQL 16 server storing `users`, `categories`, `expenses`, and `monthly_budgets` in linked relational tables with foreign keys (`user_id`, `category_id`).

### Database Schema

- **`users`**: `id`, `name`, `email` (unique), `hashed_password`, `created_at`
- **`categories`**: `id`, `user_id` (`FK -> users.id`), `name`, `color`, `created_at` (unique per user)
- **`expenses`**: `id`, `user_id` (`FK -> users.id`), `category_id` (`FK -> categories.id`), `amount` (`NUMERIC(12, 2)`), `expense_date`, `note`, `created_at`, `updated_at`
- **`monthly_budgets`**: `id`, `user_id` (`FK -> users.id`), `month` (`YYYY-MM`), `amount` (`NUMERIC(12, 2)`), `created_at`, `updated_at`

## Features Implemented

### Core Features
- **Authentication & Data Isolation**: Sign up and log in with email/password (passwords require at least 8 characters with uppercase, lowercase, number, and special character); every API endpoint scopes queries strictly to the authenticated user.
- **Custom Categories**: Create and delete user-owned expense categories (with color swatches and quick-add starter suggestions). Categories with existing expenses are protected from accidental deletion.
- **Expense Tracking**: Add expenses with an amount, category, date, and optional note.
- **Newest-First Listing**: Expenses are sorted newest first (`expense_date DESC, created_at DESC, id DESC`).
- **Total Amount Spent**: Live overall total spent across all recorded expenses, plus filtered totals when searching/filtering.
- **Delete Expenses**: Delete any expense with instant recalculation of totals, summaries, and budget status.

### Bonus Features
- **Edit Expenses**: Update amount, category, date, or note on any existing expense.
- **Filters**: Filter expenses by category and/or date range (`start_date`, `end_date`).
- **Search**: Case-insensitive search across expense notes/descriptions.
- **Summary & Visual Charts**: Spending breakdown per category and per month with both progress bar charts and summary tables.
- **Monthly Budget & Overspend Warning**: Set a monthly spending budget (`YYYY-MM`) and receive warning banners at ≥80% usage and over-budget alerts above 100%.
- **Pagination**: Server-side pagination with configurable page sizes (`10`, `25`, `50`).
- **CSV Export**: Download matching expenses (newest first, formula-injection sanitized) via `GET /api/expenses/export`.
- **One-Command Docker Setup**: Run PostgreSQL, FastAPI, and React together via Docker Compose.
- **Automated Backend Tests**: Comprehensive `pytest` test suite covering auth, user isolation, categories, expenses CRUD, sorting, filtering, search, pagination, CSV export, summary, and monthly budgets.

---

## Quick Start (One-Command Setup with Docker)

1. *(Optional)* Copy `.env.example` to `.env` and customize `SECRET_KEY` or database credentials:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL, FastAPI backend, and React frontend with a single command:
   ```bash
   docker-compose up --build
   # or, with Docker Compose v2 plugin:
   docker compose up --build
   ```
3. Open the app in your browser:
   - **Frontend**: http://localhost:3000
   - **Backend API Docs (Swagger)**: http://localhost:8000/docs

---

## Local Development Setup (Step-by-Step)

Follow these steps to start the **Database**, **Backend**, and **Frontend** individually:

### Step 1: Start the PostgreSQL Database
Start PostgreSQL using Docker (recommended):
```bash
docker-compose up -d db
```
*(Or use your own local PostgreSQL server with a database named `expense_tracker`.)*

Verify PostgreSQL is accepting connections:
```bash
docker exec expense_tracker_db pg_isready -U expense_user -d expense_tracker
```

Configure the backend environment file:
```bash
cp backend/.env.example backend/.env
```
If using Docker for PostgreSQL (`db` service), update `backend/.env` so `DATABASE_URL` uses `127.0.0.1` (or `localhost`):
```env
DATABASE_URL=postgresql+psycopg://expense_user:expense_pass@127.0.0.1:5432/expense_tracker
```

### Step 2: Start the FastAPI Backend
Open a terminal in the project root:
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
DATABASE_URL=postgresql+psycopg://expense_user:expense_pass@127.0.0.1:5432/expense_tracker uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- The backend automatically creates all database tables on startup.
- API docs are available at **http://127.0.0.1:8000/docs**.
- Health check: **http://127.0.0.1:8000/api/health** (`{"status":"ok"}`).

### Step 3: Start the React Frontend
Open a second terminal in the project root:
```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```
- Open **http://127.0.0.1:5173/** in your browser (Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`).

### Stopping the App
- Press `Ctrl + C` in the frontend and backend terminals.
- Stop the PostgreSQL container:
  ```bash
  docker-compose down
  ```
  *(Add `-v` if you also want to delete the persisted database volume.)*

---

## Running Backend Tests

```bash
cd backend
.venv/bin/pytest -v
```

---

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Get current user profile |
| `GET` | `/api/categories` | List current user's categories with expense counts |
| `POST` | `/api/categories` | Create a new category |
| `DELETE` | `/api/categories/{id}` | Delete an unused category |
| `GET` | `/api/expenses` | List paginated expenses newest first (`category_id`, `start_date`, `end_date`, `q`, `page`, `page_size`) |
| `POST` | `/api/expenses` | Create a new expense |
| `PATCH` | `/api/expenses/{id}` | Edit an existing expense |
| `DELETE` | `/api/expenses/{id}` | Delete an expense |
| `GET` | `/api/expenses/export` | Download filtered expenses as CSV |
| `GET` | `/api/summary` | Get totals per category and per month |
| `GET` | `/api/budgets?month=YYYY-MM` | Get monthly budget and spending status |
| `PUT` | `/api/budgets` | Set or update monthly budget |
| `DELETE` | `/api/budgets?month=YYYY-MM` | Clear monthly budget |
| `GET` | `/api/health` | Healthcheck verifying API and DB connectivity |

---

## Deployment Guide

To deploy online (e.g. Render, Railway, or Fly.io):
1. **Database**: Provision a managed PostgreSQL instance and copy its connection string (`postgresql+psycopg://...`).
2. **Backend**: Deploy `./backend/Dockerfile` with environment variables `DATABASE_URL`, a strong random `SECRET_KEY`, and `CORS_ORIGINS` set to your frontend URL.
3. **Frontend**: Build `./frontend` (`npm run build`) with `VITE_API_BASE_URL` pointing to your deployed backend URL (or deploy `./frontend/Dockerfile` with `nginx.conf` updated to point `/api/` to your backend service).
