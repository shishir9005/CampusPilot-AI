from django.urls import path

from .views import AdminAuditLogListView, AdminUserDetailView, AdminUserListView

urlpatterns = [
    path("users/", AdminUserListView.as_view(), name="admin-users-list"),
    path("users/<int:pk>/", AdminUserDetailView.as_view(), name="admin-users-detail"),
    path("audit-logs/", AdminAuditLogListView.as_view(), name="admin-audit-logs"),
]
