from datetime import date, timedelta
from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.models import User, AuditEvent
from apps.finances.models import Transaction
from apps.planning.models import SavingsPlan
from .services import monthly_summary


def get_months_in_range(start_str, end_str):
    try:
        start_yr, start_mo = map(int, start_str.split("-"))
        end_yr, end_mo = map(int, end_str.split("-"))
    except ValueError:
        return []
    
    months = []
    curr_yr, curr_mo = start_yr, start_mo
    while (curr_yr < end_yr) or (curr_yr == end_yr and curr_mo <= end_mo):
        months.append(f"{curr_yr:04d}-{curr_mo:02d}")
        curr_mo += 1
        if curr_mo > 12:
            curr_mo = 1
            curr_yr += 1
    return months


class DashboardView(APIView):
    def get(self, request):
        month = request.query_params.get("month", date.today().strftime("%Y-%m"))
        return Response(monthly_summary(request.user, month))


class MonthlyReportView(APIView):
    def get(self, request):
        from_month = request.query_params.get("from")
        to_month = request.query_params.get("to")
        if not from_month or not to_month:
            return Response({"detail": "Please provide 'from' and 'to' query parameters in YYYY-MM format."}, status=400)
        
        months = get_months_in_range(from_month, to_month)
        results = []
        for m in months:
            results.append(monthly_summary(request.user, m))
        return Response(results)


class AdminOverviewView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        now = timezone.now()
        total_users = User.objects.count()
        active_7d = User.objects.filter(Q(last_login__gte=now - timedelta(days=7)) | Q(date_joined__gte=now - timedelta(days=7))).count()
        active_30d = User.objects.filter(Q(last_login__gte=now - timedelta(days=30)) | Q(date_joined__gte=now - timedelta(days=30))).count()

        totals = Transaction.objects.aggregate(
            total_income=Sum("amount", filter=Q(type="income")),
            total_expenses=Sum("amount", filter=Q(type="expense")),
        )
        total_income = totals["total_income"] or 0
        total_expenses = totals["total_expenses"] or 0
        total_transactions = Transaction.objects.count()
        total_plans = SavingsPlan.objects.count()

        recent_audits = AuditEvent.objects.select_related("actor", "target_user").all()[:15]
        audits_data = []
        for audit in recent_audits:
            audits_data.append({
                "id": audit.id,
                "actor_email": audit.actor.email if audit.actor else "System",
                "event_type": audit.event_type,
                "target_email": audit.target_user.email if audit.target_user else None,
                "metadata": audit.metadata,
                "created_at": audit.created_at.isoformat()
            })

        return Response({
            "total_users": total_users,
            "active_users_7d": active_7d,
            "active_users_30d": active_30d,
            "total_income": str(total_income),
            "total_expenses": str(total_expenses),
            "total_transactions": total_transactions,
            "total_plans": total_plans,
            "recent_audit_events": audits_data
        })

