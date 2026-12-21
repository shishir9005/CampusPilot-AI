from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminStatisticsView,
    FAQViewSet,
    KnowledgeArticleViewSet,
    PlatformSettingViewSet,
)

router = DefaultRouter()
router.register("faqs", FAQViewSet, basename="faq")
router.register("articles", KnowledgeArticleViewSet, basename="knowledge-article")
router.register("settings", PlatformSettingViewSet, basename="platform-setting")

urlpatterns = [
    path("admin/statistics/", AdminStatisticsView.as_view(), name="admin-statistics"),
] + router.urls
