import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import DatePicker from 'react-datepicker'
import "react-datepicker/dist/react-datepicker.css"
import {
  CalendarIcon,
  ClockIcon,
  VideoCameraIcon,
  MapPinIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlusIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function AppointmentPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [showBooking, setShowBooking] = useState(false)
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedDoctor, setSelectedDoctor] = useState('')
  const [duration, setDuration] = useState(30)
  const [notes, setNotes] = useState('')
  
  const { data: appointments, isLoading, error } = useQuery({
    queryKey: ['appointments'],
    queryFn: async () => {
      try {
        const response = await api.get('/appointments/')
        // Ensure we always return an array
        return Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error fetching appointments:', error)
        return []
      }
    },
    retry: 1,
  })
  
  const { data: doctors } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      try {
        const response = await api.get('/doctors/')
        return Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error fetching doctors:', error)
        return []
      }
    },
  })
  
  const bookAppointmentMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/appointments/', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['appointments'])
      setShowBooking(false)
      toast.success('Appointment booked successfully')
    },
    onError: () => {
      toast.error('Failed to book appointment')
    },
  })
  
  const handleBook = (e) => {
    e.preventDefault()
    if (!selectedDate || !selectedDoctor) {
      toast.error('Please select a doctor and date')
      return
    }
    
    bookAppointmentMutation.mutate({
      doctor: selectedDoctor,
      appointment_date: selectedDate.toISOString(),
      duration_minutes: duration,
      notes: notes,
    })
  }
  
  const getStatusColor = (status) => {
    const colors = {
      scheduled: 'bg-blue-100 text-blue-700',
      confirmed: 'bg-green-100 text-green-700',
      in_progress: 'bg-purple-100 text-purple-700',
      completed: 'bg-gray-100 text-gray-700',
      cancelled: 'bg-red-100 text-red-700',
      no_show: 'bg-yellow-100 text-yellow-700',
    }
    return colors[status] || 'bg-gray-100 text-gray-700'
  }
  
  // Safely get appointments array
  const appointmentsList = Array.isArray(appointments) ? appointments : []
  
  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Error loading appointments. Please try again.</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-gray-500">Schedule and manage your appointments</p>
        </div>
        {user?.user_type === 'patient' && (
          <button
            onClick={() => setShowBooking(!showBooking)}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 flex items-center gap-2"
          >
            <PlusIcon className="w-5 h-5" />
            Book Appointment
          </button>
        )}
      </div>
      
      {/* Booking Form */}
      {showBooking && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Book New Appointment</h2>
          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Doctor
              </label>
              <select
                value={selectedDoctor}
                onChange={(e) => setSelectedDoctor(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Choose a doctor...</option>
                {Array.isArray(doctors) && doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.user?.first_name} {doctor.user?.last_name} - {doctor.specialization}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date & Time
              </label>
              <DatePicker
                selected={selectedDate}
                onChange={setSelectedDate}
                showTimeSelect
                minDate={new Date()}
                dateFormat="MMMM d, yyyy h:mm aa"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholderText="Select date and time"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (minutes)
              </label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Any additional information..."
              />
            </div>
            
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={bookAppointmentMutation.isLoading}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 disabled:opacity-50"
              >
                {bookAppointmentMutation.isLoading ? 'Booking...' : 'Book Appointment'}
              </button>
              <button
                type="button"
                onClick={() => setShowBooking(false)}
                className="px-6 py-2.5 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      
      {/* Appointments List */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 shadow-sm animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-3 bg-gray-200 rounded w-1/2 mt-2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {appointmentsList.length > 0 ? (
            appointmentsList.map((appointment) => (
              <div key={appointment.id} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-gray-900">
                        {user?.user_type === 'patient'
                          ? `Dr. ${appointment.doctor_name}`
                          : appointment.patient_name}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                        {appointment.status}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="w-4 h-4" />
                        {new Date(appointment.appointment_date).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <ClockIcon className="w-4 h-4" />
                        {new Date(appointment.appointment_date).toLocaleTimeString()}
                      </span>
                      <span className="flex items-center gap-1">
                        {appointment.duration_minutes} minutes
                      </span>
                    </div>
                    
                    {appointment.is_video && (
                      <span className="flex items-center gap-1 text-blue-600 text-sm">
                        <VideoCameraIcon className="w-4 h-4" />
                        Video Consultation
                      </span>
                    )}
                    
                    {appointment.notes && (
                      <p className="text-sm text-gray-600 mt-2">{appointment.notes}</p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {appointment.status === 'scheduled' && user?.user_type === 'patient' && (
                      <button
                        onClick={() => {
                          if (confirm('Are you sure you want to cancel this appointment?')) {
                            // Cancel appointment logic
                          }
                        }}
                        className="px-4 py-2 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-50 transition-all"
                      >
                        Cancel
                      </button>
                    )}
                    {appointment.status === 'confirmed' && appointment.is_video && (
                      <button
                        onClick={() => window.location.href = `/video-call/${appointment.id}`}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-all flex items-center gap-2"
                      >
                        <VideoCameraIcon className="w-4 h-4" />
                        Join Call
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <CalendarIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No appointments found</p>
              <p className="text-sm text-gray-400 mt-1">Book your first appointment today</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}