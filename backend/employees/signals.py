from django.db.models.signals import post_save
from django.dispatch import receiver
from system.models import Employee
from .tasks import process_employee_signal

@receiver(post_save, sender=Employee)
def employee_signal_handler(sender, instance, created, **kwargs):
    update_fields = kwargs.get('update_fields')
    if update_fields:
        update_fields = update_fields if isinstance(update_fields, list) else list(update_fields)
    else:
        update_fields = []

    process_employee_signal.delay(
        employee_id=instance.id,
        created=created,
        update_fields=update_fields
    )
