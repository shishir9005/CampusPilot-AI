from django.urls import path

from .views import (
    AdminSupportThreadDetailView,
    AdminSupportThreadsView,
    NotificationListView,
    NotificationMarkAllReadView,
    NotificationMarkReadView,
    NotificationUnreadCountView,
    SupportChatStudentView,
    SupportChatUnreadCountView,
)

urlpatterns = [
    path("notifications/", NotificationListView.as_view(), name="notification-list"),
    path("notifications/unread-count/", NotificationUnreadCountView.as_view(), name="notification-unread-count"),
    path("notifications/<int:pk>/read/", NotificationMarkReadView.as_view(), name="notification-mark-read"),
    path("notifications/mark-all-read/", NotificationMarkAllReadView.as_view(), name="notification-mark-all-read"),
    # 7-day Instant Support Helpline
    path("support-chat/messages/", SupportChatStudentView.as_view(), name="support-chat-messages"),
    path("support-chat/unread-count/", SupportChatUnreadCountView.as_view(), name="support-chat-unread"),
    path("admin/support-chat/threads/", AdminSupportThreadsView.as_view(), name="admin-support-threads"),
    path("admin/support-chat/threads/<int:student_id>/", AdminSupportThreadDetailView.as_view(), name="admin-support-thread-detail"),
]
