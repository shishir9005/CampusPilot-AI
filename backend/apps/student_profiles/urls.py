from django.urls import path

from .views import (
    AdminDocumentVerifyView,
    AdminRunExpirationRemindersView,
    AdminStudentProfileDetailView,
    AdminStudentProfileListView,
    EmergencyContactDetailView,
    EmergencyContactListCreateView,
    ProfilePhotoServeView,
    ProfilePhotoUploadView,
    StudentDashboardView,
    StudentDocumentDeleteView,
    StudentDocumentDownloadView,
    StudentDocumentListUploadView,
    StudentGlobalSearchView,
    StudentProfileMeView,
    StudentProfileSectionUpdateView,
)

urlpatterns = [
    # Student dashboard & global search
    path("student-profile/dashboard/", StudentDashboardView.as_view(), name="sp-dashboard"),
    path("student-profile/search/", StudentGlobalSearchView.as_view(), name="sp-search"),
    # Student self-service endpoints
    path("student-profile/me/", StudentProfileMeView.as_view(), name="sp-me"),
    path("student-profile/me/photo/", ProfilePhotoUploadView.as_view(), name="sp-photo-upload"),
    path("student-profile/photo/<int:user_id>/", ProfilePhotoServeView.as_view(), name="sp-photo-serve"),
    path("student-profile/me/emergency-contacts/", EmergencyContactListCreateView.as_view(), name="sp-ec-list"),
    path("student-profile/me/emergency-contacts/<int:pk>/", EmergencyContactDetailView.as_view(), name="sp-ec-detail"),
    path("student-profile/me/documents/", StudentDocumentListUploadView.as_view(), name="sp-doc-list"),
    path("student-profile/me/documents/<int:pk>/", StudentDocumentDeleteView.as_view(), name="sp-doc-delete"),
    path("student-profile/documents/<int:pk>/download/", StudentDocumentDownloadView.as_view(), name="sp-doc-download"),
    path("student-profile/me/<str:section>/", StudentProfileSectionUpdateView.as_view(), name="sp-section-update"),
    # Admin student information management endpoints
    path("admin/student-profiles/", AdminStudentProfileListView.as_view(), name="admin-sp-list"),
    path("admin/student-profiles/<int:user_id>/", AdminStudentProfileDetailView.as_view(), name="admin-sp-detail"),
    path("admin/student-documents/<int:pk>/verify/", AdminDocumentVerifyView.as_view(), name="admin-sp-doc-verify"),
    path("admin/student-profiles/run-reminders/", AdminRunExpirationRemindersView.as_view(), name="admin-sp-reminders"),
]
