from django.contrib import admin

from .models import Service, ServiceCategory


@admin.register(ServiceCategory)
class ServiceCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "icon", "sort_order", "is_active")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "is_featured", "is_active", "updated_at")
    list_filter = ("category", "is_featured", "is_active")
    search_fields = ("title", "summary", "office_location")
    prepopulated_fields = {"slug": ("title",)}
