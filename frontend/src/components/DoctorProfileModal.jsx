import React, { useState, useEffect, useRef } from 'react'
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { XMarkIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function DoctorProfileModal({ isOpen, onClose, user }) {
  const queryClient = useQueryClient()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    specialization: '',
    license_number: '',
    hospital: '',
    hospital_address: '',
    years_of_experience: 0,
    consultation_fee: 0,
    is_available: true,
    available_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    available_time_start: '09:00:00',
    available_time_end: '17:00:00',
    about: '',
    languages: ['English'],
  })
  
  const [existingProfile, setExistingProfile] = useState(null)
  const [isDataLoaded, setIsDataLoaded] = useState(false)
  const previousUserId = useRef(null)

  // Reset everything when user changes
  useEffect(() => {
    if (user && isOpen) {
      // Check if user changed
      if (previousUserId.current !== user.id) {
        console.log('User changed, resetting form for user:', user.id)
        // Reset form to defaults
        setFormData({
          specialization: '',
          license_number: '',
          hospital: '',
          hospital_address: '',
          years_of_experience: 0,
          consultation_fee: 0,
          is_available: true,
          available_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
          available_time_start: '09:00:00',
          available_time_end: '17:00:00',
          about: '',
          languages: ['English'],
        })
        setExistingProfile(null)
        setIsDataLoaded(false)
        previousUserId.current = user.id
      }
    }
  }, [user, isOpen])

  // Fetch doctor profile - keyed by user ID
  const { data: doctorProfile, isLoading, refetch } = useQuery({
    queryKey: ['doctor-profile', user?.id],
    queryFn: async () => {
      if (!user || user.user_type !== 'doctor') return null
      try {
        console.log('Fetching doctor profile for user:', user.id)
        const response = await api.get(`/doctors/?user=${user.id}`)
        console.log('Doctor profile response:', response.data)
        
        if (Array.isArray(response.data) && response.data.length > 0) {
          return response.data[0]
        }
        return null
      } catch (error) {
        console.error('Error fetching doctor profile:', error)
        return null
      }
    },
    enabled: isOpen && user?.user_type === 'doctor' && user?.id !== undefined,
    staleTime: 0,
    cacheTime: 0,
  })

  // Refetch when user changes or modal opens
  useEffect(() => {
    if (isOpen && user && user.user_type === 'doctor') {
      console.log('Refetching for user:', user.id)
      refetch()
    }
  }, [isOpen, user, refetch])

  // Load profile data when fetched
  useEffect(() => {
    if (doctorProfile && !isDataLoaded) {
      console.log('Loading doctor profile for user:', user?.id)
      setExistingProfile(doctorProfile)
      setFormData({
        specialization: doctorProfile.specialization || '',
        license_number: doctorProfile.license_number || '',
        hospital: doctorProfile.hospital || '',
        hospital_address: doctorProfile.hospital_address || '',
        years_of_experience: doctorProfile.years_of_experience || 0,
        consultation_fee: doctorProfile.consultation_fee || 0,
        is_available: doctorProfile.is_available !== undefined ? doctorProfile.is_available : true,
        available_days: doctorProfile.available_days || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        available_time_start: doctorProfile.available_time_start || '09:00:00',
        available_time_end: doctorProfile.available_time_end || '17:00:00',
        about: doctorProfile.about || '',
        languages: doctorProfile.languages || ['English'],
      })
      setIsDataLoaded(true)
    }
  }, [doctorProfile, isDataLoaded, user])

  // Reset when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsDataLoaded(false)
      previousUserId.current = null
    }
  }, [isOpen])

  const createProfileMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/doctors/', {
        ...data,
        user: user.id,
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users'])
      queryClient.invalidateQueries(['users'])
      queryClient.invalidateQueries(['doctor-profile', user?.id])
      toast.success('Doctor profile created successfully')
      onClose()
    },
    onError: (error) => {
      console.error('Error creating doctor profile:', error)
      const message = error.response?.data?.error || error.response?.data?.detail || 'Failed to create doctor profile'
      toast.error(message)
      setIsSubmitting(false)
    },
  })

  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.put(`/doctors/${existingProfile.id}/`, data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users'])
      queryClient.invalidateQueries(['users'])
      queryClient.invalidateQueries(['doctor-profile', user?.id])
      toast.success('Doctor profile updated successfully')
      onClose()
    },
    onError: (error) => {
      console.error('Error updating doctor profile:', error)
      const message = error.response?.data?.error || error.response?.data?.detail || 'Failed to update doctor profile'
      toast.error(message)
      setIsSubmitting(false)
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    const submitData = {
      ...formData,
      years_of_experience: parseInt(formData.years_of_experience) || 0,
      consultation_fee: parseFloat(formData.consultation_fee) || 0,
    }

    if (existingProfile) {
      updateProfileMutation.mutate(submitData)
    } else {
      createProfileMutation.mutate(submitData)
    }
  }

  const handleDayToggle = (day) => {
    setFormData(prev => {
      const days = prev.available_days || []
      if (days.includes(day)) {
        return { ...prev, available_days: days.filter(d => d !== day) }
      } else {
        return { ...prev, available_days: [...days, day] }
      }
    })
  }

  // Don't render if not open or not a doctor
  if (!isOpen || !user || user.user_type !== 'doctor') return null

  const specializations = [
    { value: 'burn_surgeon', label: 'Burn Surgeon' },
    { value: 'plastic_surgeon', label: 'Plastic Surgeon' },
    { value: 'dermatologist', label: 'Dermatologist' },
    { value: 'wound_care', label: 'Wound Care Specialist' },
    { value: 'reconstructive', label: 'Reconstructive Surgeon' },
    { value: 'general', label: 'General Practitioner' },
    { value: 'pediatric_burn', label: 'Pediatric Burn Specialist' },
    { value: 'critical_care', label: 'Critical Care Specialist' },
  ]

  const daysOfWeek = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' },
  ]

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div 
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" 
          onClick={onClose}
        />

        <div className="inline-block w-full max-w-3xl my-8 overflow-hidden text-left align-middle transition-all transform bg-white rounded-2xl shadow-xl">
          <div className="relative max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-green-600 to-teal-600">
              <div>
                <h3 className="text-xl font-bold text-white">
                  {existingProfile ? 'Edit Doctor Profile' : 'Create Doctor Profile'}
                </h3>
                <p className="text-sm text-green-100">
                  {existingProfile 
                    ? `Updating profile for ${user.first_name} ${user.last_name}` 
                    : `Setting up profile for ${user.first_name} ${user.last_name}`
                  }
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:text-gray-200 transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            {/* Loading State */}
            {isLoading && !isDataLoaded ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-500 border-t-transparent mx-auto"></div>
                <p className="mt-4 text-gray-500">Loading doctor profile...</p>
              </div>
            ) : (
              /* Body */
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Display which doctor we're editing */}
                <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-600">
                  <strong>Doctor:</strong> {user.first_name} {user.last_name} (@{user.username})
                  {existingProfile && (
                    <span className="ml-3 text-green-600">
                      ✓ Profile exists (ID: {existingProfile.id})
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Specialization <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.specialization}
                      onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select specialization...</option>
                      {specializations.map(spec => (
                        <option key={spec.value} value={spec.value}>
                          {spec.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      License Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.license_number}
                      onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Hospital <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.hospital}
                      onChange={(e) => setFormData({ ...formData, hospital: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Hospital Address
                    </label>
                    <input
                      type="text"
                      value={formData.hospital_address}
                      onChange={(e) => setFormData({ ...formData, hospital_address: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      value={formData.years_of_experience}
                      onChange={(e) => setFormData({ ...formData, years_of_experience: parseInt(e.target.value) || 0 })}
                      min="0"
                      max="50"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Consultation Fee ($)
                    </label>
                    <input
                      type="number"
                      value={formData.consultation_fee}
                      onChange={(e) => setFormData({ ...formData, consultation_fee: parseFloat(e.target.value) || 0 })}
                      min="0"
                      step="5"
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Available Days
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {daysOfWeek.map(day => (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => handleDayToggle(day.value)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          (formData.available_days || []).includes(day.value)
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Available From
                    </label>
                    <input
                      type="time"
                      value={formData.available_time_start}
                      onChange={(e) => setFormData({ ...formData, available_time_start: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Available To
                    </label>
                    <input
                      type="time"
                      value={formData.available_time_end}
                      onChange={(e) => setFormData({ ...formData, available_time_end: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    About / Bio
                  </label>
                  <textarea
                    value={formData.about}
                    onChange={(e) => setFormData({ ...formData, about: e.target.value })}
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="Tell patients about your experience and expertise..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Languages (comma separated)
                  </label>
                  <input
                    type="text"
                    value={formData.languages?.join(', ') || ''}
                    onChange={(e) => setFormData({ ...formData, languages: e.target.value.split(',').map(l => l.trim()).filter(Boolean) })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="e.g., English, Spanish, French"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="is_available"
                      checked={formData.is_available}
                      onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                      className="w-5 h-5 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_available" className="text-sm font-medium text-gray-700">
                      Available for Consultations
                    </label>
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                        Saving...
                      </>
                    ) : (
                      existingProfile ? 'Update Profile' : 'Create Profile'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}