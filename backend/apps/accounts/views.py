from django.db.models import Count, Q, Sum
from decimal import Decimal
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import User, AuditEvent
from .serializers import ChangePasswordSerializer, EmailTokenObtainPairSerializer, RegisterSerializer, UserSerializer, AdminUserListSerializer


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    def get_object(self): return self.request.user


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except Exception:
                pass
        return Response({"detail": "Logged out successfully."}, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Password changed successfully."}, status=status.HTTP_200_OK)


class AdminUserListView(generics.ListAPIView):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = AdminUserListSerializer
    
    def get_queryset(self):
        return User.objects.annotate(transaction_count=Count("transactions")).order_by("-date_joined")


class AdminUserFinancialSummaryView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request, pk):
        try:
            target = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=404)
        
        # Log this audit event
        AuditEvent.objects.create(
            actor=request.user,
            event_type="admin_view_user_financials",
            target_user=target,
            metadata={"requested_by": request.user.email}
        )
        
        from apps.finances.models import Transaction
        from apps.planning.models import SavingsPlan
        
        totals = Transaction.objects.filter(user=target).aggregate(
            income=Sum("amount", filter=Q(type="income")),
            expenses=Sum("amount", filter=Q(type="expense")),
        )
        income = totals["income"] or Decimal("0")
        expenses = totals["expenses"] or Decimal("0")
        
        # Current month summary
        from apps.reporting.services import monthly_summary
        from datetime import date
        curr_month = date.today().strftime("%Y-%m")
        curr_summary = monthly_summary(target, curr_month)
        
        # Recent plans
        plans = SavingsPlan.objects.filter(user=target).order_by("-month")[:5]
        plans_data = [{
            "id": p.id,
            "month": p.month.strftime("%Y-%m"),
            "available_savings": str(p.available_savings),
            "target_amount": str(p.target_amount),
            "recommended_amount": str(p.recommended_amount),
            "status": p.status
        } for p in plans]
        
        return Response({
            "user_id": target.id,
            "email": target.email,
            "first_name": target.first_name,
            "last_name": target.last_name,
            "total_income": str(income),
            "total_expenses": str(expenses),
            "current_month_summary": curr_summary,
            "recent_plans": plans_data
        })


class AdminUserStatusView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def patch(self, request, pk):
        try:
            target = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=404)
        
        is_active = request.data.get("is_active")
        if is_active is None:
            return Response({"detail": "'is_active' is required."}, status=400)
        
        old_status = target.is_active
        target.is_active = bool(is_active)
        target.save()
        
        AuditEvent.objects.create(
            actor=request.user,
            event_type="admin_toggle_user_status",
            target_user=target,
            metadata={"old_status": old_status, "new_status": target.is_active}
        )
        
        return Response({
            "id": target.id,
            "email": target.email,
            "is_active": target.is_active
        })

