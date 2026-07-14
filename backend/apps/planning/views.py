from datetime import date
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import PlanRecommendation, SavingsPlan
from .serializers import RecommendationSerializer, SavingsPlanSerializer
from .services import generate_plan


class GeneratePlanView(APIView):
    def post(self, request):
        month = request.data.get("month", date.today().strftime("%Y-%m"))
        return Response(SavingsPlanSerializer(generate_plan(request.user, month)).data)


class SavingsPlanView(generics.ListAPIView):
    serializer_class = SavingsPlanSerializer
    pagination_class = None

    def get_queryset(self): return SavingsPlan.objects.filter(user=self.request.user).prefetch_related("recommendations")


class RecommendationView(generics.UpdateAPIView):
    serializer_class = RecommendationSerializer
    def get_queryset(self): return PlanRecommendation.objects.filter(plan__user=self.request.user)
