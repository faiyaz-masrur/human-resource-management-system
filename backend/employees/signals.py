from django.db.models.signals import post_save
from django.dispatch import receiver
from system.models import Employee
from notifications.tasks import send_employee_credentials_email
from .tasks import process_employee_signal

@receiver(post_save, sender=Employee)
def employee_signal_handler(sender, instance, created, **kwargs):
    update_fields = kwargs.get('update_fields')
    if update_fields:
        update_fields = update_fields if isinstance(update_fields, list) else list(update_fields)
    else:
        update_fields = []


    if created:
        send_employee_credentials_email.delay(
            email=instance.email,
            employee_name=instance.name,
            status="created",
            raw_password=instance.raw_password_value 
        )
    else:
        if 'email' in update_fields:
            send_employee_credentials_email.delay(
                email=instance.email,
                employee_name=instance.name,
                status="updated",
                raw_password=None
            )

    process_employee_signal.delay(
        employee_id=instance.id,
        created=created,
        update_fields=update_fields
    )
