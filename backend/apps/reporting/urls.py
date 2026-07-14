from django.urls import path
from .views import DashboardView, MonthlyReportView, AdminOverviewView

urlpatterns = [
    path("dashboard/", DashboardView.as_view()),
    path("reports/monthly/", MonthlyReportView.as_view()),
    path("admin/overview/", AdminOverviewView.as_view()),
]

