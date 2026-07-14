from django.urls import path
from .views import GeneratePlanView, RecommendationView, SavingsPlanView

urlpatterns = [
    path("savings-plans/", SavingsPlanView.as_view()),
    path("savings-plans/generate/", GeneratePlanView.as_view()),
    path("recommendations/<int:pk>/", RecommendationView.as_view()),
]
