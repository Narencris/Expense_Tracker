from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User, UserProfile


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ("currency", "timezone", "monthly_savings_target", "onboarding_complete")


class UserSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer()
    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "is_staff", "is_superuser", "profile")


    def update(self, instance, validated_data):
        profile_data = validated_data.pop("profile", {})
        for field, value in validated_data.items(): setattr(instance, field, value)
        instance.save()
        for field, value in profile_data.items(): setattr(instance.profile, field, value)
        instance.profile.save()
        return instance


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = "email"

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")
        user = authenticate(request=self.context.get("request"), email=email, password=password)
        if user is None or not user.is_active:
            raise serializers.ValidationError({"detail": "No active account found with the given credentials."})
        refresh = self.get_token(user)
        return {"refresh": str(refresh), "access": str(refresh.access_token)}


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    class Meta:
        model = User
        fields = ("email", "password", "first_name", "last_name")

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User.objects.create_user(**validated_data, password=password)
        UserProfile.objects.create(user=user)
        # Seed a useful, editable starting taxonomy for a new account.
        from apps.finances.models import Category
        Category.objects.bulk_create([
            Category(owner=user, name="Salary", kind="income", color="#16a34a"),
            Category(owner=user, name="Freelance", kind="income", color="#22c55e"),
            Category(owner=user, name="Housing", kind="expense", color="#ef4444"),
            Category(owner=user, name="Food", kind="expense", color="#f97316"),
            Category(owner=user, name="Transport", kind="expense", color="#eab308"),
            Category(owner=user, name="Shopping", kind="expense", color="#8b5cf6"),
            Category(owner=user, name="Bills", kind="expense", color="#3b82f6"),
        ])
        return user



class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(write_only=True, required=True, validators=[validate_password])

    def validate_current_password(self, value):
        request = self.context["request"]
        if not request.user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def save(self, **kwargs):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save()
        return user


class AdminUserListSerializer(serializers.ModelSerializer):
    transaction_count = serializers.IntegerField(read_only=True)
    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "is_active", "is_staff", "date_joined", "transaction_count")

