🔥 BurnCare Platform - World-Class Burn Care Consultation System
<div align="center"> <img src="https://img.shields.io/badge/React-18.2.0-61DAFB?style=for-the-badge&logo=react" alt="React"> <img src="https://img.shields.io/badge/Django-4.2.7-092E20?style=for-the-badge&logo=django" alt="Django"> <img src="https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql" alt="PostgreSQL"> <img src="https://img.shields.io/badge/Redis-7.0-DC382D?style=for-the-badge&logo=redis" alt="Redis"> <img src="https://img.shields.io/badge/Tailwind_CSS-3.3.6-06B6D4?style=for-the-badge&logo=tailwindcss" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Docker-24.0.0-2496ED?style=for-the-badge&logo=docker" alt="Docker"> <img src="https://img.shields.io/badge/Celery-5.3.4-37814A?style=for-the-badge&logo=celery" alt="Celery"> <img src="https://img.shields.io/badge/WebSocket-4.0.0-010101?style=for-the-badge&logo=socket.io" alt="WebSocket"> </div>
📋 Table of Contents
Overview

Key Features

Technology Stack

Architecture

Installation Guide

Quick Start

API Documentation

Database Schema

Testing

Deployment

Security

Contributing

License

Support

📖 Overview
BurnCare Platform is a comprehensive, HIPAA-compliant telemedicine platform designed specifically for burn care management. It connects burn patients with specialized doctors worldwide, enabling seamless consultations, document sharing, video calls, and medical record management.

🎯 Mission
To provide accessible, high-quality burn care consultation to patients globally through cutting-edge technology and a network of expert burn care specialists.

🌟 Why BurnCare?
24/7 Access - Connect with specialists anytime, anywhere

Expert Network - Access to world-class burn care specialists

Secure Platform - HIPAA-compliant with enterprise-grade security

AI-Powered - Smart assessments and recommendations

Multilingual - Available in multiple languages

Global Reach - Serving patients worldwide

✨ Key Features
🔹 For Patients
Secure Registration & Authentication - JWT-based secure login with email verification

Smart Dashboard - Overview of consultations, appointments, and health metrics

Doctor Discovery - Find and filter specialists by expertise, availability, and ratings

Real-time Consultations - Instant messaging with doctors via WebSocket

Video Consultations - High-quality video calls with screen sharing (Agora powered)

Document Management - Upload, store, and share medical documents (PDF, DICOM, images)

Medical Records - Complete medical history management

Burn Assessment - Submit detailed burn assessments with photos

Appointment Scheduling - Book and manage appointments

Emergency Alerts - Critical case notification system

Payment Processing - Secure Stripe integration

Notifications - Real-time updates and reminders

🔹 For Doctors
Patient Management - Complete patient profiles and history

Consultation Dashboard - Manage all consultation requests

Virtual Consultations - Video call with patients

Prescription Management - Issue digital prescriptions

Medical Records Access - View and update patient records

Availability Management - Set working hours and availability

Document Review - Access and review patient documents

Burn Assessment Tools - Evaluate and document burn severity

Revenue Tracking - Monitor earnings and payments

Review Management - View and respond to patient reviews

🔹 For Admin
Platform Analytics - Real-time metrics and reporting

User Management - Manage patients, doctors, and admins

Consultation Oversight - Monitor all consultations

System Configuration - Configure platform settings

Security Monitoring - Track system access and security

Content Management - Manage platform content and resources

Payment Management - Monitor and manage all transactions

Emergency Management - Oversee emergency cases

🛠️ Technology Stack
Frontend
Technology	Version	Purpose
React	18.2.0	UI Framework
Vite	4.5.0	Build Tool
Tailwind CSS	3.3.6	Styling
React Router DOM	6.20.0	Routing
React Query	5.8.4	Data Fetching
Axios	1.6.2	HTTP Client
Framer Motion	10.16.6	Animations
React Hook Form	7.48.2	Form Management
Socket.io Client	4.5.4	Real-time Communication
Headless UI	1.7.17	Accessible Components
Heroicons	2.0.18	Icons
Agora RTC SDK	4.17.0	Video Calling
Stripe JS	2.1.10	Payment Processing
Backend
Technology	Version	Purpose
Django	4.2.7	Web Framework
Django REST Framework	3.14.0	API Framework
PostgreSQL	15	Primary Database
Redis	Latest	Caching & Sessions
Channels	4.0.0	WebSocket Support
JWT	5.3.0	Authentication
Celery	5.3.4	Task Queue
Django CKEditor	6.7.1	Rich Text Editing
DRF YASG	1.21.7	API Documentation
Stripe	6.8.0	Payment Processing
Twilio	8.8.0	SMS Notifications
Agora	1.0.0	Video Calling
DevOps & Infrastructure
Technology	Purpose
Docker	Containerization
Docker Compose	Multi-container Orchestration
Nginx	Web Server & Reverse Proxy
GitHub Actions	CI/CD
AWS S3	File Storage
CloudFront	CDN
Route 53	DNS Management
Sentry	Error Tracking
🏗️ Architecture
text
┌─────────────────────────────────────────────────────────────────────────┐
│                         Frontend (React + Vite)                        │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────────────┐  │
│  │   Patient UI    │  │   Doctor UI     │  │      Admin UI          │  │
│  │  Dashboard      │  │  Dashboard      │  │    Dashboard           │  │
│  │  Consultation   │  │  Patient Mgmt   │  │    User Mgmt           │  │
│  │  Documents      │  │  Video Call     │  │    Analytics           │  │
│  │  Appointments   │  │  Prescriptions  │  │    Settings            │  │
│  └─────────────────┘  └─────────────────┘  └────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │              React Query + Axios + Socket.io                    │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │      REST API / WebSocket    │
                    └──────────────┬──────────────┘
                                   │
┌─────────────────────────────────────────────────────────────────────────┐
│                         Backend (Django)                               │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────────────┐  │
│  │   Auth Service  │  │   API Gateway   │  │   WebSocket Service    │  │
│  │   JWT Tokens    │  │   DRF Views     │  │   Channels Consumers   │  │
│  │   Email Verify  │  │   Serializers   │  │   Real-time Updates    │  │
│  └─────────────────┘  └─────────────────┘  └────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │              Business Logic Layer                                │  │
│  │  - Consultation Management  - Payment Processing                │  │
│  │  - Document Handling        - Notification System              │  │
│  │  - Video Call Integration   - Email/SMS Services               │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │              Data Access Layer (Django ORM)                     │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Database & Cache Layer                            │
│  ┌─────────────────────┐  ┌────────────────────────────────────────┐  │
│  │    PostgreSQL 15    │  │            Redis                      │  │
│  │    Primary DB       │  │      - Cache Layer                    │  │
│  │    - Users          │  │      - Session Store                  │  │
│  │    - Consultations  │  │      - WebSocket Broker               │  │
│  │    - Documents      │  │      - Celery Broker                  │  │
│  │    - Payments       │  │                                       │  │
│  └─────────────────────┘  └────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      External Services                                 │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌─────────────────────┐ │
│  │  Stripe   │  │  Twilio   │  │  Agora    │  │   AWS S3            │ │
│  │  Payments │  │  SMS      │  │  Video    │  │   File Storage      │ │
│  └───────────┘  └───────────┘  └───────────┘  └─────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────┘
🚀 Installation Guide
Prerequisites
Docker & Docker Compose (Recommended)

Node.js 18+

Python 3.11+

PostgreSQL 15+

Redis 7.0+

Method 1: Docker Installation (Recommended)
1. Clone the Repository
bash
git clone https://github.com/yourusername/burn-care-platform.git
cd burn-care-platform
2. Environment Setup
bash
# Copy environment files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Edit environment variables
vim backend/.env
vim frontend/.env
3. Build and Run with Docker Compose
bash
# Build and start all services
docker-compose up --build

# Or run in background
docker-compose up -d --build
4. Access the Application
Frontend: http://localhost:5173

Backend API: http://localhost:8000/api

API Documentation: http://localhost:8000/api/docs/

Admin Panel: http://localhost:8000/admin/

5. Create Superuser (Admin)
bash
docker-compose exec backend python manage.py createsuperuser
Method 2: Manual Installation
Backend Setup
bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run migrations
python manage.py makemigrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run development server
python manage.py runserver
Frontend Setup
bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run development server
npm run dev
Celery & Redis Setup (Optional for production)
bash
# Start Redis
redis-server

# Start Celery Worker
celery -A burn_care worker -l info

# Start Celery Beat (for scheduled tasks)
celery -A burn_care beat -l info
📊 Database Schema
Core Models
sql
-- User Management
User (
    id, username, email, password, user_type, 
    first_name, last_name, phone, profile_picture, 
    date_of_birth, address, bio, is_verified,
    email_verified, phone_verified, created_at
)

-- Doctor Profile
DoctorProfile (
    id, user_id, specialization, license_number, 
    hospital, hospital_address, years_of_experience,
    consultation_fee, available_days, is_available,
    rating, total_reviews, languages, certifications
)

-- Consultation
Consultation (
    id, patient_id, doctor_id, title, description,
    burn_type, burn_percentage, burn_location,
    status, urgency, scheduled_date, duration_minutes,
    consultation_fee, is_paid, payment_id,
    prescription, created_at, updated_at
)

-- Medical Document
MedicalDocument (
    id, patient_id, doctor_id, document_type,
    title, description, file, file_size,
    file_thumbnail, file_hash, upload_date,
    is_approved, is_shared_with_doctor
)

-- Medical Record
MedicalRecord (
    id, patient_id, doctor_id, consultation_id,
    diagnosis, treatment_plan, medications,
    allergies, notes, vitals, burn_assessment,
    follow_up_date, created_at, updated_at
)

-- Appointment
Appointment (
    id, patient_id, doctor_id, consultation_id,
    appointment_date, duration_minutes, status,
    is_video, video_call_id, reminder_sent
)

-- Payment
Payment (
    id, user_id, consultation_id, amount,
    currency, payment_method, payment_status,
    transaction_id, payment_gateway, created_at
)

-- Notification
Notification (
    id, user_id, title, message, type,
    is_read, link, created_at
)
Entity Relationship Diagram
text
User ────┬─── DoctorProfile
         │
         ├─── Consultation ────┬─── ConsultationMessage
         │                     ├─── MedicalRecord
         │                     ├─── VideoCallSession
         │                     └─── Payment
         │
         ├─── MedicalDocument
         ├─── Appointment
         ├─── BurnAssessment
         ├─── Notification
         └─── Review
🔐 Security Features
Authentication & Authorization
JWT Tokens - Stateless authentication with refresh tokens

Role-Based Access Control - Patient, Doctor, Admin roles

Email Verification - Required for account activation

Password Hashing - Django's PBKDF2 hashing

Session Management - Secure session handling with Redis

Data Security
HTTPS Enforcement - TLS 1.3 in production

CORS Configuration - Whitelisted origins only

SQL Injection Prevention - Django ORM with parameterized queries

XSS Protection - Content Security Policy headers

CSRF Protection - Django's built-in CSRF middleware

File Upload Validation - Type, size, and content validation

Input Sanitization - Django form validation

Compliance
HIPAA Compliance - Patient data encryption

GDPR Ready - Data privacy features

Data Encryption - AES-256 for sensitive data

Audit Logging - Complete system activity logs

Rate Limiting - Django Axes for brute force protection

Monitoring
Sentry Integration - Error tracking

System Logs - Comprehensive logging

Security Headers - X-Frame-Options, X-XSS-Protection

Session Security - Secure cookies, HTTP-only

📚 API Documentation
Authentication Endpoints
Method	Endpoint	Description
POST	/api/auth/register/	Register new user
POST	/api/auth/login/	Login user
POST	/api/auth/refresh/	Refresh JWT token
GET	/api/auth/verify-email/{token}/	Verify email
User Endpoints
Method	Endpoint	Description
GET	/api/users/me/	Get current user
PUT	/api/users/update_profile/	Update profile
POST	/api/users/change_password/	Change password
Doctor Endpoints
Method	Endpoint	Description
GET	/api/doctors/	List doctors
GET	/api/doctors/{id}/	Get doctor details
GET	/api/doctors/top_doctors/	Get top doctors
GET	/api/doctors/{id}/consultations/	Get doctor consultations
Consultation Endpoints
Method	Endpoint	Description
GET	/api/consultations/	List consultations
POST	/api/consultations/	Create consultation
GET	/api/consultations/{id}/	Get consultation
POST	/api/consultations/{id}/accept/	Accept consultation
POST	/api/consultations/{id}/start/	Start consultation
POST	/api/consultations/{id}/complete/	Complete consultation
POST	/api/consultations/{id}/cancel/	Cancel consultation
GET	/api/consultations/{id}/messages/	Get messages
POST	/api/consultations/{id}/add_prescription/	Add prescription
Document Endpoints
Method	Endpoint	Description
GET	/api/documents/	List documents
POST	/api/documents/	Upload document
GET	/api/documents/{id}/	Get document
DELETE	/api/documents/{id}/	Delete document
Appointment Endpoints
Method	Endpoint	Description
GET	/api/appointments/	List appointments
POST	/api/appointments/	Create appointment
POST	/api/appointments/{id}/start_video/	Start video call
Payment Endpoints
Method	Endpoint	Description
GET	/api/payments/	List payments
POST	/api/payments/create_payment_intent/	Create payment
POST	/api/payments/webhook/	Stripe webhook
For complete API documentation, visit /api/docs/ when the server is running.

🧪 Testing
Backend Testing
bash
cd backend

# Run all tests
python manage.py test api/

# Run specific test file
python manage.py test api.tests.test_models

# Run with coverage
coverage run manage.py test api/
coverage report
Frontend Testing
bash
cd frontend

# Run tests
npm run test

# Run with coverage
npm run test:coverage

# Run linting
npm run lint
🚀 Deployment
Production Deployment Guide
1. Build Docker Images
bash
docker-compose -f docker-compose.prod.yml build
2. Deploy to Server
bash
# Using Docker Swarm
docker stack deploy -c docker-compose.prod.yml burncare

# Or using Kubernetes
kubectl apply -f k8s/
3. Nginx Configuration
nginx
server {
    listen 80;
    server_name burncare.example.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name burncare.example.com;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;

    location / {
        proxy_pass http://frontend:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /api {
        proxy_pass http://backend:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /ws {
        proxy_pass http://backend:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /media {
        alias /var/www/media;
    }

    location /static {
        alias /var/www/static;
    }
}
4. Environment Variables for Production
env
# Backend
DEBUG=False
SECRET_KEY=your-production-secret-key
DB_NAME=burn_care_db
DB_USER=postgres
DB_PASSWORD=secure-password
DB_HOST=postgres
DB_PORT=5432
REDIS_HOST=redis
REDIS_PORT=6379

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password

# Stripe
STRIPE_PUBLIC_KEY=pk_live_xxx
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# AWS S3
AWS_ACCESS_KEY_ID=AKIAxxx
AWS_SECRET_ACCESS_KEY=xxx
AWS_STORAGE_BUCKET_NAME=burncare-media-prod
AWS_S3_REGION_NAME=us-east-1

# Frontend
FRONTEND_URL=https://burncare.example.com
5. AWS Deployment (Alternative)
bash
# Build for production
npm run build  # Frontend
python manage.py collectstatic  # Backend

# Deploy to S3 and CloudFront
aws s3 sync frontend/dist/ s3://your-bucket/
aws cloudfront create-invalidation --distribution-id XXX --paths "/*"

# Deploy backend to Elastic Beanstalk
eb init burncare-api
eb create burncare-api-prod
eb deploy
🤝 Contributing
We welcome contributions! Please see our Contributing Guidelines.

Development Workflow
Fork the repository

Create a feature branch (git checkout -b feature/amazing-feature)

Commit your changes (git commit -m 'Add amazing feature')

Push to the branch (git push origin feature/amazing-feature)

Open a Pull Request

Code Style
Python: PEP 8 with Black formatting

JavaScript: ESLint + Prettier

CSS: Tailwind CSS conventions

Commit Messages: Conventional Commits

Testing Requirements
Write unit tests for new features

Ensure all tests pass before submitting PR

Maintain or improve test coverage

📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

🙏 Acknowledgments
Bangladesh Air Force - For incident data and inspiration

Milestone School & College - For providing incident information

Open Source Community - For all the amazing tools and libraries

Contributors - For making this project possible

📞 Contact & Support
Community
Website: https://burncare.example.com

Email: support@burncare.example.com

Twitter: @BurnCare

LinkedIn: BurnCare

Issues
Bug Reports: GitHub Issues

Feature Requests: GitHub Discussions

Security Issues: security@burncare.example.com

Enterprise Support
For enterprise deployments, custom features, and dedicated support:

Email: enterprise@burncare.example.com

Phone: +1-800-BURN-CARE

⭐ Star Us!
If you find this project helpful, please give it a star on GitHub!

https://img.shields.io/github/stars/yourusername/burn-care-platform?style=social

🕊️ In Memory
<div align="center"> <p><strong>In memory of the victims of the FT-7BGI aircraft crash at Milestone School & College</strong></p> <p><sub>We dedicate this platform to ensure better burn care for all</sub></p> <p><sub>🕊️ May their souls rest in peace</sub></p> </div>
📊 Project Status
https://img.shields.io/github/actions/workflow/status/yourusername/burn-care-platform/ci.yml
https://img.shields.io/codecov/c/github/yourusername/burn-care-platform
https://img.shields.io/github/v/release/yourusername/burn-care-platform
https://img.shields.io/github/downloads/yourusername/burn-care-platform/total
https://img.shields.io/github/contributors/yourusername/burn-care-platform

<div align="center"> <p>Made with ❤️ for burn care patients worldwide</p> <p> <sub>Version 1.0.0 | Last Updated: January 2024</sub> </p> </div>