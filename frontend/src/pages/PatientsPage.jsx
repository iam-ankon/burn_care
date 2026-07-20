import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { 
  MagnifyingGlassIcon, 
  UserCircleIcon, 
  ChatBubbleLeftRightIcon,
  CalendarIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline'
import { Link } from 'react-router-dom'

export default function PatientsPage() {
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')
  
  const { data: consultations, isLoading } = useQuery({
    queryKey: ['doctor-patients'],
    queryFn: async () => {
      try {
        const response = await api.get('/consultations/')
        return Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error fetching patients:', error)
        return []
      }
    },
    enabled: user?.user_type === 'doctor',
  })
  
  // Get unique patients from consultations
  const patients = consultations?.reduce((acc, consultation) => {
    if (!acc.find(p => p.id === consultation.patient)) {
      acc.push({
        id: consultation.patient,
        name: consultation.patient_name || 'Unknown Patient',
        lastConsultation: consultation.created_at,
        consultations: 1,
      })
    } else {
      const existing = acc.find(p => p.id === consultation.patient)
      existing.consultations += 1
    }
    return acc
  }, []) || []
  
  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase())
  )
  
  if (user?.user_type !== 'doctor') {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Access denied. Only doctors can view this page.</p>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Patients</h1>
          <p className="text-gray-500">Manage and view all your patients</p>
        </div>
        <div className="text-sm text-gray-500">
          Total Patients: {patients.length}
        </div>
      </div>
      
      {/* Search */}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search patients by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
      </div>
      
      {/* Patients List */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 shadow-sm animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-200 rounded-full" />
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2 mt-2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPatients.length > 0 ? (
            filteredPatients.map((patient) => (
              <div key={patient.id} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-xl font-bold text-blue-600">
                      {patient.name[0]}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{patient.name}</h3>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <ChatBubbleLeftRightIcon className="w-4 h-4" />
                          {patient.consultations} consultations
                        </span>
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="w-4 h-4" />
                          Last: {new Date(patient.lastConsultation).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/consultations?patient=${patient.id}`}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all"
                  >
                    View Consultations
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <UserCircleIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No patients found</p>
              <p className="text-sm text-gray-400 mt-1">Your patients will appear here</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}