"""Role-based DRF permission classes."""
from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Allows access only to authenticated users with ADMIN role or is_staff."""

    message = "Administrator privileges are required for this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (getattr(user, "role", None) == "ADMIN" or user.is_staff)
        )


class IsStudentRole(BasePermission):
    """Allows access only to authenticated STUDENT accounts."""

    message = "Student account privileges are required for this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, "role", None) == "STUDENT"
            and not user.is_staff
        )


class IsOwnerOrAdmin(BasePermission):
    """Object-level check ensuring students only access their own records."""

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        if getattr(user, "role", None) == "ADMIN" or user.is_staff:
            return True
        owner = getattr(obj, "student", None) or getattr(obj, "owner", None) or getattr(obj, "recipient", None)
        return owner == user
