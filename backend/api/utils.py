import hashlib
import uuid
import json
import logging
from datetime import datetime
from django.core.mail import send_mail
from django.conf import settings
from django.urls import reverse
from django.db.models import Q, Count, Sum
from django.utils import timezone
from PIL import Image
import io
import stripe
from .models import Notification, User, Consultation, Payment, DoctorProfile, MedicalDocument
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

logger = logging.getLogger(__name__)

def custom_exception_handler(exc, context):
    """Custom exception handler for DRF"""
    from rest_framework.views import exception_handler
    response = exception_handler(exc, context)
    
    if response is not None:
        response.data['status_code'] = response.status_code
        response.data['timestamp'] = datetime.now().isoformat()
        
        if response.status_code == 400:
            response.data['error'] = 'Validation Error'
        elif response.status_code == 401:
            response.data['error'] = 'Authentication Required'
        elif response.status_code == 403:
            response.data['error'] = 'Permission Denied'
        elif response.status_code == 404:
            response.data['error'] = 'Resource Not Found'
        elif response.status_code == 500:
            response.data['error'] = 'Internal Server Error'
    
    return response

def send_verification_email(user):
    """Send email verification link to user"""
    verification_url = f"{settings.FRONTEND_URL}/verify-email/{user.verification_token}"
    
    send_mail(
        subject='Verify Your Email Address',
        message=f"""
        Hi {user.get_full_name()},
        
        Welcome to BurnCare! Please click the link below to verify your email address:
        {verification_url}
        
        This link will expire in 24 hours.
        
        If you didn't create an account, please ignore this email.
        
        Best regards,
        BurnCare Team
        """,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )

def create_notification(user, title, message, notification_type, link=''):
    """Create a notification for a user"""
    notification = Notification.objects.create(
        user=user,
        title=title,
        message=message,
        type=notification_type,
        link=link
    )
    
    try:
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f'user_{user.id}',
            {
                'type': 'notification',
                'notification': {
                    'id': notification.id,
                    'title': notification.title,
                    'message': notification.message,
                    'type': notification.type,
                    'link': notification.link,
                    'created_at': notification.created_at.isoformat()
                }
            }
        )
    except Exception as e:
        logger.error(f"Error sending websocket notification: {e}")
    
    return notification

def send_websocket_message(consultation_id, message_type, data):
    """Send WebSocket message to consultation room"""
    try:
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f'consultation_{consultation_id}',
            {
                'type': 'chat_message',
                'message_type': message_type,
                'data': data
            }
        )
    except Exception as e:
        logger.error(f"Error sending websocket message: {e}")

def generate_thumbnail(file_path, document):
    """Generate thumbnail for image files"""
    try:
        img = Image.open(file_path)
        img.thumbnail((200, 200))
        thumb_io = io.BytesIO()
        img.save(thumb_io, format='PNG')
        document.file_thumbnail.save(
            f"thumb_{document.id}.png",
            thumb_io,
            save=True
        )
    except Exception as e:
        logger.error(f"Error generating thumbnail: {e}")

def calculate_file_hash(file):
    """Calculate SHA-256 hash of a file"""
    sha256_hash = hashlib.sha256()
    for chunk in file.chunks():
        sha256_hash.update(chunk)
    return sha256_hash.hexdigest()

def create_stripe_payment_intent(amount, consultation_id):
    """Create Stripe payment intent"""
    stripe.api_key = settings.STRIPE_SECRET_KEY
    
    try:
        payment_intent = stripe.PaymentIntent.create(
            amount=int(amount * 100),
            currency='usd',
            metadata={
                'consultation_id': str(consultation_id)
            }
        )
        return payment_intent
    except stripe.error.StripeError as e:
        logger.error(f"Stripe error: {e}")
        raise

def handle_successful_payment(payment_intent_id):
    """Handle successful payment"""
    stripe.api_key = settings.STRIPE_SECRET_KEY
    
    try:
        payment_intent = stripe.PaymentIntent.retrieve(payment_intent_id)
        consultation_id = payment_intent.metadata.get('consultation_id')
        
        if consultation_id:
            consultation = Consultation.objects.get(id=consultation_id)
            consultation.is_paid = True
            consultation.payment_id = payment_intent.id
            consultation.payment_status = 'completed'
            consultation.save()
            
            Payment.objects.create(
                user=consultation.patient,
                consultation=consultation,
                amount=consultation.consultation_fee,
                payment_status='completed',
                transaction_id=payment_intent.id,
                payment_gateway='stripe',
                paid_at=timezone.now()
            )
            
            create_notification(
                consultation.patient,
                'Payment Successful',
                f'Your consultation payment of ${consultation.consultation_fee} has been processed.',
                'payment',
                f'/consultations/{consultation.id}'
            )
    except Exception as e:
        logger.error(f"Error handling successful payment: {e}")

def create_emergency_alert(burn_assessment):
    """Create emergency alert for critical burns"""
    from .models import EmergencyAlert
    
    alert = EmergencyAlert.objects.create(
        patient=burn_assessment.patient,
        location={},
        description=f"Burn assessment: {burn_assessment.total_body_surface_area}% TBSA, {burn_assessment.get_burn_depth_display()}",
        burn_severity=burn_assessment.emergency_level,
        status='pending'
    )
    
    return alert

def get_admin_stats():
    """Get admin dashboard statistics"""
    total_consultations = Consultation.objects.count()
    active_consultations = Consultation.objects.filter(status__in=['accepted', 'in_progress']).count()
    pending_consultations = Consultation.objects.filter(status='pending').count()
    completed_consultations = Consultation.objects.filter(status='completed').count()
    total_doctors = User.objects.filter(user_type='doctor').count()
    total_patients = User.objects.filter(user_type='patient').count()
    total_documents = MedicalDocument.objects.count()
    total_revenue = Payment.objects.filter(payment_status='completed').aggregate(Sum('amount'))['amount__sum'] or 0
    
    recent_activities = []
    recent_consultations = Consultation.objects.order_by('-created_at')[:5]
    for c in recent_consultations:
        recent_activities.append({
            'type': 'consultation',
            'message': f'New consultation from {c.patient.get_full_name()}',
            'timestamp': c.created_at,
            'data': ConsultationSerializer(c).data
        })
    
    recent_payments = Payment.objects.filter(payment_status='completed').order_by('-created_at')[:5]
    for p in recent_payments:
        recent_activities.append({
            'type': 'payment',
            'message': f'Payment of ${p.amount} from {p.user.get_full_name()}',
            'timestamp': p.created_at,
            'data': PaymentSerializer(p).data
        })
    
    recent_activities.sort(key=lambda x: x['timestamp'], reverse=True)
    
    return {
        'total_consultations': total_consultations,
        'active_consultations': active_consultations,
        'pending_consultations': pending_consultations,
        'completed_consultations': completed_consultations,
        'total_doctors': total_doctors,
        'total_patients': total_patients,
        'total_documents': total_documents,
        'total_revenue': total_revenue,
        'recent_activities': recent_activities[:10]
    }

def get_doctor_stats(user):
    """Get doctor dashboard statistics"""
    total_consultations = Consultation.objects.filter(doctor=user).count()
    active_consultations = Consultation.objects.filter(doctor=user, status__in=['accepted', 'in_progress']).count()
    pending_consultations = Consultation.objects.filter(doctor=user, status='pending').count()
    completed_consultations = Consultation.objects.filter(doctor=user, status='completed').count()
    total_patients = User.objects.filter(consultations_as_doctor__doctor=user).distinct().count()
    total_documents = MedicalDocument.objects.filter(doctor=user).count()
    total_revenue = Payment.objects.filter(
        consultation__doctor=user,
        payment_status='completed'
    ).aggregate(Sum('amount'))['amount__sum'] or 0
    
    recent_activities = []
    recent_consultations = Consultation.objects.filter(doctor=user).order_by('-created_at')[:5]
    for c in recent_consultations:
        recent_activities.append({
            'type': 'consultation',
            'message': f'Consultation with {c.patient.get_full_name()}',
            'timestamp': c.created_at,
            'data': ConsultationSerializer(c).data
        })
    
    recent_activities.sort(key=lambda x: x['timestamp'], reverse=True)
    
    return {
        'total_consultations': total_consultations,
        'active_consultations': active_consultations,
        'pending_consultations': pending_consultations,
        'completed_consultations': completed_consultations,
        'total_doctors': 0,
        'total_patients': total_patients,
        'total_documents': total_documents,
        'total_revenue': total_revenue,
        'recent_activities': recent_activities[:10]
    }

def get_patient_stats(user):
    """Get patient dashboard statistics"""
    total_consultations = Consultation.objects.filter(patient=user).count()
    active_consultations = Consultation.objects.filter(patient=user, status__in=['accepted', 'in_progress']).count()
    pending_consultations = Consultation.objects.filter(patient=user, status='pending').count()
    completed_consultations = Consultation.objects.filter(patient=user, status='completed').count()
    total_doctors = DoctorProfile.objects.filter(is_available=True).count()
    total_documents = MedicalDocument.objects.filter(patient=user).count()
    total_revenue = Payment.objects.filter(
        user=user,
        payment_status='completed'
    ).aggregate(Sum('amount'))['amount__sum'] or 0
    
    recent_activities = []
    recent_consultations = Consultation.objects.filter(patient=user).order_by('-created_at')[:5]
    for c in recent_consultations:
        recent_activities.append({
            'type': 'consultation',
            'message': f'Consultation with Dr. {c.doctor.get_full_name()}',
            'timestamp': c.created_at,
            'data': ConsultationSerializer(c).data
        })
    
    recent_activities.sort(key=lambda x: x['timestamp'], reverse=True)
    
    return {
        'total_consultations': total_consultations,
        'active_consultations': active_consultations,
        'pending_consultations': pending_consultations,
        'completed_consultations': completed_consultations,
        'total_doctors': total_doctors,
        'total_patients': 0,
        'total_documents': total_documents,
        'total_revenue': total_revenue,
        'recent_activities': recent_activities[:10]
    }

# Import serializers for type hints (avoid circular imports)
from .serializers import ConsultationSerializer, PaymentSerializer