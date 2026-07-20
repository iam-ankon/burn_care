import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'burn_care.settings')
django.setup()

from api.models import Consultation
from django.contrib.auth import get_user_model
from datetime import datetime, timedelta

User = get_user_model()

# Get users
patient = User.objects.get(username='dipto')
doctor = User.objects.get(username='iam_ankon')

print(f"Patient: {patient.username} (ID: {patient.id})")
print(f"Doctor: {doctor.username} (ID: {doctor.id})")

# Check existing consultations
consultations = Consultation.objects.filter(patient=patient, doctor=doctor)

if consultations.exists():
    for c in consultations:
        print(f"Consultation {c.id}: Status = {c.status}")
        # Update to accepted if needed
        if c.status != 'accepted' and c.status != 'in_progress':
            c.status = 'accepted'
            c.save()
            print(f"✅ Updated consultation {c.id} to 'accepted'")
else:
    # Create new consultation
    c = Consultation.objects.create(
        patient=patient,
        doctor=doctor,
        title='Test Video Call',
        description='Testing video call functionality',
        status='accepted',
        scheduled_date=datetime.now() + timedelta(hours=1),
        duration_minutes=30,
        consultation_fee=75.00,
        urgency='medium'
    )
    print(f"✅ Created consultation {c.id} with status 'accepted'")

# Show final status
print("\n📋 Final consultation status:")
consultations = Consultation.objects.filter(patient=patient, doctor=doctor)
for c in consultations:
    print(f"  Consultation {c.id}: Status = {c.status}")
