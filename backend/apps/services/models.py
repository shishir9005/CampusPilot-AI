from django.conf import settings
from django.db import models
from django.utils.text import slugify


class ServiceCategory(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    description = models.TextField(blank=True, default="")
    icon = models.CharField(max_length=64, default="compass")
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "services_category"
        ordering = ["sort_order", "name"]
        verbose_name_plural = "Service Categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:140]
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Service(models.Model):
    category = models.ForeignKey(
        ServiceCategory,
        on_delete=models.RESTRICT,
        related_name="services",
    )
    title = models.CharField(max_length=180)
    slug = models.SlugField(max_length=200, unique=True)
    summary = models.CharField(max_length=320, blank=True, default="")
    description = models.TextField()
    eligibility = models.TextField(blank=True, default="")
    required_documents = models.TextField(blank=True, default="")
    office_location = models.CharField(max_length=200, blank=True, default="")
    contact_email = models.EmailField(max_length=254, blank=True, default="")
    contact_phone = models.CharField(max_length=60, blank=True, default="")
    availability_hours = models.CharField(max_length=180, blank=True, default="")
    processing_time = models.CharField(max_length=120, blank=True, default="")
    external_url = models.URLField(max_length=500, blank=True, default="")
    cover_image_url = models.URLField(max_length=500, blank=True, default="")
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="created_services",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "services_service"
        ordering = ["-is_featured", "title"]
        indexes = [
            models.Index(fields=["category", "is_active"], name="idx_services_category_active"),
            models.Index(fields=["is_featured", "is_active"], name="idx_services_featured"),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title)[:180] or "service"
            slug = base
            counter = 1
            while Service.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title
