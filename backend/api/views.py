from rest_framework import viewsets, generics, status, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Avg, Sum
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.core.cache import cache
from .models import *
from .serializers import *
from .permissions import *
from .utils import *
from .tasks import *
import logging
import uuid
import time
from django.conf import settings
from agora_token_builder import RtcTokenBuilder



logger = logging.getLogger(__name__)
User = get_user_model()

# Authentication Views
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = UserRegisterSerializer
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Send verification email asynchronously
        send_verification_email_task.delay(user.id)
        
        return Response({
            'message': 'User registered successfully. Please check your email for verification.',
            'user': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)

class LoginView(generics.GenericAPIView):
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        
        if not username or not password:
            return Response({
                'error': 'Please provide both username and password'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        user = User.objects.filter(username=username).first()
        if not user:
            user = User.objects.filter(email=username).first()
        
        if not user or not user.check_password(password):
            return Response({
                'error': 'Invalid credentials'
            }, status=status.HTTP_401_UNAUTHORIZED)
        
        if not user.is_active:
            return Response({
                'error': 'Account is disabled'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Update last login
        user.last_login = timezone.now()
        user.save()
        
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user).data
        })

class VerifyEmailView(generics.GenericAPIView):
    permission_classes = [permissions.AllowAny]
    
    def get(self, request, token):
        user = get_object_or_404(User, verification_token=token)
        user.email_verified = True
        user.is_verified = True
        user.save()
        
        return Response({
            'message': 'Email verified successfully'
        })

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.user_type == 'admin':
            return User.objects.all().order_by('-date_joined')
        return User.objects.filter(id=user.id)
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """Get current user profile"""
        serializer = UserSerializer(request.user)
        return Response(serializer.data)
    
    @action(detail=False, methods=['put'])
    def update_profile(self, request):
        user = request.user
        serializer = UserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def change_password(self, request):
        user = request.user
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')
        
        if not old_password or not new_password or not confirm_password:
            return Response({
                'error': 'All password fields are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if new_password != confirm_password:
            return Response({
                'error': 'New passwords do not match'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not user.check_password(old_password):
            return Response({
                'error': 'Old password is incorrect'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(new_password)
        user.save()
        
        return Response({
            'message': 'Password changed successfully'
        })

class DoctorViewSet(viewsets.ModelViewSet):
    queryset = DoctorProfile.objects.all()
    serializer_class = DoctorProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        queryset = DoctorProfile.objects.all()
        
        # Filter by user ID
        user_id = self.request.query_params.get('user')
        if user_id:
            try:
                queryset = queryset.filter(user_id=int(user_id))
            except ValueError:
                pass
        
        # Other filters
        specialization = self.request.query_params.get('specialization')
        available = self.request.query_params.get('available')
        search = self.request.query_params.get('search')
        min_rating = self.request.query_params.get('min_rating')
        max_fee = self.request.query_params.get('max_fee')
        
        if specialization:
            queryset = queryset.filter(specialization=specialization)
        if available:
            queryset = queryset.filter(is_available=available.lower() == 'true')
        if search:
            queryset = queryset.filter(
                Q(user__first_name__icontains=search) |
                Q(user__last_name__icontains=search) |
                Q(hospital__icontains=search) |
                Q(specialization__icontains=search)
            )
        if min_rating:
            queryset = queryset.filter(rating__gte=float(min_rating))
        if max_fee:
            queryset = queryset.filter(consultation_fee__lte=float(max_fee))
        
        return queryset.order_by('-rating', 'consultation_fee')
    
    def list(self, request, *args, **kwargs):
        try:
            queryset = self.get_queryset()
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            print(f"Error in doctor list: {e}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=True, methods=['get'])
    def consultations(self, request, pk=None):
        doctor = self.get_object()
        consultations = Consultation.objects.filter(doctor=doctor.user)
        serializer = ConsultationSerializer(consultations, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def reviews(self, request, pk=None):
        doctor = self.get_object()
        reviews = Review.objects.filter(reviewee=doctor.user)
        serializer = ReviewSerializer(reviews, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def top_doctors(self, request):
        doctors = DoctorProfile.objects.filter(is_available=True).order_by('-rating')[:10]
        serializer = DoctorListSerializer(doctors, many=True)
        return Response(serializer.data)

class ConsultationViewSet(viewsets.ModelViewSet):
    queryset = Consultation.objects.all()
    serializer_class = ConsultationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        queryset = Consultation.objects.all()
        
        status_filter = self.request.query_params.get('status')
        urgency_filter = self.request.query_params.get('urgency')
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        
        if user.user_type == 'admin':
            pass
        elif user.user_type == 'doctor':
            queryset = queryset.filter(doctor=user)
        else:
            queryset = queryset.filter(patient=user)
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if urgency_filter:
            queryset = queryset.filter(urgency=urgency_filter)
        if date_from:
            queryset = queryset.filter(scheduled_date__gte=date_from)
        if date_to:
            queryset = queryset.filter(scheduled_date__lte=date_to)
        
        return queryset
    
    def create(self, request, *args, **kwargs):
        try:
            print("=== CREATING CONSULTATION ===")
            print(f"User: {request.user.username} (ID: {request.user.id})")
            print(f"User type: {request.user.user_type}")
            print(f"Request data: {request.data}")
            
            # Get the doctor ID from the request
            doctor_id = request.data.get('doctor')
            
            if not doctor_id:
                return Response(
                    {'error': 'Doctor ID is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Check if the user is a patient
            if request.user.user_type != 'patient':
                return Response(
                    {'error': 'Only patients can book consultations'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Find the doctor - check both DoctorProfile and User
            doctor_user = None
            
            # Try to find by DoctorProfile ID
            try:
                doctor_profile = DoctorProfile.objects.get(id=doctor_id)
                doctor_user = doctor_profile.user
                print(f"Found doctor via DoctorProfile ID {doctor_id}: {doctor_user.username}")
            except DoctorProfile.DoesNotExist:
                # Try to find by User ID
                try:
                    doctor_user = User.objects.get(id=doctor_id, user_type='doctor')
                    print(f"Found doctor via User ID {doctor_id}: {doctor_user.username}")
                except User.DoesNotExist:
                    # Show available doctors for debugging
                    available_doctors = User.objects.filter(user_type='doctor')
                    doctor_ids = [d.id for d in available_doctors]
                    print(f"Available doctor IDs: {doctor_ids}")
                    return Response(
                        {'error': f'Doctor not found. Available doctor IDs: {doctor_ids}'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
            
            # Check if doctor is available (if we have a profile)
            if hasattr(doctor_user, 'doctor_profile') and not doctor_user.doctor_profile.is_available:
                return Response(
                    {'error': 'Doctor is not available for consultations'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get consultation fee
            consultation_fee = request.data.get('consultation_fee', 0)
            if consultation_fee == 0 and hasattr(doctor_user, 'doctor_profile'):
                consultation_fee = doctor_user.doctor_profile.consultation_fee or 0
            
            # Prepare consultation data
            consultation_data = {
                'patient': request.user.id,
                'doctor': doctor_user.id,
                'title': request.data.get('title', ''),
                'description': request.data.get('description', ''),
                'burn_type': request.data.get('burn_type', ''),
                'burn_percentage': request.data.get('burn_percentage'),
                'burn_location': request.data.get('burn_location', ''),
                'urgency': request.data.get('urgency', 'medium'),
                'scheduled_date': request.data.get('scheduled_date'),
                'duration_minutes': request.data.get('duration_minutes', 30),
                'consultation_fee': consultation_fee,
                'status': 'pending',
            }
            
            print(f"Final consultation data: {consultation_data}")
            
            # Validate scheduled date
            if consultation_data['scheduled_date']:
                from datetime import datetime
                scheduled = datetime.fromisoformat(consultation_data['scheduled_date'].replace('Z', '+00:00'))
                if scheduled < datetime.now().astimezone():
                    return Response(
                        {'error': 'Scheduled date must be in the future'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
            
            serializer = self.get_serializer(data=consultation_data)
            if serializer.is_valid():
                consultation = serializer.save()
                print(f"✅ Consultation created with ID: {consultation.id}")
                
                # Create notification for doctor
                try:
                    from .tasks import create_notification_task
                    create_notification_task.delay(
                        doctor_user.id,
                        'New Consultation Request',
                        f'You have a new consultation request from {request.user.get_full_name()}',
                        'consultation',
                        f'/consultations/{consultation.id}'
                    )
                except Exception as e:
                    print(f"Error creating notification: {e}")
                
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            else:
                print(f"❌ Serializer errors: {serializer.errors}")
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
                
        except Exception as e:
            print(f"❌ Error creating consultation: {e}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['post'])
    def accept(self, request, pk=None):
        consultation = self.get_object()
        if request.user.user_type != 'doctor':
            return Response({
                'error': 'Only doctors can accept consultations'
            }, status=status.HTTP_403_FORBIDDEN)
        
        consultation.status = 'accepted'
        consultation.save()
        
        create_notification_task.delay(
            consultation.patient.id,
            'Consultation Accepted',
            f'Your consultation with Dr. {consultation.doctor.get_full_name()} has been accepted.',
            'consultation',
            f'/consultations/{consultation.id}'
        )
        
        return Response(ConsultationSerializer(consultation).data)
    
    @action(detail=True, methods=['post'])
    def start(self, request, pk=None):
        consultation = self.get_object()
        if request.user not in [consultation.patient, consultation.doctor]:
            return Response({
                'error': 'You are not authorized to start this consultation'
            }, status=status.HTTP_403_FORBIDDEN)
        
        consultation.status = 'in_progress'
        consultation.save()
        
        return Response(ConsultationSerializer(consultation).data)
    
    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        consultation = self.get_object()
        consultation.status = 'completed'
        consultation.doctor_notes = request.data.get('notes', '')
        consultation.save()
        
        create_notification_task.delay(
            consultation.patient.id,
            'Consultation Completed',
            f'Your consultation with Dr. {consultation.doctor.get_full_name()} has been completed.',
            'consultation',
            f'/consultations/{consultation.id}'
        )
        
        return Response(ConsultationSerializer(consultation).data)
    
    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        consultation = self.get_object()
        consultation.status = 'cancelled'
        consultation.save()
        
        return Response(ConsultationSerializer(consultation).data)
    
    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        consultation = self.get_object()
        messages = ConsultationMessage.objects.filter(consultation=consultation)
        serializer = ConsultationMessageSerializer(messages, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def add_prescription(self, request, pk=None):
        consultation = self.get_object()
        if request.user.user_type != 'doctor':
            return Response({
                'error': 'Only doctors can add prescriptions'
            }, status=status.HTTP_403_FORBIDDEN)
        
        prescription = request.data.get('prescription')
        if prescription:
            consultation.prescription = prescription
            consultation.save()
            
            create_notification_task.delay(
                consultation.patient.id,
                'New Prescription',
                f'Dr. {consultation.doctor.get_full_name()} has added a new prescription.',
                'consultation',
                f'/consultations/{consultation.id}'
            )
        
        return Response(ConsultationSerializer(consultation).data)
    
    @action(detail=True, methods=['post'])
    def start_video(self, request, pk=None):
        """Start a video call for a consultation"""
        consultation = self.get_object()
        
        # Check if user is part of the consultation
        if request.user not in [consultation.patient, consultation.doctor] and request.user.user_type != 'admin':
            return Response(
                {'error': 'You are not authorized to start this video call'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if consultation is in a valid state
        if consultation.status not in ['accepted', 'in_progress']:
            return Response(
                {'error': f'Consultation is {consultation.status}. Cannot start video call.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Generate a unique room name
        room_name = f"call_{consultation.id}_{uuid.uuid4().hex[:8]}"
        
        # Get Agora settings
        app_id = settings.AGORA_APP_ID
        app_certificate = settings.AGORA_APP_CERTIFICATE
        
        # Generate a dynamic token. This is required because the Agora
        # project has an App Certificate configured, which forces every
        # client to join with a token (a "static key" / App-ID-only join
        # will be rejected with CAN_NOT_GET_GATEWAY_SERVER).
        expiration_time_in_seconds = 3600  # token valid for 1 hour
        current_timestamp = int(time.time())
        privilege_expired_ts = current_timestamp + expiration_time_in_seconds
        role = 1  # 1 = PUBLISHER (can send + receive), 2 = SUBSCRIBER (receive only)
        
        # NOTE: this uid MUST match the uid the frontend passes into
        # client.join(app_id, room_name, token, uid) — VideoCallPage.jsx
        # currently passes user?.id, so we build the token for that same id.
        token = RtcTokenBuilder.buildTokenWithUid(
            app_id,
            app_certificate,
            room_name,
            request.user.id,
            role,
            privilege_expired_ts
        )
        
        # Create or update video session
        video_session, created = VideoCallSession.objects.get_or_create(
            consultation=consultation,
            defaults={
                'room_name': room_name,
                'host': request.user,
                'status': 'scheduled',
            }
        )
        
        if not created:
            video_session.room_name = room_name
            video_session.host = request.user
            video_session.status = 'scheduled'
            video_session.save()
        
        # Add participants
        video_session.participants.add(consultation.patient, consultation.doctor)
        
        # Update consultation status
        consultation.status = 'in_progress'
        consultation.save()
        
        return Response({
            'room_name': room_name,
            'app_id': app_id,
            'token': token,
            'consultation_id': consultation.id,
        })



class ConsultationMessageViewSet(viewsets.ModelViewSet):
    queryset = ConsultationMessage.objects.all()
    serializer_class = ConsultationMessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        consultation_id = self.request.query_params.get('consultation')
        if consultation_id:
            try:
                consultation = Consultation.objects.get(id=consultation_id)
                if user in [consultation.patient, consultation.doctor] or user.user_type == 'admin':
                    return ConsultationMessage.objects.filter(consultation=consultation).order_by('created_at')
            except Consultation.DoesNotExist:
                return ConsultationMessage.objects.none()
        return ConsultationMessage.objects.none()
    
    def create(self, request, *args, **kwargs):
        try:
            print("=== CREATING MESSAGE ===")
            print(f"User: {request.user.username}")
            print(f"Request data: {request.data}")
            
            consultation_id = request.data.get('consultation')
            if not consultation_id:
                return Response(
                    {'error': 'consultation is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Check if consultation exists
            try:
                consultation = Consultation.objects.get(id=consultation_id)
            except Consultation.DoesNotExist:
                return Response(
                    {'error': 'Consultation not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Check if user is part of the consultation
            if request.user not in [consultation.patient, consultation.doctor] and request.user.user_type != 'admin':
                return Response(
                    {'error': 'You are not part of this consultation'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Get message data
            message_text = request.data.get('message', '')
            if not message_text or not message_text.strip():
                return Response(
                    {'error': 'Message cannot be empty'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Create message
            msg = ConsultationMessage.objects.create(
                consultation=consultation,
                sender=request.user,
                message=message_text,
                message_type=request.data.get('message_type', 'text'),
                attachments=request.data.get('attachments', []),
            )
            
            print(f"✅ Message created: {msg.id}")
            
            # TEMPORARILY DISABLE WebSocket and notification to test
            # try:
            #     # Determine recipient
            #     if request.user == consultation.patient:
            #         recipient = consultation.doctor
            #     else:
            #         recipient = consultation.patient
            #     
            #     # Create notification for recipient
            #     from .tasks import create_notification_task
            #     create_notification_task.delay(
            #         recipient.id,
            #         'New Message',
            #         f'You have a new message from {request.user.get_full_name()}',
            #         'message',
            #         f'/consultations/{consultation_id}'
            #     )
            # except Exception as e:
            #     print(f"Error creating notification: {e}")
            
            # Send real-time message via WebSocket (disabled for testing)
            # try:
            #     from .utils import send_websocket_message
            #     send_websocket_message(
            #         consultation_id,
            #         'new_message',
            #         ConsultationMessageSerializer(msg).data
            #     )
            # except Exception as e:
            #     print(f"Error sending websocket message: {e}")
            
            serializer = self.get_serializer(msg)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            print(f"❌ Error creating message: {e}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )




class MedicalDocumentViewSet(viewsets.ModelViewSet):
    queryset = MedicalDocument.objects.all()
    serializer_class = MedicalDocumentSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        try:
            if user.user_type == 'admin':
                return MedicalDocument.objects.all().order_by('-upload_date')
            elif user.user_type == 'doctor':
                # Get documents where doctor is the current user
                return MedicalDocument.objects.filter(
                    Q(doctor=user) | Q(is_shared_with_doctor=True)
                ).distinct().order_by('-upload_date')
            else:  # patient
                return MedicalDocument.objects.filter(patient=user).order_by('-upload_date')
        except Exception as e:
            print(f"Error in get_queryset: {e}")
            return MedicalDocument.objects.none()
    
    def list(self, request, *args, **kwargs):
        try:
            queryset = self.get_queryset()
            print(f"Found {queryset.count()} documents")
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            print(f"Error listing documents: {e}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def create(self, request, *args, **kwargs):
        try:
            print("=== CREATING DOCUMENT ===")
            print(f"User: {request.user.username}")
            print(f"FILES: {request.FILES}")
            print(f"POST data: {request.POST}")
            
            file = request.FILES.get('file')
            if not file:
                return Response(
                    {'error': 'No file provided'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get patient ID
            patient_id = None
            if request.user.user_type == 'patient':
                patient_id = request.user.id
            else:  # doctor
                patient_id = request.data.get('patient')
                if not patient_id:
                    return Response(
                        {'error': 'Doctor must specify a patient ID'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
            
            # Create document
            document = MedicalDocument.objects.create(
                patient_id=patient_id,
                doctor=request.user if request.user.user_type == 'doctor' else None,
                document_type=request.data.get('document_type', 'other'),
                title=request.data.get('title', file.name),
                description=request.data.get('description', ''),
                file=file,
                file_size=file.size,
            )
            
            print(f"Document created: {document.id}")
            
            serializer = self.get_serializer(document)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            print(f"Error creating document: {e}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class MedicalRecordViewSet(viewsets.ModelViewSet):
    queryset = MedicalRecord.objects.all()
    serializer_class = MedicalRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.user_type == 'admin':
            return MedicalRecord.objects.all()
        elif user.user_type == 'doctor':
            return MedicalRecord.objects.filter(doctor=user)
        else:
            return MedicalRecord.objects.filter(patient=user)
    
    def perform_create(self, serializer):
        serializer.save(doctor=self.request.user)

class AppointmentViewSet(viewsets.ModelViewSet):
    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.user_type == 'admin':
            return Appointment.objects.all()
        elif user.user_type == 'doctor':
            return Appointment.objects.filter(doctor=user)
        else:
            return Appointment.objects.filter(patient=user)
    
    @action(detail=True, methods=['post'])
    def start_video(self, request, pk=None):
        appointment = self.get_object()
        room_name = f"call_{appointment.id}_{timezone.now().timestamp()}"
        
        app_id = settings.AGORA_APP_ID
        app_certificate = settings.AGORA_APP_CERTIFICATE
        
        expiration_time_in_seconds = 3600
        current_timestamp = int(time.time())
        privilege_expired_ts = current_timestamp + expiration_time_in_seconds
        role = 1  # PUBLISHER
        
        token = RtcTokenBuilder.buildTokenWithUid(
            app_id,
            app_certificate,
            room_name,
            request.user.id,
            role,
            privilege_expired_ts
        )
        
        video_session = VideoCallSession.objects.create(
            consultation=appointment.consultation,
            room_name=room_name,
            host=request.user,
            status='scheduled'
        )
        video_session.participants.add(appointment.patient, appointment.doctor)
        
        return Response({
            'room_name': room_name,
            'app_id': app_id,
            'token': token,
        })

class BurnAssessmentViewSet(viewsets.ModelViewSet):
    queryset = BurnAssessment.objects.all()
    serializer_class = BurnAssessmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.user_type == 'admin':
            return BurnAssessment.objects.all()
        elif user.user_type == 'doctor':
            return BurnAssessment.objects.filter(doctor=user)
        else:
            return BurnAssessment.objects.filter(patient=user)
    
    def perform_create(self, serializer):
        serializer.save(doctor=self.request.user)
        
        if serializer.instance.emergency_level == 'critical':
            create_emergency_alert_task.delay(serializer.instance.id)

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)
    
    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'all marked as read'})
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.read_at = timezone.now()
        notification.save()
        return Response(NotificationSerializer(notification).data)

class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.user_type == 'admin':
            return Payment.objects.all()
        return Payment.objects.filter(user=user)
    
    @action(detail=False, methods=['post'])
    def create_payment_intent(self, request):
        consultation_id = request.data.get('consultation_id')
        consultation = get_object_or_404(Consultation, id=consultation_id)
        
        payment_intent = create_stripe_payment_intent(
            consultation.consultation_fee,
            consultation.id
        )
        
        return Response({
            'client_secret': payment_intent.client_secret,
            'payment_id': payment_intent.id
        })
    
    @action(detail=False, methods=['post'])
    def webhook(self, request):
        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
        
        try:
            event = stripe.Webhook.construct_event(
                payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
            )
        except ValueError:
            return Response(status=status.HTTP_400_BAD_REQUEST)
        except stripe.error.SignatureVerificationError:
            return Response(status=status.HTTP_400_BAD_REQUEST)
        
        if event['type'] == 'payment_intent.succeeded':
            payment_intent = event['data']['object']
            handle_successful_payment_task.delay(payment_intent.id)
        
        return Response(status=status.HTTP_200_OK)

class DashboardViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        user = request.user
        
        try:
            # Initialize default stats
            stats_data = {
                'total_consultations': 0,
                'active_consultations': 0,
                'pending_consultations': 0,
                'completed_consultations': 0,
                'total_doctors': 0,
                'total_patients': 0,
                'total_documents': 0,
                'total_revenue': '0.00',
                'recent_activities': []
            }
            
            if user.user_type == 'admin':
                stats_data['total_consultations'] = Consultation.objects.count()
                stats_data['active_consultations'] = Consultation.objects.filter(status__in=['accepted', 'in_progress']).count()
                stats_data['pending_consultations'] = Consultation.objects.filter(status='pending').count()
                stats_data['completed_consultations'] = Consultation.objects.filter(status='completed').count()
                stats_data['total_doctors'] = User.objects.filter(user_type='doctor').count()
                stats_data['total_patients'] = User.objects.filter(user_type='patient').count()
                stats_data['total_documents'] = MedicalDocument.objects.count()
                
                revenue = Payment.objects.filter(payment_status='completed').aggregate(Sum('amount'))['amount__sum']
                stats_data['total_revenue'] = str(revenue) if revenue else '0.00'
                
                # Recent activities
                recent_activities = []
                recent_consultations = Consultation.objects.order_by('-created_at')[:5]
                for c in recent_consultations:
                    recent_activities.append({
                        'type': 'consultation',
                        'message': f'New consultation from {c.patient.get_full_name() or c.patient.username}',
                        'timestamp': c.created_at.isoformat(),
                        'data': ConsultationSerializer(c).data
                    })
                stats_data['recent_activities'] = recent_activities
                
            elif user.user_type == 'doctor':
                stats_data['total_consultations'] = Consultation.objects.filter(doctor=user).count()
                stats_data['active_consultations'] = Consultation.objects.filter(doctor=user, status__in=['accepted', 'in_progress']).count()
                stats_data['pending_consultations'] = Consultation.objects.filter(doctor=user, status='pending').count()
                stats_data['completed_consultations'] = Consultation.objects.filter(doctor=user, status='completed').count()
                stats_data['total_patients'] = User.objects.filter(consultations_as_doctor__doctor=user).distinct().count()
                stats_data['total_documents'] = MedicalDocument.objects.filter(doctor=user).count()
                
                revenue = Payment.objects.filter(
                    consultation__doctor=user,
                    payment_status='completed'
                ).aggregate(Sum('amount'))['amount__sum']
                stats_data['total_revenue'] = str(revenue) if revenue else '0.00'
                
                recent_activities = []
                recent_consultations = Consultation.objects.filter(doctor=user).order_by('-created_at')[:5]
                for c in recent_consultations:
                    recent_activities.append({
                        'type': 'consultation',
                        'message': f'Consultation with {c.patient.get_full_name() or c.patient.username}',
                        'timestamp': c.created_at.isoformat(),
                        'data': ConsultationSerializer(c).data
                    })
                stats_data['recent_activities'] = recent_activities
                
            else:  # patient
                stats_data['total_consultations'] = Consultation.objects.filter(patient=user).count()
                stats_data['active_consultations'] = Consultation.objects.filter(patient=user, status__in=['accepted', 'in_progress']).count()
                stats_data['pending_consultations'] = Consultation.objects.filter(patient=user, status='pending').count()
                stats_data['completed_consultations'] = Consultation.objects.filter(patient=user, status='completed').count()
                stats_data['total_doctors'] = DoctorProfile.objects.filter(is_available=True).count()
                stats_data['total_documents'] = MedicalDocument.objects.filter(patient=user).count()
                
                revenue = Payment.objects.filter(
                    user=user,
                    payment_status='completed'
                ).aggregate(Sum('amount'))['amount__sum']
                stats_data['total_revenue'] = str(revenue) if revenue else '0.00'
                
                recent_activities = []
                recent_consultations = Consultation.objects.filter(patient=user).order_by('-created_at')[:5]
                for c in recent_consultations:
                    recent_activities.append({
                        'type': 'consultation',
                        'message': f'Consultation with Dr. {c.doctor.get_full_name() or c.doctor.username}',
                        'timestamp': c.created_at.isoformat(),
                        'data': ConsultationSerializer(c).data
                    })
                stats_data['recent_activities'] = recent_activities
            
            return Response(stats_data)
            
        except Exception as e:
            print(f"Error in dashboard stats: {e}")
            import traceback
            traceback.print_exc()
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class EmergencyAlertViewSet(viewsets.ModelViewSet):
    queryset = EmergencyAlert.objects.all()
    serializer_class = EmergencyAlertSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.user_type == 'admin':
            return EmergencyAlert.objects.all()
        elif user.user_type == 'doctor':
            return EmergencyAlert.objects.filter(assigned_doctor=user)
        else:
            return EmergencyAlert.objects.filter(patient=user)
    
    def perform_create(self, serializer):
        alert = serializer.save(patient=self.request.user)
        
        available_doctors = User.objects.filter(
            user_type='doctor',
            doctor_profile__is_available=True
        )
        
        for doctor in available_doctors:
            create_notification_task.delay(
                doctor.id,
                'Emergency Alert',
                f'Emergency case from {self.request.user.get_full_name()} - {alert.burn_severity}',
                'consultation',
                f'/emergency/{alert.id}'
            )
    
    @action(detail=True, methods=['post'])
    def assign_doctor(self, request, pk=None):
        alert = self.get_object()
        doctor_id = request.data.get('doctor_id')
        doctor = get_object_or_404(User, id=doctor_id, user_type='doctor')
        
        alert.assigned_doctor = doctor
        alert.status = 'dispatched'
        alert.save()
        
        create_notification_task.delay(
            doctor.id,
            'Emergency Assignment',
            f'You have been assigned to an emergency case from {alert.patient.get_full_name()}',
            'consultation',
            f'/emergency/{alert.id}'
        )
        
        return Response(EmergencyAlertSerializer(alert).data)
    
    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        alert = self.get_object()
        alert.status = 'resolved'
        alert.resolved_at = timezone.now()
        alert.response_time = alert.resolved_at - alert.created_at
        alert.save()
        
        return Response(EmergencyAlertSerializer(alert).data)