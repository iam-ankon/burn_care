from django.urls import re_path
from .consumers import ConsultationConsumer, NotificationConsumer

websocket_urlpatterns = [
    re_path(r'ws/consultation/(?P<consultation_id>\d+)/$', ConsultationConsumer.as_asgi()),
    re_path(r'ws/notifications/(?P<user_id>\d+)/$', NotificationConsumer.as_asgi()),
]