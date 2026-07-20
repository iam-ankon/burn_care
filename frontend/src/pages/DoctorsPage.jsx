import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import DoctorCard from '../components/DoctorCard'
import EmergencyBookingModal from '../components/EmergencyBookingModal'
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline'

export default function DoctorsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [available, setAvailable] = useState(false)
  const [minRating, setMinRating] = useState('')
  const [maxFee, setMaxFee] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showEmergencyModal, setShowEmergencyModal] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  
  const { data: doctors, isLoading, error } = useQuery({
    queryKey: ['doctors', specialization, available, minRating, maxFee],
    queryFn: async () => {
      try {
        const params = new URLSearchParams()
        if (specialization) params.append('specialization', specialization)
        if (available) params.append('available', 'true')
        if (minRating) params.append('min_rating', minRating)
        if (maxFee) params.append('max_fee', maxFee)
        
        const response = await api.get(`/doctors/?${params.toString()}`)
        return Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error fetching doctors:', error)
        return []
      }
    },
    retry: 1,
  })
  
  const specializations = [
    'All',
    'burn_surgeon',
    'plastic_surgeon',
    'dermatologist',
    'wound_care',
    'reconstructive',
    'general',
    'pediatric_burn',
    'critical_care'
  ]
  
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
  
  // Safely filter doctors
  const doctorsList = Array.isArray(doctors) ? doctors : []
  
  const filteredDoctors = doctorsList.filter(doc => 
    doc?.user?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc?.user?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc?.hospital?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getSpecializationLabel(doc?.specialization)?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleEmergencyBooking = (doctor) => {
    setSelectedDoctor(doctor)
    setShowEmergencyModal(true)
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Error loading doctors. Please try again.</p>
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Find a Doctor</h1>
          <p className="text-gray-500">Connect with expert burn care specialists</p>
        </div>
        <button 
          onClick={() => {
            setSelectedDoctor(null)
            setShowEmergencyModal(true)
          }}
          className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 animate-pulse flex items-center gap-2"
        >
          <span className="text-lg">🚨</span>
          Book Emergency
        </button>
      </div>
      
      {/* Search and Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search doctors by name, specialization, or hospital..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all flex items-center gap-2"
          >
            <FunnelIcon className="w-5 h-5" />
            Filters
          </button>
        </div>
        
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Specialization
              </label>
              <select
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                {specializations.map((spec) => (
                  <option key={spec} value={spec === 'All' ? '' : spec}>
                    {getSpecializationLabel(spec)}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Availability
              </label>
              <button
                onClick={() => setAvailable(!available)}
                className={`w-full px-3 py-2 rounded-xl border transition-all duration-200 ${
                  available
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {available ? 'Available Only' : 'All Doctors'}
              </button>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Min Rating
              </label>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="">Any Rating</option>
                <option value="4">4+ Stars</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="5">5 Stars</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Max Fee
              </label>
              <select
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="">Any Fee</option>
                <option value="50">$50 or less</option>
                <option value="100">$100 or less</option>
                <option value="200">$200 or less</option>
                <option value="500">$500 or less</option>
              </select>
            </div>
          </div>
        )}
      </div>
      
      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          Showing {filteredDoctors.length} doctors
        </p>
      </div>
      
      {/* Doctors Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 shadow-sm animate-pulse">
              <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto" />
              <div className="h-4 bg-gray-200 rounded w-32 mx-auto mt-4" />
              <div className="h-3 bg-gray-200 rounded w-24 mx-auto mt-2" />
              <div className="mt-4 space-y-2">
                <div className="h-3 bg-gray-200 rounded w-full" />
                <div className="h-3 bg-gray-200 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.length > 0 ? (
            filteredDoctors.map((doctor) => (
              <div key={doctor.id} className="relative">
                <DoctorCard doctor={doctor} />
                <button
                  onClick={() => handleEmergencyBooking(doctor)}
                  className="absolute top-2 right-2 px-3 py-1.5 bg-red-500 text-white text-xs font-medium rounded-lg hover:bg-red-600 transition-all flex items-center gap-1 shadow-lg"
                >
                  🚨 Emergency
                </button>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500">No doctors found matching your criteria</p>
              <button
                onClick={() => {
                  setSearchTerm('')
                  setSpecialization('')
                  setAvailable(false)
                  setMinRating('')
                  setMaxFee('')
                }}
                className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Emergency Booking Modal */}
      <EmergencyBookingModal
        isOpen={showEmergencyModal}
        onClose={() => {
          setShowEmergencyModal(false)
          setSelectedDoctor(null)
        }}
        doctor={selectedDoctor}
      />
    </div>
  )
}