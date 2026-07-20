import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import FileUpload from '../components/FileUpload'
import {
  DocumentTextIcon,
  PhotoIcon,
  EyeIcon,
  TrashIcon,
  DocumentArrowDownIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function DocumentsPage() {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState(null)
  
  const { data: documents, isLoading, refetch } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      try {
        console.log('Fetching documents...')
        const response = await api.get('/documents/')
        console.log('Documents response:', response.data)
        
        // Handle different response formats
        let docs = []
        if (Array.isArray(response.data)) {
          docs = response.data
        } else if (response.data && response.data.results) {
          docs = response.data.results
        } else {
          // Try to find an array in the response
          for (const key of Object.keys(response.data || {})) {
            if (Array.isArray(response.data[key])) {
              docs = response.data[key]
              break
            }
          }
        }
        
        console.log('Documents count:', docs.length)
        return docs
      } catch (error) {
        console.error('Error fetching documents:', error)
        console.error('Error response:', error.response?.data)
        setError(error.message || 'Failed to load documents')
        return []
      }
    },
    retry: 1,
  })
  
  const uploadMutation = useMutation({
    mutationFn: async (formData) => {
      console.log('Uploading document...')
      const response = await api.post('/documents/', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
        },
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['documents'])
      toast.success('Document uploaded successfully')
    },
    onError: (error) => {
      console.error('Upload error:', error)
      console.error('Error response:', error.response?.data)
      const message = error.response?.data?.error || 'Failed to upload document'
      toast.error(message)
    },
  })
  
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/documents/${id}/`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['documents'])
      toast.success('Document deleted')
    },
    onError: (error) => {
      console.error('Delete error:', error)
      toast.error('Failed to delete document')
    },
  })
  
  const getTypeIcon = (type) => {
    const icons = {
      report: <DocumentTextIcon className="w-5 h-5" />,
      prescription: <DocumentTextIcon className="w-5 h-5" />,
      lab_result: <DocumentTextIcon className="w-5 h-5" />,
      imaging: <PhotoIcon className="w-5 h-5" />,
      burn_assessment: <DocumentTextIcon className="w-5 h-5" />,
      photo: <PhotoIcon className="w-5 h-5" />,
      video: <DocumentTextIcon className="w-5 h-5" />,
    }
    return icons[type] || <DocumentTextIcon className="w-5 h-5" />
  }
  
  const getTypeLabel = (type) => {
    const labels = {
      report: 'Medical Report',
      prescription: 'Prescription',
      lab_result: 'Lab Result',
      imaging: 'Imaging Report',
      discharge: 'Discharge Summary',
      burn_assessment: 'Burn Assessment',
      photo: 'Photo',
      video: 'Video',
      other: 'Other',
    }
    return labels[type] || type
  }
  
  const getStatusBadge = (doc) => {
    if (doc.is_approved) {
      return (
        <span className="flex items-center gap-1 text-green-600 text-xs">
          <CheckCircleIcon className="w-3 h-3" />
          Verified
        </span>
      )
    }
    return (
      <span className="flex items-center gap-1 text-yellow-600 text-xs">
        <ClockIcon className="w-3 h-3" />
        Pending
      </span>
    )
  }
  
  const documentsList = Array.isArray(documents) ? documents : []
  
  const filteredDocuments = documentsList.filter(doc => {
    if (filter === 'all') return true
    return doc.document_type === filter
  })
  
  if (error) {
    return (
      <div className="text-center py-12">
        <XCircleIcon className="w-16 h-16 mx-auto text-red-500 mb-4" />
        <p className="text-red-500 font-medium">Error loading documents</p>
        <p className="text-gray-500 text-sm mt-2">{error}</p>
        <button 
          onClick={() => {
            setError(null)
            refetch()
          }}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
        >
          Try Again
        </button>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Medical Documents</h1>
          <p className="text-gray-500">Upload and manage your medical records securely</p>
        </div>
        <div className="text-sm text-gray-400">
          {documentsList.length} document(s)
        </div>
      </div>
      
      {/* Upload Section */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload New Document</h2>
        <FileUpload
          onUpload={uploadMutation.mutate}
          accept={{
            'image/*': ['.jpg', '.jpeg', '.png', '.heic'],
            'application/pdf': ['.pdf'],
            'application/dicom': ['.dcm'],
            'video/*': ['.mp4', '.mov'],
          }}
          maxSize={50 * 1024 * 1024}
          multiple={true}
        />
        {uploadMutation.isError && (
          <p className="mt-2 text-sm text-red-500">
            {uploadMutation.error?.response?.data?.error || 'Upload failed. Please try again.'}
          </p>
        )}
      </div>
      
      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap ${
            filter === 'all'
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
              : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          All Documents ({documentsList.length})
        </button>
        {['report', 'prescription', 'lab_result', 'imaging', 'burn_assessment', 'photo'].map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap ${
              filter === type
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {getTypeLabel(type)}
          </button>
        ))}
      </div>
      
      {/* Document List */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 shadow-sm animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-200 rounded-xl" />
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
          {filteredDocuments.length > 0 ? (
            filteredDocuments.map((doc) => (
              <div key={doc.id} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-blue-600">
                    {getTypeIcon(doc.document_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-gray-900 truncate">{doc.title}</p>
                      <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">
                        {getTypeLabel(doc.document_type)}
                      </span>
                      {getStatusBadge(doc)}
                    </div>
                    <div className="flex items-center gap-4 mt-1">
                      <p className="text-sm text-gray-500">
                        Uploaded on {new Date(doc.upload_date).toLocaleDateString()}
                      </p>
                      {doc.file_size > 0 && (
                        <p className="text-sm text-gray-400">
                          {(doc.file_size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      )}
                      <p className="text-sm text-gray-400">
                        {doc.view_count || 0} views
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {doc.file && (
                      <>
                        <a
                          href={doc.file}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg hover:bg-gray-100 transition-all"
                          title="View"
                        >
                          <EyeIcon className="w-5 h-5 text-gray-600" />
                        </a>
                        <a
                          href={doc.file}
                          download
                          className="p-2 rounded-lg hover:bg-gray-100 transition-all"
                          title="Download"
                        >
                          <DocumentArrowDownIcon className="w-5 h-5 text-gray-600" />
                        </a>
                      </>
                    )}
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this document?')) {
                          deleteMutation.mutate(doc.id)
                        }
                      }}
                      className="p-2 rounded-lg hover:bg-red-50 transition-all"
                      title="Delete"
                    >
                      <TrashIcon className="w-5 h-5 text-red-500" />
                    </button>
                  </div>
                </div>
                {doc.description && (
                  <p className="mt-2 text-sm text-gray-500 pl-16">{doc.description}</p>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <DocumentTextIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No documents found</p>
              <p className="text-sm text-gray-400 mt-1">Upload your first document using the upload section above</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}