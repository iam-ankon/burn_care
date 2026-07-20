import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { CalendarIcon, ClockIcon, UserIcon, ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function NewConsultationPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  
  // Get doctor ID from URL params
  const searchParams = new URLSearchParams(location.search)
  const doctorId = searchParams.get('doctor')
  
  console.log('Doctor ID from URL:', doctorId)
  
  const [formData, setFormData] = useState({
    doctor: doctorId || '',
    title: '',
    description: '',
    burn_type: '',
    burn_percentage: '',
    burn_location: '',
    urgency: 'medium',
    scheduled_date: '',
    scheduled_time: '',
    duration_minutes: 30,
    consultation_fee: 0,
  })
  
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch doctors for the dropdown
  const { data: doctors, isLoading: doctorsLoading } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      try {
        const response = await api.get('/doctors/')
        console.log('All doctors:', response.data)
        return Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error fetching doctors:', error)
        return []
      }
    },
  })

  // Fetch selected doctor details
  const { data: selectedDoctor } = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn: async () => {
      if (!doctorId) return null
      try {
        console.log('Fetching doctor with ID:', doctorId)
        // Try to find the doctor in the list first
        if (doctors) {
          const found = doctors.find(d => d.id === parseInt(doctorId))
          if (found) {
            console.log('Doctor found in list:', found)
            return found
          }
        }
        // If not found, fetch directly
        const response = await api.get(`/doctors/${doctorId}/`)
        console.log('Doctor fetched directly:', response.data)
        return response.data
      } catch (error) {
        console.error('Error fetching doctor:', error)
        toast.error('Doctor not found. Please select a doctor from the list.')
        return null
      }
    },
    enabled: !!doctorId && doctors !== undefined,
  })

  // Set consultation fee when doctor is selected
  useEffect(() => {
    if (selectedDoctor) {
      console.log('Setting consultation fee from doctor:', selectedDoctor.consultation_fee)
      setFormData(prev => ({
        ...prev,
        consultation_fee: selectedDoctor.consultation_fee || 0,
      }))
    }
  }, [selectedDoctor])

const createConsultationMutation = useMutation({
  mutationFn: async (data) => {
    try {
      // Combine date and time
      const scheduledDateTime = new Date(`${data.scheduled_date}T${data.scheduled_time}:00`)
      
      const consultationData = {
        doctor: parseInt(data.doctor),
        title: data.title,
        description: data.description,
        burn_type: data.burn_type || '',
        burn_percentage: data.burn_percentage ? parseFloat(data.burn_percentage) : null,
        burn_location: data.burn_location || '',
        urgency: data.urgency || 'medium',
        scheduled_date: scheduledDateTime.toISOString(),
        duration_minutes: parseInt(data.duration_minutes) || 30,
        consultation_fee: parseFloat(data.consultation_fee) || 0,
      }
      
      console.log('Creating consultation with data:', consultationData)
      console.log('Doctor ID being sent:', consultationData.doctor)
      
      const response = await api.post('/consultations/', consultationData)
      return response.data
    } catch (error) {
      console.error('Error in mutation:', error)
      console.error('Error response:', error.response?.data)
      throw error
    }
  },
  onSuccess: (data) => {
    queryClient.invalidateQueries(['consultations'])
    toast.success('Consultation booked successfully!')
    navigate('/consultations')
  },
  onError: (error) => {
    console.error('Error creating consultation:', error)
    console.error('Error response:', error.response?.data)
    console.error('Error status:', error.response?.status)
    
    let errorMessage = 'Failed to book consultation'
    if (error.response?.data?.error) {
      errorMessage = error.response.data.error
    } else if (error.response?.data?.detail) {
      errorMessage = error.response.data.detail
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message
    }
    
    toast.error(errorMessage)
    setIsSubmitting(false)
  },
})

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (!formData.doctor) {
      toast.error('Please select a doctor')
      return
    }
    
    if (!formData.title.trim()) {
      toast.error('Please enter a title')
      return
    }
    
    if (!formData.description.trim()) {
      toast.error('Please enter a description')
      return
    }
    
    if (!formData.scheduled_date || !formData.scheduled_time) {
      toast.error('Please select a date and time')
      return
    }
    
    setIsSubmitting(true)
    createConsultationMutation.mutate(formData)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const getSpecializationLabel = (spec) => {
    const labels = {
      burn_surgeon: 'Burn Surgeon',
      plastic_surgeon: 'Plastic Surgeon',
      dermatologist: 'Dermatologist',
      wound_care: 'Wound Care Specialist',
      reconstructive: 'Reconstructive Surgeon',
      general: 'General Practitioner',
      pediatric_burn: 'Pediatric Burn Specialist',
      critical_care: 'Critical Care Specialist',
    }
    return labels[spec] || spec
  }

  // Check if user is a patient
  if (user?.user_type !== 'patient') {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 text-center">
          <h2 className="text-xl font-semibold text-yellow-800 mb-2">Access Restricted</h2>
          <p className="text-yellow-700">Only patients can book consultations.</p>
          <p className="text-sm text-yellow-600 mt-2">Please register as a patient to book consultations.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Book a Consultation</h1>
        <p className="text-gray-500">Connect with a burn care specialist</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Doctor Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Doctor <span className="text-red-500">*</span>
            </label>
            <select
              name="doctor"
              value={formData.doctor}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Choose a doctor...</option>
              {doctorsLoading ? (
                <option disabled>Loading doctors...</option>
              ) : (
                doctors?.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.user?.first_name} {doctor.user?.last_name} - {getSpecializationLabel(doctor.specialization)} (${doctor.consultation_fee})
                  </option>
                ))
              )}
            </select>
            {selectedDoctor && (
              <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700">
                  <strong>Selected:</strong> Dr. {selectedDoctor.user?.first_name} {selectedDoctor.user?.last_name}
                  <br />
                  <strong>Fee:</strong> ${selectedDoctor.consultation_fee}
                  <br />
                  <strong>Hospital:</strong> {selectedDoctor.hospital}
                </p>
              </div>
            )}
            {!selectedDoctor && doctorId && (
              <div className="mt-2 p-3 bg-red-50 rounded-lg">
                <p className="text-sm text-red-600">
                  ⚠️ Doctor not found. Please select a doctor from the dropdown above.
                </p>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Burn Consultation for Right Arm"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              placeholder="Describe your burn injury, how it happened, and any symptoms..."
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Burn Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Burn Type
              </label>
              <select
                name="burn_type"
                value={formData.burn_type}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select type...</option>
                <option value="thermal">Thermal Burn</option>
                <option value="chemical">Chemical Burn</option>
                <option value="electrical">Electrical Burn</option>
                <option value="radiation">Radiation Burn</option>
                <option value="friction">Friction Burn</option>
                <option value="cold">Cold Injury</option>
              </select>
            </div>

            {/* Burn Percentage */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Burn Percentage (%)
              </label>
              <input
                type="number"
                name="burn_percentage"
                value={formData.burn_percentage}
                onChange={handleChange}
                min="0"
                max="100"
                placeholder="e.g., 15"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Burn Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Burn Location
            </label>
            <input
              type="text"
              name="burn_location"
              value={formData.burn_location}
              onChange={handleChange}
              placeholder="e.g., Right arm, chest, face"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Urgency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Urgency Level
              </label>
              <select
                name="urgency"
                value={formData.urgency}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>

            {/* Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (minutes)
              </label>
              <select
                name="duration_minutes"
                value={formData.duration_minutes}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="scheduled_date"
                value={formData.scheduled_date}
                onChange={handleChange}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                name="scheduled_time"
                value={formData.scheduled_time}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          {/* Consultation Fee Display */}
          {selectedDoctor && (
            <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between">
              <span className="text-gray-600">Consultation Fee:</span>
              <span className="text-xl font-bold text-gray-900">${selectedDoctor.consultation_fee}</span>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => navigate('/consultations')}
              className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedDoctor}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Booking...
                </>
              ) : (
                'Book Consultation'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}