from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.validators import MinValueValidator, MaxValueValidator
from .models import *

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    doctor_profile = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'full_name', 
                 'phone', 'user_type', 'profile_picture', 'date_of_birth', 'address', 
                 'bio', 'is_verified', 'email_verified', 'phone_verified', 'created_at',
                 'is_active', 'doctor_profile']
        read_only_fields = ['id', 'is_verified', 'email_verified', 'phone_verified', 
                           'created_at', 'username', 'verification_token']
    
    def get_full_name(self, obj):
        return obj.get_full_name()
    
    def get_doctor_profile(self, obj):
        if obj.user_type == 'doctor':
            try:
                from .models import DoctorProfile
                profile = DoctorProfile.objects.filter(user=obj).first()
                if profile:
                    return {
                        'id': profile.id,
                        'specialization': profile.specialization,
                        'license_number': profile.license_number,
                        'hospital': profile.hospital,
                        'hospital_address': profile.hospital_address,
                        'years_of_experience': profile.years_of_experience,
                        'consultation_fee': float(profile.consultation_fee) if profile.consultation_fee else 0,
                        'is_available': profile.is_available,
                        'available_days': profile.available_days,
                        'available_time_start': profile.available_time_start.strftime('%H:%M:%S') if profile.available_time_start else '09:00:00',
                        'available_time_end': profile.available_time_end.strftime('%H:%M:%S') if profile.available_time_end else '17:00:00',
                        'about': profile.about,
                        'languages': profile.languages,
                        'rating': float(profile.rating) if profile.rating else 0,
                        'total_reviews': profile.total_reviews,
                    }
            except Exception as e:
                print(f"Error getting doctor profile: {e}")
        return None

class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    confirm_password = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'confirm_password', 'first_name', 
                 'last_name', 'phone', 'user_type', 'date_of_birth']
    
    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data
    
    def create(self, validated_data):
        validated_data.pop('confirm_password')
        user = User.objects.create_user(**validated_data)
        return user

class DoctorProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    full_name = serializers.SerializerMethodField()
    specialization_label = serializers.SerializerMethodField()
    
    class Meta:
        model = DoctorProfile
        fields = '__all__'
        read_only_fields = ['rating', 'total_reviews', 'created_at', 'updated_at']
    
    def get_full_name(self, obj):
        return obj.user.get_full_name() if obj.user else ''
    
    def get_specialization_label(self, obj):
        return obj.get_specialization_display()

class DoctorListSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source='user.get_full_name', read_only=True)
    profile_picture = serializers.ImageField(source='user.profile_picture', read_only=True)
    specialization_label = serializers.SerializerMethodField()
    
    class Meta:
        model = DoctorProfile  # This is the key - it should be DoctorProfile, not User
        fields = ['id', 'full_name', 'profile_picture', 'specialization', 'specialization_label',
                 'hospital', 'years_of_experience', 'consultation_fee', 
                 'rating', 'total_reviews', 'is_available', 'about', 'user']
    
    def get_specialization_label(self, obj):
        return obj.get_specialization_display()

class MedicalDocumentSerializer(serializers.ModelSerializer):
    uploader_name = serializers.CharField(source='doctor.get_full_name', read_only=True)
    file_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    
    class Meta:
        model = MedicalDocument
        fields = '__all__'
        read_only_fields = ['id', 'upload_date', 'access_key', 'file_size', 'file_hash', 'view_count', 'download_count']
    
    def get_file_url(self, obj):
        if obj.file:
            return obj.file.url
        return None
    
    def get_thumbnail_url(self, obj):
        if obj.file_thumbnail:
            return obj.file_thumbnail.url
        return None
    
    def get_patient_name(self, obj):
        if obj.patient:
            return obj.patient.get_full_name() or obj.patient.username
        return None
    
    def validate_file(self, value):
        if value.size > 50 * 1024 * 1024:
            raise serializers.ValidationError("File size exceeds 50MB limit")
        return value
    

class ConsultationMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.get_full_name', read_only=True)
    sender_type = serializers.CharField(source='sender.user_type', read_only=True)
    
    class Meta:
        model = ConsultationMessage
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'is_read', 'read_at', 'delivered_at', 'sender']
    
    def create(self, validated_data):
        # Make sure sender is set from the request
        validated_data['sender'] = self.context['request'].user
        return super().create(validated_data)

class ConsultationSerializer(serializers.ModelSerializer):
    patient_details = UserSerializer(source='patient', read_only=True)
    doctor_details = DoctorListSerializer(source='doctor.doctor_profile', read_only=True)  # Use doctor_profile
    doctor_name = serializers.CharField(source='doctor.get_full_name', read_only=True)
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    status_label = serializers.SerializerMethodField()
    urgency_label = serializers.SerializerMethodField()
    
    class Meta:
        model = Consultation
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'payment_id', 'payment_status', 'status']
    
    def get_status_label(self, obj):
        return obj.get_status_display()
    
    def get_urgency_label(self, obj):
        return obj.get_urgency_display()
    
    def validate(self, data):
        # Check if scheduled_date is in the future
        if data.get('scheduled_date') and data['scheduled_date'] < timezone.now():
            raise serializers.ValidationError({
                'scheduled_date': 'Scheduled date must be in the future'
            })
        return data

class MedicalRecordSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='doctor.get_full_name', read_only=True)
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    
    class Meta:
        model = MedicalRecord
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']

class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    doctor_name = serializers.CharField(source='doctor.get_full_name', read_only=True)
    status_label = serializers.SerializerMethodField()
    
    class Meta:
        model = Appointment
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'video_call_id', 'reminder_sent']
    
    def get_status_label(self, obj):
        return obj.get_status_display()

class BurnAssessmentSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='doctor.get_full_name', read_only=True)
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    burn_depth_label = serializers.SerializerMethodField()
    burn_cause_label = serializers.SerializerMethodField()
    emergency_level_label = serializers.SerializerMethodField()
    
    class Meta:
        model = BurnAssessment
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_burn_depth_label(self, obj):
        return obj.get_burn_depth_display()
    
    def get_burn_cause_label(self, obj):
        return obj.get_burn_cause_display()
    
    def get_emergency_level_label(self, obj):
        return obj.get_emergency_level_display()

class NotificationSerializer(serializers.ModelSerializer):
    type_label = serializers.SerializerMethodField()
    
    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['id', 'created_at']
    
    def get_type_label(self, obj):
        return obj.get_type_display()

class VideoCallSessionSerializer(serializers.ModelSerializer):
    host_name = serializers.CharField(source='host.get_full_name', read_only=True)
    status_label = serializers.SerializerMethodField()
    
    class Meta:
        model = VideoCallSession
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'room_name']
    
    def get_status_label(self, obj):
        return obj.get_status_display()

class PaymentSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    payment_status_label = serializers.SerializerMethodField()
    payment_method_label = serializers.SerializerMethodField()
    
    class Meta:
        model = Payment
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'paid_at', 'transaction_id']
    
    def get_payment_status_label(self, obj):
        return obj.get_payment_status_display()
    
    def get_payment_method_label(self, obj):
        return obj.get_payment_method_display()

class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source='reviewer.get_full_name', read_only=True)
    reviewee_name = serializers.CharField(source='reviewee.get_full_name', read_only=True)
    
    class Meta:
        model = Review
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']

class EmergencyAlertSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    doctor_name = serializers.CharField(source='assigned_doctor.get_full_name', read_only=True)
    status_label = serializers.SerializerMethodField()
    severity_label = serializers.SerializerMethodField()
    
    class Meta:
        model = EmergencyAlert
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'resolved_at', 'response_time']
    
    def get_status_label(self, obj):
        return obj.get_status_display()
    
    def get_severity_label(self, obj):
        return obj.get_burn_severity_display()

class DashboardStatsSerializer(serializers.Serializer):
    total_consultations = serializers.IntegerField()
    active_consultations = serializers.IntegerField()
    pending_consultations = serializers.IntegerField()
    completed_consultations = serializers.IntegerField()
    total_doctors = serializers.IntegerField()
    total_patients = serializers.IntegerField()
    total_documents = serializers.IntegerField()
    total_payments = serializers.DecimalField(max_digits=10, decimal_places=2)
    recent_consultations = ConsultationSerializer(many=True)
    recent_activities = serializers.JSONField()

class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])
    confirm_password = serializers.CharField(required=True)
    
    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data