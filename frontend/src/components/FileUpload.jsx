import React, { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { CloudArrowUpIcon, XMarkIcon, DocumentTextIcon, PhotoIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function FileUpload({ onUpload, multiple = false, accept = {}, maxSize = 52428800 }) {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (acceptedFiles) => {
      if (multiple) {
        setFiles(prev => [...prev, ...acceptedFiles])
      } else {
        setFiles(acceptedFiles)
      }
    },
    accept,
    maxSize,
    multiple,
    onDropRejected: (rejected) => {
      rejected.forEach(({ file, errors }) => {
        errors.forEach(err => {
          if (err.code === 'file-too-large') {
            toast.error(`File ${file.name} is too large (max ${maxSize / 1024 / 1024}MB)`)
          } else if (err.code === 'file-invalid-type') {
            toast.error(`File ${file.name} has an invalid type`)
          } else {
            toast.error(`File ${file.name}: ${err.message}`)
          }
        })
      })
    }
  })

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error('Please select files to upload')
      return
    }

    setUploading(true)
    try {
      // Upload files one by one
      for (const file of files) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('title', file.name)
        formData.append('document_type', 'other')
        formData.append('description', '')

        // If user is doctor, add patient ID (you might need to select a patient)
        // For now, we'll let the backend handle it

        console.log('Uploading file:', file.name)
        await onUpload(formData)
      }

      setFiles([])
      toast.success(`${files.length} file(s) uploaded successfully`)
    } catch (error) {
      console.error('Upload error:', error)
      const message = error.response?.data?.error ||
        error.response?.data?.detail ||
        'Failed to upload files'
      toast.error(message)
    } finally {
      setUploading(false)
    }
  }

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const getFileIcon = (file) => {
    if (file.type.startsWith('image/')) {
      return <PhotoIcon className="w-8 h-8 text-blue-500" />
    }
    return <DocumentTextIcon className="w-8 h-8 text-gray-500" />
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 cursor-pointer ${isDragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
          }`}
      >
        <input {...getInputProps()} />
        <CloudArrowUpIcon className={`w-12 h-12 mx-auto ${isDragActive ? 'text-blue-500' : 'text-gray-400'
          }`} />
        <p className="mt-2 text-sm font-medium text-gray-900">
          {isDragActive ? 'Drop your files here' : 'Drag & drop files here'}
        </p>
        <p className="text-xs text-gray-500">
          or click to browse files
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Max file size: {formatFileSize(maxSize)}
        </p>
        <p className="text-xs text-gray-400">
          Supported: PDF, JPG, PNG, HEIC, DICOM, MP4, MOV
        </p>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            {files.length} file(s) selected
          </p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {files.map((file, index) => (
              <div key={index} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                {getFileIcon(file)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {file.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(file.size)}
                  </p>
                </div>
                <button
                  onClick={() => removeFile(index)}
                  className="p-1 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <XMarkIcon className="w-5 h-5 text-gray-500" />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                Uploading...
              </span>
            ) : (
              `Upload ${files.length} file(s)`
            )}
          </button>
        </div>
      )}
    </div>
  )
}