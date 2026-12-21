from django.urls import path

from .call_views import (
    CallActivePollView,
    CallAnswerView,
    CallDetailView,
    CallEndView,
    CallIceCandidateView,
    CallStartView,
)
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
    # WebRTC Audio Call Signaling
    path("calls/start/", CallStartView.as_view(), name="call-start"),
    path("calls/active/", CallActivePollView.as_view(), name="call-active"),
    path("calls/<int:pk>/", CallDetailView.as_view(), name="call-detail"),
    path("calls/<int:pk>/answer/", CallAnswerView.as_view(), name="call-answer"),
    path("calls/<int:pk>/ice/", CallIceCandidateView.as_view(), name="call-ice"),
    path("calls/<int:pk>/end/", CallEndView.as_view(), name="call-end"),
]
