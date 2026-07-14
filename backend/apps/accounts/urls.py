from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import ChangePasswordView, LogoutView, MeView, RegisterView, AdminUserListView, AdminUserFinancialSummaryView, AdminUserStatusView, EmailTokenObtainPairView

urlpatterns = [
    path("register/", RegisterView.as_view()),
    path("login/", EmailTokenObtainPairView.as_view()),
    path("refresh/", TokenRefreshView.as_view()),
    path("logout/", LogoutView.as_view()),
    path("change-password/", ChangePasswordView.as_view()),
    path("me/", MeView.as_view()),
    path("admin/users/", AdminUserListView.as_view()),
    path("admin/users/<int:pk>/financial-summary/", AdminUserFinancialSummaryView.as_view()),
    path("admin/users/<int:pk>/status/", AdminUserStatusView.as_view()),
]

