# backend/notifications/middleware.py
from django.contrib.auth import get_user_model
from channels.db import database_sync_to_async
from rest_framework_simplejwt.backends import TokenBackend
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from django.conf import settings


User = get_user_model()

@database_sync_to_async
def get_user(user_id):
    try:
        return User.objects.get(id=user_id)
    except User.DoesNotExist:
        return None

class JWTAuthMiddleware:
    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):  
        query_string = scope.get("query_string", b"").decode()
        params = dict([part.split("=") for part in query_string.split("&") if "=" in part])
        token = params.get("token", None)
        scope['user'] = None
        print("JWT token in middleware:", token)
        if token:
            try:
                tb = TokenBackend(algorithm="HS256", signing_key=settings.SIMPLE_JWT['SIGNING_KEY'],)
                print("Token backend", tb)
                validated_data = tb.decode(token, verify=True)
                print("Validated data from token:", validated_data)
                user_id = validated_data.get('user_id') or validated_data.get('user')
                print("Decoded user_id from token:", user_id)
                if user_id:
                    user = await get_user(user_id)
                    print("Authenticated user from token:", user)
                    scope['user'] = user
            except Exception as e:
                print("Error fetching user:", e)

        await self.inner(scope, receive, send)


