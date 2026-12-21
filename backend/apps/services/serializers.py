from rest_framework import serializers

from .models import Service, ServiceCategory


class ServiceCategorySerializer(serializers.ModelSerializer):
    service_count = serializers.SerializerMethodField()

    class Meta:
        model = ServiceCategory
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "icon",
            "sort_order",
            "is_active",
            "service_count",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "service_count"]
        extra_kwargs = {"slug": {"required": False, "allow_blank": True}}

    def get_service_count(self, obj) -> int:
        if hasattr(obj, "active_service_count"):
            return obj.active_service_count
        return obj.services.filter(is_active=True).count()


class ServiceSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    category_icon = serializers.CharField(source="category.icon", read_only=True)

    class Meta:
        model = Service
        fields = [
            "id",
            "category",
            "category_name",
            "category_slug",
            "category_icon",
            "title",
            "slug",
            "summary",
            "description",
            "eligibility",
            "required_documents",
            "office_location",
            "contact_email",
            "contact_phone",
            "availability_hours",
            "processing_time",
            "external_url",
            "cover_image_url",
            "is_featured",
            "is_active",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]
        extra_kwargs = {"slug": {"required": False, "allow_blank": True}}
