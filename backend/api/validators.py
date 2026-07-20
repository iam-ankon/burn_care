import re
from django.core.exceptions import ValidationError
from django.core.validators import validate_email as django_validate_email

def validate_bangladesh_phone(value):
    """Validate Bangladesh phone numbers"""
    pattern = r'^(\+880|880|0)?1[3-9]\d{8}$'
    if not re.match(pattern, value):
        raise ValidationError('Invalid Bangladesh phone number format')

def validate_strong_password(value):
    """Validate strong password"""
    if len(value) < 8:
        raise ValidationError('Password must be at least 8 characters long')
    if not re.search(r'[A-Z]', value):
        raise ValidationError('Password must contain at least one uppercase letter')
    if not re.search(r'[a-z]', value):
        raise ValidationError('Password must contain at least one lowercase letter')
    if not re.search(r'[0-9]', value):
        raise ValidationError('Password must contain at least one number')
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', value):
        raise ValidationError('Password must contain at least one special character')

def validate_medical_document(file):
    """Validate medical document file"""
    max_size = 50 * 1024 * 1024  # 50MB
    allowed_types = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'video/mp4']
    
    if file.size > max_size:
        raise ValidationError(f'File size must be less than {max_size / (1024 * 1024)}MB')
    
    if file.content_type not in allowed_types:
        raise ValidationError('File type not supported. Allowed types: PDF, JPEG, PNG, HEIC, MP4')

def validate_medical_document_extension(file):
    """Validate medical document file extension"""
    allowed_extensions = ['.pdf', '.jpg', '.jpeg', '.png', '.heic', '.dicom', '.dcm', '.mp4', '.mov']
    import os
    ext = os.path.splitext(file.name)[1].lower()
    if ext not in allowed_extensions:
        raise ValidationError('File extension not supported')