from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import *

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='users')
router.register(r'doctors', DoctorViewSet, basename='doctors')
router.register(r'consultations', ConsultationViewSet, basename='consultations')
router.register(r'messages', ConsultationMessageViewSet, basename='messages')
router.register(r'documents', MedicalDocumentViewSet, basename='documents')
router.register(r'records', MedicalRecordViewSet, basename='records')
router.register(r'appointments', AppointmentViewSet, basename='appointments')
router.register(r'assessments', BurnAssessmentViewSet, basename='assessments')
router.register(r'notifications', NotificationViewSet, basename='notifications')
router.register(r'payments', PaymentViewSet, basename='payments')
router.register(r'dashboard', DashboardViewSet, basename='dashboard')
router.register(r'emergency', EmergencyAlertViewSet, basename='emergency')

urlpatterns = [
    path('', include(router.urls)),
    # Add explicit URL for start_video
    path('consultations/<int:pk>/start_video/', ConsultationViewSet.as_view({'post': 'start_video'}), name='consultation-start-video'),
]