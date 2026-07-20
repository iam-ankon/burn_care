import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.db.models import Q

User = get_user_model()

class ConsultationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Import models here to avoid early initialization
        from .models import Consultation
        
        self.consultation_id = self.scope['url_route']['kwargs']['consultation_id']
        self.room_group_name = f'consultation_{self.consultation_id}'
        
        if not self.scope['user'].is_authenticated:
            await self.close()
            return
        
        is_participant = await self.is_participant(
            self.scope['user'].id, 
            self.consultation_id
        )
        
        if not is_participant:
            await self.close()
            return
        
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
    
    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
    
    async def receive(self, text_data):
        data = json.loads(text_data)
        message_type = data.get('type')
        
        if message_type == 'message':
            message_data = await self.save_message(
                self.consultation_id,
                self.scope['user'].id,
                data.get('message'),
                data.get('attachments', [])
            )
            
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'message': message_data
                }
            )
        
        elif message_type == 'typing':
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'typing_indicator',
                    'user_id': self.scope['user'].id,
                    'username': self.scope['user'].get_full_name(),
                    'is_typing': data.get('is_typing', True)
                }
            )
    
    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message',
            'data': event['message']
        }))
    
    async def typing_indicator(self, event):
        await self.send(text_data=json.dumps({
            'type': 'typing',
            'data': {
                'user_id': event['user_id'],
                'username': event['username'],
                'is_typing': event['is_typing']
            }
        }))
    
    @database_sync_to_async
    def is_participant(self, user_id, consultation_id):
        from .models import Consultation
        return Consultation.objects.filter(
            id=consultation_id
        ).filter(
            Q(patient_id=user_id) | Q(doctor_id=user_id)
        ).exists()
    
    @database_sync_to_async
    def save_message(self, consultation_id, sender_id, message, attachments):
        from .models import Consultation, ConsultationMessage
        consultation = Consultation.objects.get(id=consultation_id)
        sender = User.objects.get(id=sender_id)
        
        msg = ConsultationMessage.objects.create(
            consultation=consultation,
            sender=sender,
            message=message,
            attachments=attachments
        )
        
        return {
            'id': msg.id,
            'sender': sender_id,
            'sender_name': sender.get_full_name(),
            'message': msg.message,
            'attachments': msg.attachments,
            'created_at': msg.created_at.isoformat()
        }

class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user_id = self.scope['url_route']['kwargs']['user_id']
        self.room_group_name = f'user_{self.user_id}'
        
        if not self.scope['user'].is_authenticated:
            await self.close()
            return
        
        if str(self.scope['user'].id) != self.user_id:
            await self.close()
            return
        
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
    
    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
    
    async def notification(self, event):
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'data': event['notification']
        }))