from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, UserProfile, AuditEvent

@admin.register(User)
class ExpenseUserAdmin(UserAdmin):
    ordering = ("email",)
    list_display = ("email", "first_name", "last_name", "is_staff", "is_active")
    search_fields = ("email", "first_name", "last_name")
    fieldsets = ((None, {"fields": ("email", "password")}), ("Personal", {"fields": ("first_name", "last_name")}), ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}), ("Dates", {"fields": ("last_login", "date_joined")}))
    add_fieldsets = ((None, {"classes": ("wide",), "fields": ("email", "password1", "password2")} ),)

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "currency", "monthly_savings_target", "onboarding_complete")

@admin.register(AuditEvent)
class AuditEventAdmin(admin.ModelAdmin):
    list_display = ("event_type", "actor", "target_user", "created_at")
    list_filter = ("event_type", "created_at")
    search_fields = ("actor__email", "target_user__email", "event_type")
    readonly_fields = ("actor", "target_user", "event_type", "metadata", "created_at")

