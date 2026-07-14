from rest_framework import serializers
from .models import PlanRecommendation, SavingsPlan


class RecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlanRecommendation
        fields = ("id", "title", "description", "action_type", "suggested_amount", "priority", "is_completed")


class SavingsPlanSerializer(serializers.ModelSerializer):
    recommendations = RecommendationSerializer(many=True, read_only=True)
    class Meta:
        model = SavingsPlan
        fields = ("id", "month", "available_savings", "target_amount", "recommended_amount", "status", "generated_at", "recommendations")
