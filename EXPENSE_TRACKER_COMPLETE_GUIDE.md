# Expense Tracker — Complete Implementation Guide

## 1. Project architecture

This project is a production-ready starter for an expense tracker built with:

- Backend: Django, Django REST Framework, JWT auth, SQLite for local development
- Frontend: React + TypeScript + Vite + React Router
- Data layer: custom user model, finance models, planning and reporting services
- Admin: Django admin with user and transaction management

### Request flow

1. React SPA authenticates through the Django REST API.
2. JWT access tokens are stored in local storage for the current session.
3. Financial data is served through dedicated finance, planning, and reporting endpoints.
4. Admin operations are gated with Django admin permissions.

## 2. Folder structure

```text
backend/
  apps/
    accounts/
    finances/
    planning/
    reporting/
  config/
frontend/
  src/
    api/
    components/
    pages/
```

## 3. Database models

- User: email-based authentication
- UserProfile: currency, timezone, persistence settings
- Category: income/expense taxonomy
- Transaction: financial records with type, amount, date, notes
- SavingsPlan: one plan per user/month
- PlanRecommendation: suggested actions for a plan
- AuditEvent: security and admin audit trail

## 4. ER diagram

```text
User 1---* Transaction
User 1---* Category
User 1---* SavingsPlan
SavingsPlan 1---* PlanRecommendation
User 1---* AuditEvent
Category 1---* Transaction
```

## 5. API endpoints

### Auth
- POST /api/v1/auth/register/
- POST /api/v1/auth/login/
- POST /api/v1/auth/refresh/
- POST /api/v1/auth/logout/
- POST /api/v1/auth/change-password/
- GET/PATCH /api/v1/auth/me/

### Finance
- GET/POST /api/v1/categories/
- PATCH/DELETE /api/v1/categories/<id>/
- GET/POST /api/v1/transactions/
- PATCH/DELETE /api/v1/transactions/<id>/

### Planning and reporting
- GET /api/v1/dashboard/
- GET /api/v1/reports/monthly/
- GET /api/v1/savings-plans/
- POST /api/v1/savings-plans/generate/
- PATCH /api/v1/recommendations/<id>/

### Admin
- GET /api/v1/admin/overview/
- GET /api/v1/auth/admin/users/
- GET /api/v1/auth/admin/users/<id>/financial-summary/
- PATCH /api/v1/auth/admin/users/<id>/status/

## 6. Authentication flow

1. Register a new account.
2. Login with email and password to receive JWT tokens.
3. Attach the access token to subsequent requests.
4. Refresh the token when it expires.
5. Logout to revoke and clear the token pair.

## 7. React component structure

- AppShell: shared navigation and auth shell
- DashboardPage: summary cards, charts, recent transactions
- TransactionsPage: CRUD + filtering + search
- SavingsPlanPage: plan review and recommendations
- ProfilePage: profile configuration + password change
- AdminDashboardPage: admin overview and user management

## 8. Backend implementation

The backend is organized into modular apps:

- accounts: user, profile, auth, admin operations
- finances: categories and transactions
- planning: savings plan generation and recommendations
- reporting: dashboard and reporting aggregations

## 9. Frontend implementation

The frontend uses:

- React Router for routing
- Axios for API calls
- Recharts for charts
- Local state with hooks in each page component

## 10. Admin panel customization

The Django admin has been customized to expose:

- users and profiles
- categories and transactions
- savings plans and recommendations
- audit events

## 11. Savings calculation logic

Savings are computed as:

- savings = income - expenses
- savings_rate = savings / income * 100

## 12. Monthly savings plan algorithm

The planning service creates a month-specific plan based on recent transaction totals and a configurable savings target. Recommendations are generated for positive, neutral, or negative balances.

## 13. Charts integration

The dashboard uses Recharts to render:

- expense allocation pie chart
- monthly trend bar chart

## 14. Validation

The API validates:

- required transaction fields
- category/type matching
- password strength
- authenticated ownership on financial records

## 15. Permissions

- Public: registration and login
- Authenticated: dashboard, transactions, planning, profile
- Staff/admin: admin dashboards and user administration

## 16. Error handling

The application returns structured errors for invalid credentials, invalid payloads, and unauthorized access. The frontend surfaces these messages directly to the user.

## 17. Deployment guide

### Backend

```powershell
cd backend
cp .env.example .env
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

### Frontend

```powershell
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

For production, replace SQLite with PostgreSQL and serve Django with a production WSGI server such as Gunicorn behind a reverse proxy.

## 18. Testing strategy

- Unit and API tests for auth behavior
- Manual smoke tests for register/login/dashboard/transactions/profile
- Build verification for the frontend and Django system checks for the backend
