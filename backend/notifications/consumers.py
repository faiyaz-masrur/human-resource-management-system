import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from .models import Notification

class NotificationConsumer(AsyncJsonWebsocketConsumer):  # <-- change here
    group_name = None

    async def connect(self):
        user = self.scope['user']

        if not user or not user.is_authenticated:
            await self.close()
            return

        self.user = user
        self.group_name = f"user_{user.id}"

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        unread_count = await self.get_unread_count(user)
        await self.send_json({
            "type": "unread_count",
            "count": unread_count
        })

    async def disconnect(self, close_code):
        try:
            if self.group_name:
                await self.channel_layer.group_discard(self.group_name, self.channel_name)
        except AttributeError:
            pass
        
    async def receive(self, text_data):
        pass

    async def send_notification(self, event):
        """
        This method is called whenever group_send() triggers a notification.
        We do NOT send the notification, we only send the count.
        """
        user = self.user

        unread_count = await self.get_unread_count(user)

        await self.send_json({
            "type": "unread_count",
            "count": unread_count
        })

    @database_sync_to_async
    def get_unread_count(self, user):
        return Notification.objects.filter(employee=user, is_read=False).count()
