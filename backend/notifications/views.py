from rest_framework.generics import ListAPIView
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction, DatabaseError
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from .models import Notification
from .serializers import NotificationSerializer

class NotificationListView(ListAPIView):
    """
    Retrieves all notifications for the authenticated employee.
    Requires the user to be authenticated and linked to an EmployeeProfile.
    """
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(
            employee=self.request.user,
            is_read=False
        ).order_by('-created_at')




class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            unread_notifications = Notification.objects.filter(
                employee=request.user,
                is_read=False
            )

            count = unread_notifications.count()
            if count != 0:
                with transaction.atomic():
                    unread_notifications.update(is_read=True)

            # Trigger WebSocket notification
            try:
                group_name = f"user_{request.user.id}"
                channel_layer = get_channel_layer()
                async_to_sync(channel_layer.group_send)(
                    group_name,
                    {"type": "send_notification"}
                )
            except Exception as ws_error:
                print(f"WebSocket notification failed: {ws_error}")

            return Response({'detail': f'{count} notifications marked as read.'}, status=status.HTTP_200_OK)

        except DatabaseError as db_error:
            return Response(
                {'detail': f'Failed to mark notifications as read: {db_error}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        except Exception as e:
            return Response(
                {'detail': f'An unexpected error occurred: {e}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
