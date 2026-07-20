import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import {
  DocumentTextIcon,
  ClipboardDocumentListIcon,
  PlusIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function MedicalRecordsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingRecord, setEditingRecord] = useState(null)
  const [formData, setFormData] = useState({
    diagnosis: '',
    treatment_plan: '',
    medications: '',
    notes: '',
    vitals: '',
    follow_up_date: '',
  })
  
  const { data: records, isLoading, error } = useQuery({
    queryKey: ['medical-records'],
    queryFn: async () => {
      try {
        const response = await api.get('/records/')
        // Ensure we always return an array
        return Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error fetching medical records:', error)
        return []
      }
    },
    retry: 1,
  })
  
  // Safely get records array
  const recordsList = Array.isArray(records) ? records : []
  
  const createRecordMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/records/', data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['medical-records'])
      setShowForm(false)
      resetForm()
      toast.success('Medical record created')
    },
    onError: (error) => {
      console.error('Create record error:', error)
      toast.error('Failed to create medical record')
    },
  })
  
  const updateRecordMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/records/${id}/`, data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['medical-records'])
      setShowForm(false)
      setEditingRecord(null)
      resetForm()
      toast.success('Medical record updated')
    },
    onError: () => {
      toast.error('Failed to update medical record')
    },
  })
  
  const deleteRecordMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/records/${id}/`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['medical-records'])
      toast.success('Medical record deleted')
    },
    onError: () => {
      toast.error('Failed to delete medical record')
    },
  })
  
  const resetForm = () => {
    setFormData({
      diagnosis: '',
      treatment_plan: '',
      medications: '',
      notes: '',
      vitals: '',
      follow_up_date: '',
    })
  }
  
  const handleSubmit = (e) => {
    e.preventDefault()
    const data = {
      ...formData,
      medications: formData.medications.split(',').map(m => m.trim()).filter(Boolean),
      vitals: formData.vitals ? JSON.parse(formData.vitals) : {},
    }
    
    if (editingRecord) {
      updateRecordMutation.mutate({ id: editingRecord.id, data })
    } else {
      createRecordMutation.mutate(data)
    }
  }
  
  const handleEdit = (record) => {
    setEditingRecord(record)
    setFormData({
      diagnosis: record.diagnosis,
      treatment_plan: record.treatment_plan,
      medications: record.medications?.join(', ') || '',
      notes: record.notes || '',
      vitals: record.vitals ? JSON.stringify(record.vitals) : '',
      follow_up_date: record.follow_up_date || '',
    })
    setShowForm(true)
  }
  
  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Error loading medical records. Please try again.</p>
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
          <h1 className="text-2xl font-bold text-gray-900">Medical Records</h1>
          <p className="text-gray-500">Manage your complete medical history</p>
        </div>
        {(user?.user_type === 'doctor' || user?.user_type === 'patient') && (
          <button
            onClick={() => {
              setEditingRecord(null)
              resetForm()
              setShowForm(!showForm)
            }}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 flex items-center gap-2"
          >
            <PlusIcon className="w-5 h-5" />
            Add Record
          </button>
        )}
      </div>
      
      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            {editingRecord ? 'Edit Medical Record' : 'New Medical Record'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Diagnosis *
              </label>
              <input
                type="text"
                name="diagnosis"
                value={formData.diagnosis}
                onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Treatment Plan *
              </label>
              <textarea
                name="treatment_plan"
                value={formData.treatment_plan}
                onChange={(e) => setFormData({ ...formData, treatment_plan: e.target.value })}
                required
                rows={3}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Medications (comma separated)
              </label>
              <input
                type="text"
                name="medications"
                value={formData.medications}
                onChange={(e) => setFormData({ ...formData, medications: e.target.value })}
                placeholder="e.g., Ibuprofen, Antibiotics, Painkillers"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Vitals (JSON)
              </label>
              <input
                type="text"
                name="vitals"
                value={formData.vitals}
                onChange={(e) => setFormData({ ...formData, vitals: e.target.value })}
                placeholder='{"blood_pressure": "120/80", "heart_rate": 72}'
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Follow-up Date
              </label>
              <input
                type="date"
                name="follow_up_date"
                value={formData.follow_up_date}
                onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={createRecordMutation.isLoading || updateRecordMutation.isLoading}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 disabled:opacity-50"
              >
                {createRecordMutation.isLoading || updateRecordMutation.isLoading
                  ? 'Saving...'
                  : editingRecord
                  ? 'Update Record'
                  : 'Create Record'
                }
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingRecord(null)
                  resetForm()
                }}
                className="px-6 py-2.5 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      
      {/* Records List */}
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
          {recordsList.length > 0 ? (
            recordsList.map((record) => (
              <div key={record.id} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <ClipboardDocumentListIcon className="w-5 h-5 text-blue-500" />
                      <h3 className="font-semibold text-gray-900">{record.diagnosis}</h3>
                      <span className="text-xs text-gray-400">
                        {new Date(record.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-600">{record.treatment_plan}</p>
                    
                    {record.medications?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {record.medications.map((med, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">
                            {med}
                          </span>
                        ))}
                      </div>
                    )}
                    
                    {record.notes && (
                      <p className="text-sm text-gray-500 mt-1">{record.notes}</p>
                    )}
                    
                    {record.follow_up_date && (
                      <p className="text-sm text-gray-400">
                        Follow-up: {new Date(record.follow_up_date).toLocaleDateString()}
                      </p>
                    )}
                    
                    <p className="text-xs text-gray-400">
                      Created by: {record.doctor_name || 'System'}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleEdit(record)}
                      className="p-2 rounded-lg hover:bg-gray-100 transition-all"
                    >
                      <PencilIcon className="w-5 h-5 text-gray-600" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this record?')) {
                          deleteRecordMutation.mutate(record.id)
                        }
                      }}
                      className="p-2 rounded-lg hover:bg-red-50 transition-all"
                    >
                      <TrashIcon className="w-5 h-5 text-red-500" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <DocumentTextIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No medical records found</p>
              <p className="text-sm text-gray-400 mt-1">Create your first medical record</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}