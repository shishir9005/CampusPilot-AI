from rest_framework import serializers

from .models import FAQ, KnowledgeArticle, PlatformSetting


class FAQSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = FAQ
        fields = [
            "id",
            "category",
            "category_name",
            "question",
            "answer",
            "sort_order",
            "is_published",
            "view_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "view_count", "created_at", "updated_at"]


class KnowledgeArticleSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = KnowledgeArticle
        fields = [
            "id",
            "category",
            "category_name",
            "title",
            "slug",
            "summary",
            "body",
            "tags",
            "status",
            "view_count",
            "author",
            "author_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "view_count", "author", "author_name", "created_at", "updated_at"]
        extra_kwargs = {"slug": {"required": False, "allow_blank": True}}

    def get_author_name(self, obj) -> str:
        if not obj.author:
            return "International Office"
        return obj.author.full_name or obj.author.username


class PlatformSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSetting
        fields = ["id", "key", "value", "description", "is_public", "updated_at"]
        read_only_fields = ["id", "updated_at"]
