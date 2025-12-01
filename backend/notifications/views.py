from rest_framework.generics import ListAPIView
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from django.shortcuts import get_object_or_404
from django.db.models import Count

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
    """
    Handles marking one or all notifications as read for the authenticated employee.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        unread_notifications = Notification.objects.filter(
            employee=request.user,
            is_read=False
        )
        count = unread_notifications.update(is_read=True)
        return Response({'detail': f'{count} notifications marked as read.'}, status=status.HTTP_200_OK)
