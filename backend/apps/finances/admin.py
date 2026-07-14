from django.contrib import admin
from .models import Category, Transaction

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "owner", "is_default", "is_archived")
    list_filter = ("kind", "is_default", "is_archived")
    search_fields = ("name", "owner__email")

@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ("description", "user", "type", "amount", "category", "transaction_date")
    list_filter = ("type", "category")
    search_fields = ("description", "user__email")
    date_hierarchy = "transaction_date"
