# Expense Tracker

A complete full-stack expense tracker built with Django REST Framework and React. The app includes JWT authentication, transaction management, savings planning, reporting, and an admin dashboard.

## What is included

- User registration and login
- JWT authentication with refresh support
- Profile management and password change
- Income and expense CRUD with filters/search
- Dashboard summaries and charts
- Monthly savings plan recommendations
- Staff/admin dashboard for user and platform oversight

## Run locally

1. Create and activate a Python virtual environment.
2. Install backend dependencies:
   - `pip install -r backend/requirements.txt`
3. Copy backend/.env.example to backend/.env and update the values.
4. Run backend migrations:
   - `cd backend`
   - `python manage.py migrate`
   - `python manage.py runserver`
5. Install frontend dependencies:
   - `cd frontend`
   - `npm install`
   - `npm run dev -- --host 0.0.0.0`

## Useful commands

- Backend tests: `cd backend && python manage.py test`
- Frontend build: `cd frontend && npm run build`

## Documentation

- [Implementation plan](EXPENSE_TRACKER_IMPLEMENTATION_PLAN.md)
- [Complete implementation guide](EXPENSE_TRACKER_COMPLETE_GUIDE.md)
