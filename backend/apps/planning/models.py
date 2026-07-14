from django.conf import settings
from django.db import models


class SavingsPlan(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        ACHIEVED = "achieved", "Achieved"
        MISSED = "missed", "Missed"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="savings_plans")
    month = models.DateField()
    available_savings = models.DecimalField(max_digits=12, decimal_places=2)
    target_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    recommended_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=8, choices=Status.choices, default=Status.DRAFT)
    generated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "month"], name="one_plan_per_month")]


class PlanRecommendation(models.Model):
    plan = models.ForeignKey(SavingsPlan, on_delete=models.CASCADE, related_name="recommendations")
    title = models.CharField(max_length=140)
    description = models.TextField()
    action_type = models.CharField(max_length=32)
    suggested_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    priority = models.PositiveSmallIntegerField(default=1)
    is_completed = models.BooleanField(default=False)
