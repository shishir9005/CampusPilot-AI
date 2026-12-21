from django.db.models import Q

from apps.accounts.models import User

from .models import Notification


def notify_user(recipient, title, message, notification_type="SYSTEM", link_url=""):
    return Notification.objects.create(
        recipient=recipient,
        title=title[:200],
        message=message,
        notification_type=notification_type,
        link_url=link_url[:300],
    )


def notify_admins(title, message, notification_type="REQUEST_SUBMITTED", link_url=""):
    admins = User.objects.filter(is_active=True).filter(
        Q(role=User.Role.ADMIN) | Q(is_staff=True)
    )
    objs = [
        Notification(
            recipient=admin,
            title=title[:200],
            message=message,
            notification_type=notification_type,
            link_url=link_url[:300],
        )
        for admin in admins
    ]
    if objs:
        Notification.objects.bulk_create(objs)
    return len(objs)


def notify_all_students(title, message, notification_type="ANNOUNCEMENT", link_url=""):
    students = User.objects.filter(is_active=True, role=User.Role.STUDENT)
    objs = [
        Notification(
            recipient=student,
            title=title[:200],
            message=message,
            notification_type=notification_type,
            link_url=link_url[:300],
        )
        for student in students
    ]
    if objs:
        Notification.objects.bulk_create(objs)
    return len(objs)
