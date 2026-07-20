from django.db.models.signals import post_save, pre_save, post_delete
from django.dispatch import receiver
from django.core.mail import send_mail
from django.conf import settings
from .models import User, DoctorProfile, Consultation, Payment, Review

@receiver(post_save, sender=User)
def user_post_save(sender, instance, created, **kwargs):
    """Handle user creation"""
    if created:
        # Create doctor profile if user is a doctor
        if instance.user_type == 'doctor':
            DoctorProfile.objects.get_or_create(user=instance)

@receiver(post_save, sender=DoctorProfile)
def doctor_profile_post_save(sender, instance, created, **kwargs):
    """Handle doctor profile updates"""
    if created:
        pass

@receiver(post_save, sender=Consultation)
def consultation_post_save(sender, instance, created, **kwargs):
    """Handle consultation updates"""
    if created:
        # Send email notification to doctor
        send_mail(
            subject='New Consultation Request',
            message=f"""
            Dr. {instance.doctor.get_full_name()},
            
            You have a new consultation request from {instance.patient.get_full_name()}.
            
            Title: {instance.title}
            Date: {instance.scheduled_date}
            
            Please login to your dashboard to respond.
            
            Best regards,
            BurnCare Team
            """,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[instance.doctor.email],
            fail_silently=True,
        )

@receiver(post_save, sender=Review)
def review_post_save(sender, instance, created, **kwargs):
    """Handle review creation/update"""
    if created:
        # Update doctor rating
        doctor_profile = instance.reviewee.doctor_profile
        reviews = Review.objects.filter(reviewee=instance.reviewee)
        avg_rating = reviews.aggregate(models.Avg('rating'))['rating__avg'] or 0
        doctor_profile.rating = avg_rating
        doctor_profile.total_reviews = reviews.count()
        doctor_profile.save()

@receiver(post_save, sender=Payment)
def payment_post_save(sender, instance, created, **kwargs):
    """Handle payment creation"""
    if created and instance.payment_status == 'completed':
        # Send receipt email
        send_mail(
            subject='Payment Receipt',
            message=f"""
            Dear {instance.user.get_full_name()},
            
            Thank you for your payment of ${instance.amount}.
            
            Transaction ID: {instance.transaction_id}
            Date: {instance.created_at}
            
            If you have any questions, please contact our support team.
            
            Best regards,
            BurnCare Team
            """,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[instance.user.email],
            fail_silently=True,
        )