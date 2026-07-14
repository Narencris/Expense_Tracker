from datetime import date
from decimal import Decimal
from django.db.models import Q, Sum
from apps.finances.models import Transaction


def month_bounds(month: str):
    start = date.fromisoformat(f"{month}-01")
    end = date(start.year + (start.month == 12), (start.month % 12) + 1, 1)
    return start, end


def monthly_summary(user, month: str):
    start, end = month_bounds(month)
    qs = Transaction.objects.filter(user=user, transaction_date__gte=start, transaction_date__lt=end)
    totals = qs.aggregate(
        income=Sum("amount", filter=Q(type="income")),
        expenses=Sum("amount", filter=Q(type="expense")),
    )
    income = totals["income"] or Decimal("0")
    expenses = totals["expenses"] or Decimal("0")
    categories = list(qs.filter(type="expense").values("category__name", "category__color").annotate(amount=Sum("amount")).order_by("-amount"))
    return {"month": month, "income": income, "expenses": expenses, "savings": income - expenses,
            "savings_rate": (income and ((income - expenses) / income * 100)) or Decimal("0"), "categories": categories}
