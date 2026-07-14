from rest_framework import serializers
from .models import Category, Transaction


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "kind", "color", "is_default", "is_archived")
        read_only_fields = ("is_default",)


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    class Meta:
        model = Transaction
        fields = ("id", "category", "category_name", "type", "amount", "transaction_date", "description", "notes", "is_recurring", "created_at", "updated_at")
        read_only_fields = ("created_at", "updated_at")

    def validate_category(self, category):
        user = self.context["request"].user
        if category.owner_id not in (None, user.id) or category.is_archived:
            raise serializers.ValidationError("Choose an active category available to you.")
        return category

    def validate(self, attrs):
        category = attrs.get("category", getattr(self.instance, "category", None))
        kind = attrs.get("type", getattr(self.instance, "type", None))
        if category and kind and category.kind != kind:
            raise serializers.ValidationError({"category": "Category kind must match transaction type."})
        return attrs
