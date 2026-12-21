from django.db.models import Q
from rest_framework import generics, status, views
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from config.permissions import IsAdminRole

from .models import AdminAuditLog, User, log_admin_action
from .serializers import (
    AdminAuditLogSerializer,
    AdminUserUpdateSerializer,
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    ProfileUpdateSerializer,
    StudentRegisterSerializer,
    UserPublicSerializer,
)


class RegisterView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = StudentRegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserPublicSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


class RefreshTokenView(TokenRefreshView):
    permission_classes = [AllowAny]


class LogoutView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response(
                {"error": {"refresh": ["Refresh token is required."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response(
                {"error": {"detail": "Invalid or already revoked refresh token."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserPublicSerializer(request.user).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserPublicSerializer(request.user).data)


class ChangePasswordView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password", "updated_at"])
        return Response({"detail": "Password updated successfully."})


class AdminUserListView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = UserPublicSerializer

    def get_queryset(self):
        qs = User.objects.all().order_by("-date_joined")
        role = self.request.query_params.get("role")
        is_active = self.request.query_params.get("is_active")
        search = self.request.query_params.get("search")
        if role in (User.Role.STUDENT, User.Role.ADMIN):
            qs = qs.filter(role=role)
        if is_active in ("true", "false"):
            qs = qs.filter(is_active=(is_active == "true"))
        if search:
            qs = qs.filter(
                Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(full_name__icontains=search)
                | Q(student_id__icontains=search)
                | Q(nationality__icontains=search)
                | Q(university__icontains=search)
            )
        return qs


class AdminUserDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdminRole]
    queryset = User.objects.all()

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return AdminUserUpdateSerializer
        return UserPublicSerializer

    def perform_update(self, serializer):
        target = self.get_object()
        if (
            target.pk == self.request.user.pk
            and serializer.validated_data.get("is_active") is False
        ):
            raise ValidationError({"is_active": "You cannot deactivate your own administrator account."})
        old_active = target.is_active
        updated = serializer.save()
        action = "USER_UPDATED"
        if old_active != updated.is_active:
            action = "USER_ACTIVATED" if updated.is_active else "USER_DEACTIVATED"
        log_admin_action(
            self.request,
            action=action,
            entity_type="User",
            entity_id=updated.id,
            description=f"Updated user {updated.username} (active={updated.is_active}).",
            metadata={"old_active": old_active, "new_active": updated.is_active},
        )

    def update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        response = super().update(request, *args, **kwargs)
        response.data = UserPublicSerializer(self.get_object()).data
        return response


class AdminAuditLogListView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = AdminAuditLogSerializer

    def get_queryset(self):
        qs = AdminAuditLog.objects.select_related("actor").all().order_by("-created_at")
        action = self.request.query_params.get("action")
        entity_type = self.request.query_params.get("entity_type")
        search = self.request.query_params.get("search")
        if action:
            qs = qs.filter(action=action)
        if entity_type:
            qs = qs.filter(entity_type=entity_type)
        if search:
            qs = qs.filter(
                Q(action__icontains=search)
                | Q(description__icontains=search)
                | Q(actor__username__icontains=search)
            )
        return qs
