import os

from django.core.management.base import BaseCommand

from apps.accounts.models import User


class Command(BaseCommand):
    help = "Idempotently create or verify the initial platform administrator account."

    def handle(self, *args, **options):
        username = os.getenv("INIT_ADMIN_USERNAME", "admin").strip()
        email = os.getenv("INIT_ADMIN_EMAIL", "admin@campus-issp.edu.cn").strip()
        password = os.getenv("INIT_ADMIN_PASSWORD", "AdminPass2026!").strip()
        full_name = os.getenv("INIT_ADMIN_FULL_NAME", "Platform Administrator").strip()

        existing = User.objects.filter(username=username).first()
        if existing:
            self.stdout.write(
                self.style.WARNING(f"Admin user '{username}' already exists; skipping creation.")
            )
            return

        User.objects.create_superuser(
            username=username,
            email=email,
            password=password,
            full_name=full_name,
            university="International Students Office",
        )
        self.stdout.write(
            self.style.SUCCESS(f"Created initial administrator account: {username} ({email})")
        )
