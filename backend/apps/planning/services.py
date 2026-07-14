from decimal import Decimal
from django.db import transaction
from apps.reporting.services import monthly_summary, month_bounds
from .models import PlanRecommendation, SavingsPlan


@transaction.atomic
def generate_plan(user, month):
    summary = monthly_summary(user, month)
    target = user.profile.monthly_savings_target
    savings = summary["savings"]
    recommended = min(max(savings, Decimal("0")), target) if target else max(savings, Decimal("0")) * Decimal("0.20")
    start, _ = month_bounds(month)
    plan, _ = SavingsPlan.objects.update_or_create(
        user=user, month=start,
        defaults={"available_savings": savings, "target_amount": target, "recommended_amount": recommended, "status": "active"},
    )
    plan.recommendations.filter(is_completed=False).delete()
    recommendations = []
    if savings > 0:
        recommendations.append(PlanRecommendation(plan=plan, title="Make your savings transfer", action_type="transfer", suggested_amount=recommended, priority=1,
            description=f"Set aside {recommended:.2f} from this month's positive balance."))
        if target and savings < target:
            recommendations.append(PlanRecommendation(plan=plan, title="Close your target gap", action_type="goal", suggested_amount=target-savings, priority=2,
                description=f"You are {target-savings:.2f} below your monthly target. Review discretionary spending for room to close the gap."))
    else:
        highest = summary["categories"][0] if summary["categories"] else None
        description = "Your expenses equal or exceed income. Focus on reducing spending before setting a savings transfer."
        amount = Decimal("0")
        if highest:
            amount = highest["amount"] * Decimal("0.10")
            description = f"Reduce {highest['category__name']} by 10% (about {amount:.2f}) to begin rebuilding a surplus."
        recommendations.append(PlanRecommendation(plan=plan, title="Create breathing room", action_type="reduce_spending", suggested_amount=amount, priority=1, description=description))
    PlanRecommendation.objects.bulk_create(recommendations)
    return plan
