from django.urls import path
from .views import (
    NotificationListView, 
    NotificationMarkReadView
)

urlpatterns = [
    # GET: List all notifications for the employee
    path('', NotificationListView.as_view(), name='notification-list'),

    # POST: Mark ALL unread notifications as read (no PK needed)
    path('mark-all-read/', NotificationMarkReadView.as_view(), name='notification-mark-all-read'),
]
