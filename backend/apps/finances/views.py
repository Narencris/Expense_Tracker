from django.db.models import Q
from rest_framework import viewsets
from .models import Category, Transaction
from .serializers import CategorySerializer, TransactionSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(Q(owner=self.request.user) | Q(owner__isnull=True), is_archived=False)

    def perform_create(self, serializer): serializer.save(owner=self.request.user)


class TransactionViewSet(viewsets.ModelViewSet):
    serializer_class = TransactionSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Transaction.objects.filter(user=self.request.user).select_related("category")
        if month := self.request.query_params.get("month"):
            year, month_num = map(int, month.split("-"))
            qs = qs.filter(transaction_date__year=year, transaction_date__month=month_num)
        if kind := self.request.query_params.get("type"):
            qs = qs.filter(type=kind)
        if category := self.request.query_params.get("category"):
            qs = qs.filter(category_id=category)
        if search := self.request.query_params.get("search"):
            qs = qs.filter(Q(description__icontains=search) | Q(notes__icontains=search))
        return qs

    def perform_create(self, serializer): serializer.save(user=self.request.user)
