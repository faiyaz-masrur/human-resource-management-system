from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Notification
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

@receiver(post_save, sender=Notification)
def notify_user(sender, instance, created, **kwargs):
    channel_layer = get_channel_layer()
    print("updated notification signal triggered")
    group_name = f"user_{instance.employee.id}"
    async_to_sync(channel_layer.group_send)(
        group_name,
        {
            "type": "send_notification"
        }
    )