import React, { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { XMarkIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function EmergencyBookingModal({ isOpen, onClose, doctor }) {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({
    title: 'EMERGENCY: Burn Care Needed',
    description: '',
    burn_type: '',
    burn_percentage: '',
    burn_location: '',
    urgency: 'emergency',
    scheduled_date: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
    duration_minutes: 30,
    consultation_fee: doctor?.consultation_fee || 50,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const createEmergencyConsultation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/consultations/', {
        ...data,
        doctor: doctor?.id,
        urgency: 'emergency',
      })
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['consultations'])
      toast.success('Emergency consultation booked successfully!')
      onClose()
      // Redirect to consultation
      window.location.href = `/consultations`
    },
    onError: (error) => {
      console.error('Error booking emergency:', error)
      toast.error(error.response?.data?.error || 'Failed to book emergency consultation')
      setIsSubmitting(false)
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!doctor) {
      toast.error('Please select a doctor first')
      return
    }
    if (!formData.description.trim()) {
      toast.error('Please describe the emergency situation')
      return
    }
    setIsSubmitting(true)
    createEmergencyConsultation.mutate(formData)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div 
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" 
          onClick={onClose}
        />

        {/* Modal */}
        <div className="inline-block w-full max-w-2xl my-8 overflow-hidden text-left align-middle transition-all transform bg-white rounded-2xl shadow-xl">
          <div className="relative">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-red-500 to-red-600">
              <div className="flex items-center gap-3">
                <ExclamationTriangleIcon className="w-8 h-8 text-white animate-pulse" />
                <div>
                  <h3 className="text-xl font-bold text-white">Emergency Consultation</h3>
                  <p className="text-sm text-red-100">Immediate attention required</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:text-gray-200 transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-sm text-red-700">
                  <strong>⚠️ Emergency Notice:</strong> This consultation will be prioritized. 
                  A doctor will be notified immediately.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Doctor <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={doctor ? `Dr. ${doctor.user?.first_name} ${doctor.user?.last_name}` : 'Not selected'}
                  disabled
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl bg-gray-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description of Emergency <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="Describe the burn injury, how it happened, and current symptoms..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Burn Type
                  </label>
                  <select
                    value={formData.burn_type}
                    onChange={(e) => setFormData({ ...formData, burn_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="">Select type...</option>
                    <option value="thermal">Thermal Burn</option>
                    <option value="chemical">Chemical Burn</option>
                    <option value="electrical">Electrical Burn</option>
                    <option value="radiation">Radiation Burn</option>
                    <option value="friction">Friction Burn</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Burn Percentage (%)
                  </label>
                  <input
                    type="number"
                    value={formData.burn_percentage}
                    onChange={(e) => setFormData({ ...formData, burn_percentage: e.target.value })}
                    min="0"
                    max="100"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="e.g., 15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Burn Location
                </label>
                <input
                  type="text"
                  value={formData.burn_location}
                  onChange={(e) => setFormData({ ...formData, burn_location: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="e.g., Right arm, chest, face"
                />
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Consultation Fee:</span>
                  <span className="text-lg font-bold text-gray-900">${doctor?.consultation_fee || 50}</span>
                </div>
              </div>

              {/* Footer */}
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
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      Booking...
                    </>
                  ) : (
                    '🚨 Book Emergency'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}