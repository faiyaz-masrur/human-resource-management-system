from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings


@shared_task
def send_employee_credentials_email(email, employee_name, status, raw_password=None):
    subject = "Welcome to Sonali Intellect Limited! Your Account Credentials"

    message = (
        f"Hello {employee_name},\n\n"
        f"Welcome to Sonali Intellect Limited!\n\n"
        f"As part of Sonali Intellect Limited’s initiative to automate employee profiles, your employee account has been {status}.\n\n"
        f"Your login details:\n\n"
        f"• Email: {email}\n"
        f"• Password: {raw_password or "Your saved one or the given one"}\n\n"
        f"Please log in at {settings.LOGIN_URL} and update your password immediately.\n\n"
        f"This is an automated message. For any assistance, please contact your HR representative.\n\n"
        f"Thank you,\n"
        f"Sonali Intellect Limited,\n"
        f"HR Team"
    )

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=True,
    )
