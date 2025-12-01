from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    # Accept both /ws/notifications and /ws/notifications/
    re_path(r'ws/notifications/?$', consumers.NotificationConsumer.as_asgi()),
]