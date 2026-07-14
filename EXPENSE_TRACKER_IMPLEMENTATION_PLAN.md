# Expense Tracker — Technical Implementation Plan

## 1. Architecture and decisions

Build a single repository with a Django REST API and a React single-page application (SPA).

- **Backend:** Python 3.12, Django 5, Django REST Framework (DRF)
- **Frontend:** React 18+, TypeScript, Vite, React Router, TanStack Query
- **Database:** PostgreSQL 16 in production; SQLite only for zero-setup local development
- **Authentication:** HttpOnly cookie-based JWT (access + refresh token), with CSRF protection for unsafe requests. This keeps tokens unavailable to browser JavaScript.
- **Styling:** Tailwind CSS or a component library such as Material UI; use responsive cards and accessible forms.
- **Deployment:** Docker Compose locally/production-like; environment variables for secrets and database settings.

### High-level request flow

```text
React SPA → HTTPS → Django/DRF API → PostgreSQL
                    ├─ Auth + permissions
                    ├─ Financial transaction services
                    ├─ Savings/plan calculation service
                    └─ Django admin (staff only)
```

Use a single `Transaction` table for income and expenses. A `type` field prevents duplicated reporting logic and makes the savings formula reliable.

## 2. Repository layout

```text
expensetracker/
├─ backend/
│  ├─ config/                    # Django project settings and root URLs
│  ├─ apps/
│  │  ├─ accounts/               # custom user, auth, profile
│  │  ├─ finances/               # categories, transactions, budgets
│  │  ├─ planning/                # monthly plans and recommendations
│  │  └─ reporting/               # dashboard aggregation endpoints
│  ├─ manage.py
│  ├─ requirements.txt
│  └─ .env.example
├─ frontend/
│  ├─ src/
│  │  ├─ api/                    # HTTP client and endpoint modules
│  │  ├─ components/             # reusable presentational components
│  │  ├─ features/               # route-specific feature components
│  │  ├─ hooks/
│  │  ├─ pages/
│  │  ├─ routes/
│  │  ├─ types/
│  │  └─ main.tsx
│  ├─ package.json
│  └─ vite.config.ts
├─ docker-compose.yml
├─ Makefile
└─ README.md
```

## 3. Setup instructions

### Backend

```powershell
mkdir backend, frontend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install Django djangorestframework djangorestframework-simplejwt psycopg[binary] django-cors-headers python-dotenv
django-admin startproject config backend
cd backend
python manage.py startapp accounts
python manage.py startapp finances
python manage.py startapp planning
python manage.py startapp reporting
```

Set `AUTH_USER_MODEL = "accounts.User"` before the first migration. Configure DRF, CORS, PostgreSQL from `DATABASE_URL`, timezone, and cookie security in `config/settings.py`.

### Frontend

```powershell
cd ..\frontend
npm create vite@latest . -- --template react-ts
npm install react-router-dom @tanstack/react-query axios react-hook-form zod @hookform/resolvers recharts
npm install -D tailwindcss postcss autoprefixer
```

During development, configure Vite to proxy `/api` to `http://localhost:8000`; keep `withCredentials: true` on the Axios client.

### Local services and quality gates

```powershell
# terminal 1
cd backend; python manage.py migrate; python manage.py runserver
# terminal 2
cd frontend; npm run dev
# useful checks
cd backend; python manage.py test
cd frontend; npm run lint; npm run build
```

## 4. Database schema

All money uses `DecimalField(max_digits=12, decimal_places=2)`, never `float`. Add `created_at` and `updated_at` fields where relevant. Store dates in the user’s configured local timezone; persist timestamps in UTC.

| Model | Essential fields | Purpose / constraints |
|---|---|---|
| `User` | `email` (unique), `password`, `first_name`, `last_name`, `is_active`, `is_staff` | Custom `AbstractUser` using email as `USERNAME_FIELD`; no financial data is shared by default. |
| `UserProfile` | `user` (one-to-one), `currency`, `timezone`, `monthly_savings_target`, `onboarding_complete` | Personalization and display preferences. |
| `Category` | `owner` (nullable FK), `name`, `kind` (`income`/`expense`), `color`, `is_default`, `is_archived` | Default categories are global; custom categories belong to their owner. Unique by owner/name/kind. |
| `Transaction` | `user`, `category`, `type`, `amount`, `transaction_date`, `description`, `notes`, `is_recurring` | A positive amount only. `type` must match category kind. Index `(user, transaction_date)` and `(user, type, transaction_date)`. |
| `SavingsPlan` | `user`, `month` (first day), `available_savings`, `target_amount`, `recommended_amount`, `status`, `generated_at` | One record per user/month. `status`: draft, active, achieved, missed. |
| `PlanRecommendation` | `plan`, `title`, `description`, `action_type`, `suggested_amount`, `priority`, `is_completed` | Concrete plan actions such as “move ₹2,000 to emergency fund.” |
| `AuditEvent` | `actor` nullable, `event_type`, `target_user`, `metadata`, `created_at` | Login, account admin actions, plan generation, and other platform activity. Do not store passwords or raw tokens. |

Key relationship: `User → Transaction`, `User → SavingsPlan`, `SavingsPlan → PlanRecommendation`. Every API query for financial records must filter by `request.user`, except restricted administrative reporting.

### Core model sketch

```python
# apps/finances/models.py
class Transaction(models.Model):
    class Type(models.TextChoices):
        INCOME = "income", "Income"
        EXPENSE = "expense", "Expense"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    category = models.ForeignKey(Category, on_delete=models.PROTECT)
    type = models.CharField(max_length=7, choices=Type.choices)
    amount = models.DecimalField(max_digits=12, decimal_places=2,
                                 validators=[MinValueValidator(Decimal("0.01"))])
    transaction_date = models.DateField(db_index=True)
    description = models.CharField(max_length=160)
    notes = models.TextField(blank=True)
    is_recurring = models.BooleanField(default=False)

    class Meta:
        indexes = [models.Index(fields=["user", "transaction_date"])]
```

## 5. API specification

Prefix all endpoints with `/api/v1/`. JSON bodies use ISO dates (`YYYY-MM-DD`) and money strings (`"2500.00"`) to preserve precision. Standard errors return `{ "detail": "...", "fields": { ... } }`.

| Method and route | Authorization | Behavior |
|---|---|---|
| `POST /auth/register/` | public | Create account, profile, default categories, audit event. |
| `POST /auth/login/` | public | Validate email/password; set secure access and refresh cookies. |
| `POST /auth/refresh/` | refresh cookie | Rotate access cookie. |
| `POST /auth/logout/` | authenticated | Clear cookies / blacklist refresh token if configured. |
| `GET/PATCH /me/` | authenticated | Get or edit profile and savings target. |
| `GET/POST /categories/` | authenticated | List usable categories / create custom category. |
| `PATCH/DELETE /categories/{id}/` | owner | Edit/archive custom category (do not delete used categories). |
| `GET/POST /transactions/` | authenticated | Paginated/filterable list or create transaction. Filters: `month`, `type`, `category`, `search`. |
| `GET/PATCH/DELETE /transactions/{id}/` | owner | Retrieve, update, or delete one record. |
| `GET /dashboard/?month=YYYY-MM` | authenticated | Income, expenses, savings, category totals, recent transactions, target progress. |
| `GET /reports/monthly/?from=YYYY-MM&to=YYYY-MM` | authenticated | Time-series summaries for charts. |
| `POST /savings-plans/generate/` | authenticated | Recalculate/save the selected month’s plan. Idempotent for user/month. |
| `GET /savings-plans/?month=YYYY-MM` | authenticated | Current plan plus its recommendations. |
| `PATCH /recommendations/{id}/` | plan owner | Mark a recommendation complete. |
| `GET /admin/overview/` | staff | Platform totals, active users, transaction volume, recent audit events. |
| `GET /admin/users/` | staff | Paginated user directory with safe aggregate metrics. |
| `GET /admin/users/{id}/financial-summary/` | staff | User-level totals and plan status, audit logged. |
| `PATCH /admin/users/{id}/status/` | superuser | Activate/deactivate account; audit logged. |

Apply server-side pagination, max page sizes, date validation, ownership permissions, DRF throttling on auth endpoints, and OpenAPI documentation (for example, `drf-spectacular`).

## 6. Savings calculation and plan generation

For a selected calendar month in the profile timezone:

```text
monthly_income   = Σ income transaction amounts
monthly_expenses = Σ expense transaction amounts
net_savings      = monthly_income − monthly_expenses
savings_rate     = net_savings / monthly_income × 100  (0 if no income)
```

Calculate aggregates in the database with `Sum` and filtered queries; never trust a frontend calculation for the official result. Return negative `net_savings` as a deficit, clearly labelled.

### Deterministic first-version plan rules

1. Calculate current month income, expenses, net savings, expense category totals, and the profile target.
2. Set `recommended_amount` to `min(max(net_savings, 0), target)` when a target exists; otherwise use `max(net_savings, 0) * 0.20` as a suggested transfer. This is transparent and conservative.
3. Create 2–4 recommendations:
   - If net savings is positive: transfer the recommended amount; optionally assign remaining savings to an emergency fund or goal.
   - If target is not met: state the shortfall and propose a weekly amount (`shortfall / weeks_remaining`, rounded up).
   - If net savings is zero/negative: surface the highest discretionary expense category and a specific reduction goal (for example, reduce it by 10%); do not suggest saving money the user does not have.
   - If savings rate ≥ 20%: celebrate the milestone and suggest maintaining or increasing automation.
4. Upsert the `SavingsPlan` for `(user, month)` and replace only system-generated incomplete recommendations. Preserve user-completed items.
5. Return assumptions and values used, so the user understands every recommendation.

Keep this rule engine as `apps/planning/services.py`. It can later incorporate recurring bills, salary schedules, explicit goals, or ML-driven recommendations without changing API clients.

```python
def monthly_summary(user, month_start):
    qs = Transaction.objects.filter(user=user,
        transaction_date__gte=month_start,
        transaction_date__lt=month_start + relativedelta(months=1))
    totals = qs.aggregate(
        income=Sum("amount", filter=Q(type="income")),
        expenses=Sum("amount", filter=Q(type="expense")),
    )
    income = totals["income"] or Decimal("0.00")
    expenses = totals["expenses"] or Decimal("0.00")
    return {"income": income, "expenses": expenses, "savings": income - expenses}
```

## 7. React component structure

```text
src/
├─ api/          auth.ts, transactions.ts, dashboard.ts, plans.ts, admin.ts
├─ components/
│  ├─ layout/    AppShell, Sidebar, Header, ProtectedRoute
│  ├─ finance/   SummaryCard, TransactionForm, TransactionTable, CategorySelect
│  ├─ plans/     SavingsPlanCard, RecommendationList, GoalProgress
│  └─ charts/    SpendingByCategoryChart, MonthlyTrendChart
├─ pages/        LoginPage, RegisterPage, DashboardPage, TransactionsPage,
│                SavingsPlanPage, ProfilePage, AdminOverviewPage, AdminUsersPage
├─ features/     auth/, transactions/, dashboard/, savingsPlan/, admin/
├─ hooks/        useAuth, useMonth, useDebounce
├─ routes/       index.tsx
└─ types/        api.ts, finance.ts
```

Routes: public `/login`, `/register`; authenticated `/dashboard`, `/transactions`, `/savings-plan`, `/profile`; staff-only `/admin/overview`, `/admin/users`. On small screens, provide a persistent “Add transaction” action. Dashboard order: month selector → income/expense/savings cards → target progress → spending chart → recent activity → plan teaser.

Use React Hook Form + Zod for immediate validation, TanStack Query for cache/invalidation, and optimistic updates only for low-risk UI state. Invalidate dashboard, transactions, reporting, and plan queries after a transaction mutation.

## 8. Authentication and authorization flow

1. Registration validates email/password, creates `User` and `UserProfile`, seeds default categories, and signs the user in.
2. Login sets short-lived access JWT and longer refresh JWT as `HttpOnly`, `Secure`, `SameSite=Lax` cookies. The server also issues a CSRF cookie/token.
3. Axios sends cookies (`withCredentials`) and the CSRF header for `POST`, `PATCH`, and `DELETE`.
4. On an access-token expiry response, call `/auth/refresh/` once, retry the original request, then redirect to login if refresh fails.
5. Django authenticates the JWT, attaches `request.user`, and object-level permissions ensure data ownership.
6. `IsAdminUser` guards custom admin API endpoints; Django’s built-in `/admin/` separately serves operational management to staff/superusers.
7. Logout clears both auth cookies and records an audit event.

For a simpler same-domain deployment, secure Django session authentication plus CSRF is also valid. Do not store bearer tokens in `localStorage`.

## 9. Admin interface requirements

Use both surfaces:

- **Django admin:** register User, UserProfile, Category, Transaction, SavingsPlan, PlanRecommendation, and AuditEvent. Configure list filters, safe read-only audit fields, search by email, date hierarchy, and inline plan recommendations. This is fastest and best for operational data corrections.
- **React staff dashboard:** platform overview cards (total users, 7/30-day active users, monthly transaction volume, total income/expenses, generated plans), trends, recent activity, user directory, status management, and safe per-user financial summaries.

Admin protections: staff/superuser role checks, all management mutations audited, PII-minimised list views, no password visibility, pagination, confirmation before account deactivation, and rate-limited admin endpoints.

## 10. Implementation sequence

1. Initialize Git, Python virtual environment, Django project, Vite React app, linting, formatting, `.env.example`, and Docker Compose/PostgreSQL.
2. Implement the custom User/Profile models and migrations; configure settings, JWT cookies, CORS/CSRF, registration/login/logout/profile API, and auth tests.
3. Add Category and Transaction models, serializers, ownership permissions, CRUD endpoints, filters, default category seeding, and unit tests.
4. Build the React auth screens, route guards, application shell, profile settings, and transaction create/list/edit/delete UX.
5. Implement the database-backed summary service and dashboard/reports endpoints; add dashboard cards, charts, responsive month selector, and empty states.
6. Implement the savings-plan service with deterministic rules, plan/recommendation endpoints, plan UI, and tests for positive, zero-income, deficit, and target-shortfall cases.
7. Configure Django admin and build the staff React overview/user management screens, permission tests, audit logging, and account-deactivation safeguards.
8. Add accessibility checks, error states, API schema, seed/demo data command, integration tests, security headers, backups, monitoring, and production deployment pipeline.

## 11. Definition of done and initial tests

- A new user can register, log in/out, edit a profile, and cannot access another user’s financial records.
- A user can create, edit, filter, and delete categorised income/expense transactions.
- The dashboard matches independently calculated month totals, including zero income and a deficit.
- Generating the plan twice does not create duplicate plans or erase completed recommendations.
- Staff can access admin pages; normal users receive `403`; staff actions create audit events.
- Backend tests cover models, permissions, aggregates, plan rules, and auth; frontend tests cover protected routes, transaction form validation, loading/error/empty states, and dashboard rendering.
- Production configuration has `DEBUG=False`, strong secret keys, HTTPS-only cookies, allowed hosts, database backups, and no secrets committed.
