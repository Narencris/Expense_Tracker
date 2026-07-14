from django.contrib import admin
from .models import PlanRecommendation, SavingsPlan

class PlanRecommendationInline(admin.TabularInline):
    model = PlanRecommendation
    extra = 0

@admin.register(SavingsPlan)
class SavingsPlanAdmin(admin.ModelAdmin):
    list_display = ("user", "month", "available_savings", "target_amount", "status", "generated_at")
    list_filter = ("status",)
    inlines = [PlanRecommendationInline]
