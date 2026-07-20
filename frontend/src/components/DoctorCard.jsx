import React from 'react'
import { Link } from 'react-router-dom'
import { StarIcon, MapPinIcon } from '@heroicons/react/24/solid'

export default function DoctorCard({ doctor, onEmergency }) {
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

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 card-hover relative">
      {/* Emergency Badge */}
      <button
        onClick={() => onEmergency?.(doctor)}
        className="absolute top-2 right-2 px-3 py-1.5 bg-red-500 text-white text-xs font-medium rounded-lg hover:bg-red-600 transition-all flex items-center gap-1 shadow-lg animate-pulse"
      >
        <span>🚨</span> Emergency
      </button>

      <div className="flex flex-col items-center text-center">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-3xl font-bold text-blue-600">
          {doctor.user?.first_name?.[0] || 'D'}
        </div>
        <h3 className="mt-4 font-semibold text-gray-900">
          Dr. {doctor.user?.first_name} {doctor.user?.last_name}
        </h3>
        <p className="text-sm text-blue-600 font-medium">{getSpecializationLabel(doctor.specialization)}</p>
        <div className="flex items-center gap-1 mt-1">
          <StarIcon className="w-4 h-4 text-yellow-400" />
          <span className="text-sm font-medium">{doctor.rating || 0}</span>
          <span className="text-sm text-gray-400">({doctor.total_reviews || 0} reviews)</span>
        </div>
        <div className="mt-3 flex items-center gap-1 text-sm text-gray-500">
          <MapPinIcon className="w-4 h-4" />
          {doctor.hospital}
        </div>
        <div className="mt-1 text-sm text-gray-500">
          {doctor.years_of_experience} years experience
        </div>
        <div className="mt-4 flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            doctor.is_available
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          }`}>
            {doctor.is_available ? 'Available' : 'Unavailable'}
          </span>
          <span className="text-sm font-semibold text-gray-900">
            ${doctor.consultation_fee}
          </span>
        </div>
        <Link
          to={`/consultations/new?doctor=${doctor.id}`}
          className="mt-4 w-full py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300"
        >
          Book Consultation
        </Link>
      </div>
    </div>
  )
}