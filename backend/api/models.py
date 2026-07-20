from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import FileExtensionValidator, MinValueValidator, MaxValueValidator
from django.utils import timezone
from ckeditor.fields import RichTextField
import uuid

class User(AbstractUser):
    USER_TYPES = (
        ('patient', 'Patient'),
        ('doctor', 'Doctor'),
        ('admin', 'Admin'),
    )
    
    user_type = models.CharField(max_length=20, choices=USER_TYPES, default='patient')
    phone = models.CharField(max_length=20, blank=True, null=True)  # Allow null
    profile_picture = models.ImageField(upload_to='profiles/', null=True, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    email = models.EmailField(unique=True)  
    address = models.TextField(blank=True)
    bio = models.TextField(blank=True)
    is_verified = models.BooleanField(default=False)
    verification_token = models.UUIDField(default=uuid.uuid4, editable=False)
    email_verified = models.BooleanField(default=False)
    phone_verified = models.BooleanField(default=False)
    notification_preferences = models.JSONField(default=dict, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    last_active = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['username']),
            models.Index(fields=['email']),
            models.Index(fields=['user_type']),
        ]
    
    def __str__(self):
        return f"{self.username} - {self.get_user_type_display()}"

class DoctorProfile(models.Model):
    SPECIALIZATIONS = (
        ('burn_surgeon', 'Burn Surgeon'),
        ('plastic_surgeon', 'Plastic Surgeon'),
        ('dermatologist', 'Dermatologist'),
        ('wound_care', 'Wound Care Specialist'),
        ('reconstructive', 'Reconstructive Surgeon'),
        ('general', 'General Practitioner'),
        ('pediatric_burn', 'Pediatric Burn Specialist'),
        ('critical_care', 'Critical Care Specialist'),
    )
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='doctor_profile')
    specialization = models.CharField(max_length=50, choices=SPECIALIZATIONS)
    sub_specializations = models.JSONField(default=list)
    license_number = models.CharField(max_length=100, unique=True)
    hospital = models.CharField(max_length=200)
    hospital_address = models.TextField()
    years_of_experience = models.IntegerField()
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    available_days = models.JSONField(default=list)
    available_time_start = models.TimeField(null=True, blank=True)
    available_time_end = models.TimeField(null=True, blank=True)
    is_available = models.BooleanField(default=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    total_reviews = models.IntegerField(default=0)
    languages = models.JSONField(default=list)
    certifications = models.JSONField(default=list)
    education = models.JSONField(default=list)
    experience = models.JSONField(default=list)
    about = models.TextField(blank=True)
    video_intro_url = models.URLField(blank=True)
    social_links = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['specialization']),
            models.Index(fields=['is_available']),
        ]
    
    def __str__(self):
        return f"Dr. {self.user.get_full_name()} - {self.get_specialization_display()}"

class MedicalDocument(models.Model):
    DOCUMENT_TYPES = (
        ('report', 'Medical Report'),
        ('prescription', 'Prescription'),
        ('lab_result', 'Lab Result'),
        ('imaging', 'Imaging Report'),
        ('discharge', 'Discharge Summary'),
        ('burn_assessment', 'Burn Assessment'),
        ('photo', 'Photo'),
        ('video', 'Video'),
        ('other', 'Other'),
    )
    
    patient = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='documents',
        limit_choices_to={'user_type': 'patient'}
    )
    doctor = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='uploaded_documents'
    )
    document_type = models.CharField(max_length=50, choices=DOCUMENT_TYPES, default='other')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    file = models.FileField(
        upload_to='documents/%Y/%m/%d/',
        validators=[FileExtensionValidator(['pdf', 'jpg', 'jpeg', 'png', 'heic', 'mp4', 'mov'])]
    )
    file_size = models.BigIntegerField(default=0)
    file_thumbnail = models.ImageField(upload_to='thumbnails/', null=True, blank=True)
    file_hash = models.CharField(max_length=64, blank=True, default='')
    upload_date = models.DateTimeField(auto_now_add=True)
    is_approved = models.BooleanField(default=False)
    is_shared_with_doctor = models.BooleanField(default=False)
    access_key = models.UUIDField(default=uuid.uuid4, editable=False)
    view_count = models.IntegerField(default=0)
    download_count = models.IntegerField(default=0)
    
    class Meta:
        indexes = [
            models.Index(fields=['patient', 'document_type']),
            models.Index(fields=['upload_date']),
        ]
    
    def __str__(self):
        return f"{self.title} - {self.patient.username}"

class Consultation(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('rescheduled', 'Rescheduled'),
        ('no_show', 'No Show'),
    )
    
    URGENCY_CHOICES = (
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('emergency', 'Emergency'),
    )
    
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='consultations_as_patient')
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='consultations_as_doctor')
    title = models.CharField(max_length=200)
    description = models.TextField()
    burn_type = models.CharField(max_length=100, blank=True)
    burn_percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    burn_location = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    urgency = models.CharField(max_length=20, choices=URGENCY_CHOICES, default='medium')
    scheduled_date = models.DateTimeField()
    duration_minutes = models.IntegerField(default=30)
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2)
    is_paid = models.BooleanField(default=False)
    payment_id = models.CharField(max_length=100, blank=True)
    payment_status = models.CharField(max_length=50, blank=True)
    notes = models.TextField(blank=True)
    doctor_notes = models.TextField(blank=True)
    prescription = models.JSONField(default=list, blank=True, null=True)
    follow_up_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['patient', 'status']),
            models.Index(fields=['doctor', 'status']),
            models.Index(fields=['scheduled_date']),
        ]
    
    def __str__(self):
        return f"Consultation: {self.patient.username} - {self.doctor.username} ({self.status})"

class ConsultationMessage(models.Model):
    MESSAGE_TYPES = (
        ('text', 'Text'),
        ('image', 'Image'),
        ('file', 'File'),
        ('prescription', 'Prescription'),
    )
    
    consultation = models.ForeignKey(Consultation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    message_type = models.CharField(max_length=20, choices=MESSAGE_TYPES, default='text')
    message = models.TextField()
    attachments = models.JSONField(default=list)
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['consultation', 'created_at']),
            models.Index(fields=['sender', 'is_read']),
        ]

class MedicalRecord(models.Model):
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='medical_records')
    doctor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='medical_records_created')
    consultation = models.ForeignKey(Consultation, on_delete=models.SET_NULL, null=True, related_name='medical_records')
    
    diagnosis = models.TextField()
    diagnosis_code = models.CharField(max_length=20, blank=True)
    treatment_plan = models.TextField()
    medications = models.JSONField(default=list)
    allergies = models.JSONField(default=list)
    notes = models.TextField(blank=True)
    vitals = models.JSONField(default=dict)
    burn_assessment = models.JSONField(default=dict)
    follow_up_date = models.DateField(null=True, blank=True)
    is_confidential = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['patient']),
            models.Index(fields=['created_at']),
        ]

class Appointment(models.Model):
    STATUS_CHOICES = (
        ('scheduled', 'Scheduled'),
        ('confirmed', 'Confirmed'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('no_show', 'No Show'),
    )
    
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='appointments')
    doctor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='appointments_as_doctor')
    consultation = models.ForeignKey(Consultation, on_delete=models.SET_NULL, null=True, related_name='appointment')
    appointment_date = models.DateTimeField()
    duration_minutes = models.IntegerField(default=30)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    notes = models.TextField(blank=True)
    is_video = models.BooleanField(default=False)
    video_call_id = models.CharField(max_length=100, blank=True)
    reminder_sent = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['patient', 'appointment_date']),
            models.Index(fields=['doctor', 'appointment_date']),
            models.Index(fields=['status']),
        ]

class BurnAssessment(models.Model):
    BURN_DEPTH = (
        ('superficial', 'Superficial (1st Degree)'),
        ('partial_thickness', 'Partial Thickness (2nd Degree)'),
        ('full_thickness', 'Full Thickness (3rd Degree)'),
        ('deep_full_thickness', 'Deep Full Thickness (4th Degree)'),
    )
    
    BURN_CAUSE = (
        ('thermal', 'Thermal Burn'),
        ('chemical', 'Chemical Burn'),
        ('electrical', 'Electrical Burn'),
        ('radiation', 'Radiation Burn'),
        ('friction', 'Friction Burn'),
        ('cold', 'Cold Injury'),
    )
    
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='burn_assessments')
    doctor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='burn_assessments_performed')
    
    total_body_surface_area = models.DecimalField(max_digits=5, decimal_places=2, validators=[MinValueValidator(0), MaxValueValidator(100)])
    burn_depth = models.CharField(max_length=50, choices=BURN_DEPTH)
    burn_cause = models.CharField(max_length=50, choices=BURN_CAUSE)
    location_description = models.TextField()
    body_map = models.JSONField(default=dict)
    images = models.JSONField(default=list)
    pain_level = models.IntegerField(default=0, validators=[MinValueValidator(0), MaxValueValidator(10)])
    inhalation_injury = models.BooleanField(default=False)
    infection_signs = models.BooleanField(default=False)
    treatment_recommendation = models.TextField()
    referral_needed = models.BooleanField(default=False)
    emergency_level = models.CharField(max_length=20, choices=(
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ), default='low')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class Notification(models.Model):
    NOTIFICATION_TYPES = (
        ('consultation', 'Consultation Update'),
        ('message', 'New Message'),
        ('appointment', 'Appointment Reminder'),
        ('document', 'Document Update'),
        ('system', 'System Notification'),
        ('payment', 'Payment Update'),
        ('reminder', 'Reminder'),
    )
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=200)
    message = models.TextField()
    type = models.CharField(max_length=50, choices=NOTIFICATION_TYPES)
    is_read = models.BooleanField(default=False)
    link = models.CharField(max_length=500, blank=True)
    image = models.URLField(blank=True)
    priority = models.CharField(max_length=20, choices=(
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    ), default='medium')
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read']),
            models.Index(fields=['created_at']),
        ]

class SystemLog(models.Model):
    LOG_TYPES = (
        ('info', 'Info'),
        ('warning', 'Warning'),
        ('error', 'Error'),
        ('security', 'Security'),
        ('audit', 'Audit'),
    )
    
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    type = models.CharField(max_length=20, choices=LOG_TYPES, default='info')
    action = models.CharField(max_length=200)
    details = models.JSONField(default=dict)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    location = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['created_at']),
            models.Index(fields=['user', 'type']),
        ]

class VideoCallSession(models.Model):
    STATUS_CHOICES = (
        ('scheduled', 'Scheduled'),
        ('active', 'Active'),
        ('ended', 'Ended'),
        ('missed', 'Missed'),
    )
    
    consultation = models.OneToOneField(Consultation, on_delete=models.CASCADE, related_name='video_session')
    room_name = models.CharField(max_length=100, unique=True)
    host = models.ForeignKey(User, on_delete=models.CASCADE, related_name='hosted_calls')
    participants = models.ManyToManyField(User, related_name='video_calls')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    recording_url = models.URLField(blank=True)
    chat_log = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['room_name']),
            models.Index(fields=['status']),
        ]

class Payment(models.Model):
    PAYMENT_STATUS = (
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    )
    
    PAYMENT_METHODS = (
        ('card', 'Credit Card'),
        ('bank', 'Bank Transfer'),
        ('mobile', 'Mobile Payment'),
        ('insurance', 'Insurance'),
    )
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='payments')
    consultation = models.ForeignKey(Consultation, on_delete=models.SET_NULL, null=True, related_name='payments')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHODS)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default='pending')
    transaction_id = models.CharField(max_length=200, blank=True)
    payment_gateway = models.CharField(max_length=50, blank=True)
    gateway_response = models.JSONField(default=dict)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['payment_status']),
            models.Index(fields=['created_at']),
        ]

class Review(models.Model):
    consultation = models.ForeignKey(Consultation, on_delete=models.CASCADE, related_name='reviews')
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_given')
    reviewee = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_received')
    rating = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    is_public = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class EmergencyAlert(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('dispatched', 'Dispatched'),
        ('in_progress', 'In Progress'),
        ('resolved', 'Resolved'),
    )
    
    patient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='emergency_alerts')
    location = models.JSONField(default=dict)
    description = models.TextField()
    burn_severity = models.CharField(max_length=20, choices=BurnAssessment.emergency_level.field.choices)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    assigned_doctor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='emergency_cases')
    response_time = models.DurationField(null=True, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)