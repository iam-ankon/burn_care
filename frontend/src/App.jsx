import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import DoctorsPage from './pages/DoctorsPage'
import ConsultationPage from './pages/ConsultationPage'
import NewConsultationPage from './pages/NewConsultationPage'
import VideoCallPage from './pages/VideoCallPage'
import DocumentsPage from './pages/DocumentsPage'
import ProfilePage from './pages/ProfilePage'
import AppointmentPage from './pages/AppointmentPage'
import MedicalRecordsPage from './pages/MedicalRecordsPage'
import PatientsPage from './pages/PatientsPage'
import AdminDashboard from './pages/admin/AdminDashboard'

const PrivateRoute = ({ children, requiredRole }) => {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  if (requiredRole && user.user_type !== requiredRole) {
    return <Navigate to="/dashboard" />
  }

  return children
}

function AppContent() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<Navigate to="/login" />} />

      {/* Video Call - OUTSIDE Layout (Full Screen) */}
      <Route path="/video-call/:roomId" element={
        <PrivateRoute>
          <VideoCallPage />
        </PrivateRoute>
      } />

      {/* All Other Routes - INSIDE Layout */}
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
        <Route path="/doctors" element={<PrivateRoute><DoctorsPage /></PrivateRoute>} />
        <Route path="/consultations" element={<PrivateRoute><ConsultationPage /></PrivateRoute>} />
        <Route path="/consultations/new" element={<PrivateRoute><NewConsultationPage /></PrivateRoute>} />
        <Route path="/patients" element={<PrivateRoute requiredRole="doctor"><PatientsPage /></PrivateRoute>} />
        <Route path="/documents" element={<PrivateRoute><DocumentsPage /></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
        <Route path="/appointments" element={<PrivateRoute><AppointmentPage /></PrivateRoute>} />
        <Route path="/medical-records" element={<PrivateRoute><MedicalRecordsPage /></PrivateRoute>} />
        <Route path="/admin/*" element={<PrivateRoute requiredRole="admin"><AdminDashboard /></PrivateRoute>} />
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App