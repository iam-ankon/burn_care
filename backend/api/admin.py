from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth import get_user_model
from .models import *

User = get_user_model()

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'first_name', 'last_name', 'user_type', 'is_verified', 'is_active')
    list_filter = ('user_type', 'is_verified', 'is_active', 'email_verified')
    search_fields = ('username', 'email', 'first_name', 'last_name', 'phone')
    ordering = ('-date_joined',)
    
    # Remove verification_token from fieldsets since it's non-editable
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Personal Info', {'fields': ('first_name', 'last_name', 'email', 'phone', 'date_of_birth', 'address', 'bio')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
        ('User Type & Verification', {
            'fields': ('user_type', 'is_verified', 'email_verified', 'phone_verified', 'notification_preferences'),
            'classes': ('collapse',),
        }),
    )
    
    # Exclude verification_token from the form
    exclude = ('verification_token',)
    
    # Add readonly fields
    readonly_fields = ('last_login', 'date_joined', 'verification_token')

@admin.register(DoctorProfile)
class DoctorProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'specialization', 'hospital', 'consultation_fee', 'is_available', 'rating')
    list_filter = ('specialization', 'is_available')
    search_fields = ('user__username', 'user__email', 'hospital', 'license_number')
    readonly_fields = ('rating', 'total_reviews')
    fieldsets = (
        ('Doctor Information', {
            'fields': ('user', 'specialization', 'sub_specializations', 'license_number')
        }),
        ('Hospital Information', {
            'fields': ('hospital', 'hospital_address')
        }),
        ('Professional Details', {
            'fields': ('years_of_experience', 'consultation_fee', 'about', 'languages', 'certifications')
        }),
        ('Availability', {
            'fields': ('is_available', 'available_days', 'available_time_start', 'available_time_end')
        }),
        ('Ratings', {
            'fields': ('rating', 'total_reviews'),
            'classes': ('collapse',),
        }),
    )

@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'doctor', 'title', 'status', 'urgency', 'scheduled_date')
    list_filter = ('status', 'urgency', 'is_paid')
    search_fields = ('patient__username', 'doctor__username', 'title', 'description')
    readonly_fields = ('created_at', 'updated_at')
    fieldsets = (
        ('Consultation Details', {
            'fields': ('patient', 'doctor', 'title', 'description', 'status', 'urgency')
        }),
        ('Burn Information', {
            'fields': ('burn_type', 'burn_percentage', 'burn_location')
        }),
        ('Scheduling', {
            'fields': ('scheduled_date', 'duration_minutes')
        }),
        ('Payment', {
            'fields': ('consultation_fee', 'is_paid', 'payment_id', 'payment_status')
        }),
        ('Notes', {
            'fields': ('notes', 'doctor_notes', 'prescription')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at', 'follow_up_date'),
            'classes': ('collapse',),
        }),
    )

@admin.register(MedicalDocument)
class MedicalDocumentAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'document_type', 'title', 'upload_date', 'is_approved')
    list_filter = ('document_type', 'is_approved')
    search_fields = ('patient__username', 'title', 'description')
    readonly_fields = ('upload_date', 'file_size', 'file_hash', 'access_key')

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'title', 'type', 'is_read', 'created_at')
    list_filter = ('type', 'is_read', 'priority')
    search_fields = ('user__username', 'title', 'message')
    readonly_fields = ('created_at',)

@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'doctor', 'appointment_date', 'status', 'is_video')
    list_filter = ('status', 'is_video')
    search_fields = ('patient__username', 'doctor__username')
    readonly_fields = ('created_at', 'updated_at')

@admin.register(MedicalRecord)
class MedicalRecordAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'doctor', 'diagnosis', 'created_at')
    list_filter = ('created_at', 'is_confidential')
    search_fields = ('patient__username', 'doctor__username', 'diagnosis')
    readonly_fields = ('created_at', 'updated_at')

@admin.register(BurnAssessment)
class BurnAssessmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'doctor', 'total_body_surface_area', 'burn_depth', 'emergency_level')
    list_filter = ('burn_depth', 'burn_cause', 'emergency_level')
    search_fields = ('patient__username', 'doctor__username')

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'amount', 'currency', 'payment_status', 'payment_method', 'created_at')
    list_filter = ('payment_status', 'payment_method')
    search_fields = ('user__username', 'transaction_id')
    readonly_fields = ('created_at', 'updated_at', 'paid_at')

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('id', 'reviewer', 'reviewee', 'rating', 'created_at')
    list_filter = ('rating',)
    search_fields = ('reviewer__username', 'reviewee__username')

@admin.register(EmergencyAlert)
class EmergencyAlertAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'burn_severity', 'status', 'assigned_doctor', 'created_at')
    list_filter = ('status', 'burn_severity')
    search_fields = ('patient__username', 'assigned_doctor__username')

@admin.register(VideoCallSession)
class VideoCallSessionAdmin(admin.ModelAdmin):
    list_display = ('id', 'consultation', 'room_name', 'host', 'status', 'created_at')
    list_filter = ('status',)
    search_fields = ('room_name', 'host__username')

@admin.register(SystemLog)
class SystemLogAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'type', 'action', 'created_at')
    list_filter = ('type',)
    search_fields = ('user__username', 'action', 'details')
    readonly_fields = ('created_at',)

@admin.register(ConsultationMessage)
class ConsultationMessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'consultation', 'sender', 'message_type', 'is_read', 'created_at')
    list_filter = ('message_type', 'is_read')
    search_fields = ('consultation__id', 'sender__username', 'message')
    readonly_fields = ('created_at',)