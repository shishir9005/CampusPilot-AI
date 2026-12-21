from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import AdminAuditLog, User


class UserPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "student_id",
            "nationality",
            "university",
            "phone",
            "role",
            "avatar_url",
            "bio",
            "can_access_sensitive_docs",
            "is_active",
            "is_staff",
            "date_joined",
            "last_login",
        ]
        read_only_fields = [
            "id",
            "username",
            "role",
            "can_access_sensitive_docs",
            "is_active",
            "is_staff",
            "date_joined",
            "last_login",
        ]


class StudentRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True, min_length=8, required=False)

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "password",
            "password_confirm",
            "full_name",
            "student_id",
            "nationality",
            "university",
            "phone",
        ]

    def validate(self, attrs):
        initial = self.initial_data
        # Security: explicitly reject client-supplied privileged roles
        for forbidden in ("role", "is_staff", "is_superuser", "can_access_sensitive_docs"):
            if forbidden in initial:
                raise serializers.ValidationError(
                    {forbidden: "Privileged role fields cannot be set during self-registration."}
                )

        pw = attrs.get("password")
        pw_confirm = attrs.pop("password_confirm", None)
        if pw_confirm is not None and pw != pw_confirm:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        validate_password(pw)
        return attrs

    def validate_student_id(self, value):
        if value == "":
            return None
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User.objects.create_user(
            password=password,
            role=User.Role.STUDENT,
            is_staff=False,
            is_superuser=False,
            **validated_data,
        )
        return user


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "full_name",
            "email",
            "nationality",
            "university",
            "phone",
            "avatar_url",
            "bio",
        ]


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    new_password_confirm = serializers.CharField(write_only=True, min_length=8, required=False)

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.check_password(attrs["current_password"]):
            raise serializers.ValidationError({"current_password": "Current password is incorrect."})
        if attrs.get("new_password_confirm") and attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError({"new_password_confirm": "New passwords do not match."})
        validate_password(attrs["new_password"], user=user)
        return attrs


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserPublicSerializer(self.user).data
        return data


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["is_active", "full_name", "nationality", "university", "phone"]


class AdminAuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source="actor.username", read_only=True, default="system")

    class Meta:
        model = AdminAuditLog
        fields = [
            "id",
            "actor",
            "actor_username",
            "action",
            "entity_type",
            "entity_id",
            "description",
            "ip_address",
            "metadata",
            "created_at",
        ]
