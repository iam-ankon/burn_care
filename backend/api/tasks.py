from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from .models import User, Notification, Consultation, Payment, MedicalDocument
from .utils import send_verification_email, create_notification, generate_thumbnail, handle_successful_payment, create_emergency_alert
import logging

logger = logging.getLogger(__name__)

@shared_task
def send_verification_email_task(user_id):
    """Send verification email asynchronously"""
    try:
        user = User.objects.get(id=user_id)
        send_verification_email(user)
        logger.info(f"Verification email sent to {user.email}")
    except User.DoesNotExist:
        logger.error(f"User {user_id} not found")
    except Exception as e:
        logger.error(f"Error sending verification email: {e}")

@shared_task
def create_notification_task(user_id, title, message, notification_type, link=''):
    """Create notification asynchronously"""
    try:
        user = User.objects.get(id=user_id)
        create_notification(user, title, message, notification_type, link)
    except User.DoesNotExist:
        logger.error(f"User {user_id} not found")
    except Exception as e:
        logger.error(f"Error creating notification: {e}")

@shared_task
def send_websocket_message(consultation_id, message_type, data):
    """Send websocket message asynchronously"""
    from .utils import send_websocket_message as send_ws
    try:
        send_ws(consultation_id, message_type, data)
    except Exception as e:
        logger.error(f"Error sending websocket message: {e}")

@shared_task
def generate_thumbnail_task(document_id, file_path):
    """Generate thumbnail asynchronously"""
    try:
        document = MedicalDocument.objects.get(id=document_id)
        generate_thumbnail(file_path, document)
    except MedicalDocument.DoesNotExist:
        logger.error(f"Document {document_id} not found")
    except Exception as e:
        logger.error(f"Error generating thumbnail: {e}")

@shared_task
def handle_successful_payment_task(payment_intent_id):
    """Handle successful payment asynchronously"""
    try:
        handle_successful_payment(payment_intent_id)
    except Exception as e:
        logger.error(f"Error handling successful payment: {e}")

@shared_task
def create_emergency_alert_task(assessment_id):
    """Create emergency alert asynchronously"""
    from .models import BurnAssessment
    try:
        assessment = BurnAssessment.objects.get(id=assessment_id)
        create_emergency_alert(assessment)
    except BurnAssessment.DoesNotExist:
        logger.error(f"Assessment {assessment_id} not found")
    except Exception as e:
        logger.error(f"Error creating emergency alert: {e}")

@shared_task
def send_appointment_reminder():
    """Send appointment reminders"""
    from .models import Appointment
    now = timezone.now()
    reminder_time = now + timezone.timedelta(hours=24)
    
    appointments = Appointment.objects.filter(
        appointment_date__gte=now,
        appointment_date__lte=reminder_time,
        reminder_sent=False,
        status='scheduled'
    )
    
    for appointment in appointments:
        try:
            send_mail(
                subject='Appointment Reminder',
                message=f"""
                Dear {appointment.patient.get_full_name()},
                
                This is a reminder for your upcoming appointment with Dr. {appointment.doctor.get_full_name()}.
                
                Date: {appointment.appointment_date}
                Duration: {appointment.duration_minutes} minutes
                
                Please be on time.
                
                Best regards,
                BurnCare Team
                """,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[appointment.patient.email],
                fail_silently=True,
            )
            
            appointment.reminder_sent = True
            appointment.save()
            logger.info(f"Reminder sent for appointment {appointment.id}")
        except Exception as e:
            logger.error(f"Error sending appointment reminder: {e}")

@shared_task
def cleanup_old_notifications():
    """Delete old notifications"""
    from .models import Notification
    thirty_days_ago = timezone.now() - timezone.timedelta(days=30)
    deleted_count = Notification.objects.filter(
        created_at__lt=thirty_days_ago,
        is_read=True
    ).delete()[0]
    logger.info(f"Deleted {deleted_count} old notifications")

@shared_task
def update_doctor_ratings():
    """Update doctor ratings periodically"""
    from .models import User, Review
    doctors = User.objects.filter(user_type='doctor')
    
    for doctor in doctors:
        try:
            reviews = Review.objects.filter(reviewee=doctor)
            avg_rating = reviews.aggregate(models.Avg('rating'))['rating__avg'] or 0
            count = reviews.count()
            
            if hasattr(doctor, 'doctor_profile'):
                doctor.doctor_profile.rating = avg_rating
                doctor.doctor_profile.total_reviews = count
                doctor.doctor_profile.save()
        except Exception as e:
            logger.error(f"Error updating rating for doctor {doctor.id}: {e}")