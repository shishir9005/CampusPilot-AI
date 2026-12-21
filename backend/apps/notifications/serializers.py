from rest_framework import serializers

from .models import Notification, SupportMessage


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "title",
            "message",
            "notification_type",
            "link_url",
            "is_read",
            "read_at",
            "created_at",
        ]
        read_only_fields = fields


class SupportMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()

    class Meta:
        model = SupportMessage
        fields = [
            "id",
            "student",
            "sender",
            "sender_name",
            "is_from_staff",
            "body",
            "is_read",
            "created_at",
            "expires_at",
        ]
        read_only_fields = [
            "id",
            "student",
            "sender",
            "sender_name",
            "is_from_staff",
            "is_read",
            "created_at",
            "expires_at",
        ]

    def get_sender_name(self, obj) -> str:
        if obj.is_from_staff:
            return (obj.sender.full_name or "Instant Support") if obj.sender else "Instant Support"
        if not obj.sender:
            return "Student"
        return obj.sender.full_name or obj.sender.username
