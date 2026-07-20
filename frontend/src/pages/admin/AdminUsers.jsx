import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import EditUserModal from '../../components/EditUserModal'
import DoctorProfileModal from '../../components/DoctorProfileModal'
import {
  MagnifyingGlassIcon,
  UserCircleIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  XCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'

export default function AdminUsers() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [error, setError] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [showDoctorProfileModal, setShowDoctorProfileModal] = useState(false)

  const { data: users, isLoading, refetch } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      try {
        console.log('🔍 Fetching users...')
        const response = await api.get('/users/')
        
        console.log('📦 Raw response:', response)
        console.log('📄 Response data:', response.data)
        console.log('🔤 Data type:', typeof response.data)
        console.log('📊 Is array?', Array.isArray(response.data))
        
        // If response is an array
        if (Array.isArray(response.data)) {
          console.log(`✅ Found ${response.data.length} users`)
          return response.data
        }
        
        // If response has a results property (paginated)
        if (response.data && response.data.results) {
          console.log(`✅ Found ${response.data.results.length} users in results`)
          return Array.isArray(response.data.results) ? response.data.results : []
        }
        
        // If response has data in another property
        if (response.data && typeof response.data === 'object') {
          console.log('🔑 Object keys:', Object.keys(response.data))
          for (const key of Object.keys(response.data)) {
            if (Array.isArray(response.data[key])) {
              console.log(`✅ Found array in property "${key}" with ${response.data[key].length} items`)
              return response.data[key]
            }
          }
        }
        
        console.warn('⚠️ No user data found, returning empty array')
        return []
      } catch (error) {
        console.error('❌ Error fetching users:', error)
        console.error('❌ Error response:', error.response?.data)
        throw error
      }
    },
    retry: 1,
    enabled: true,
  })

  const usersList = Array.isArray(users) ? users : []

  const filteredUsers = usersList.filter(user => {
    const matchesSearch = 
      (user.username && user.username.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.email && user.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.first_name && user.first_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.last_name && user.last_name.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesFilter = filterType === 'all' || user.user_type === filterType
    return matchesSearch && matchesFilter
  })

  const getUserTypeBadge = (type) => {
    const badges = {
      patient: 'bg-blue-100 text-blue-700',
      doctor: 'bg-green-100 text-green-700',
      admin: 'bg-purple-100 text-purple-700',
    }
    return badges[type] || 'bg-gray-100 text-gray-700'
  }

  const getUserTypeIcon = (type) => {
    const icons = {
      patient: <UserCircleIcon className="w-5 h-5" />,
      doctor: <UserGroupIcon className="w-5 h-5" />,
      admin: <ShieldCheckIcon className="w-5 h-5" />,
    }
    return icons[type] || <UserCircleIcon className="w-5 h-5" />
  }

  const handleEdit = (user) => {
    setSelectedUser(user)
    setShowEditModal(true)
  }

  const handleDoctorProfile = (user) => {
    setSelectedDoctor(user)
    setShowDoctorProfileModal(true)
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-500">Loading users...</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="mt-4 text-gray-500">Loading users...</p>
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="text-center py-12">
        <ExclamationTriangleIcon className="w-16 h-16 mx-auto text-red-500 mb-4" />
        <p className="text-red-500 font-medium">Error loading users</p>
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
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-500">Manage all platform users</p>
        </div>
        <div className="text-sm text-gray-400">
          Total: {usersList.length} users
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="all">All Users</option>
              <option value="patient">Patients</option>
              <option value="doctor">Doctors</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <UserCircleIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No users found</p>
              <p className="text-sm text-gray-400 mt-1">
                {usersList.length === 0 
                  ? 'No users exist in the system yet.' 
                  : 'Try adjusting your search or filters'}
              </p>
              {usersList.length === 0 && (
                <button 
                  onClick={() => window.location.reload()}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
                >
                  Refresh
                </button>
              )}
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-sm font-semibold text-blue-600">
                          {user.first_name?.[0] || user.username?.[0] || 'U'}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {user.first_name || ''} {user.last_name || ''}
                          </p>
                          <p className="text-sm text-gray-500">@{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {user.email || 'No email'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${getUserTypeBadge(user.user_type)}`}>
                        {getUserTypeIcon(user.user_type)}
                        {user.user_type || 'unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        user.is_verified
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {user.is_verified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleEdit(user)}
                        className="text-blue-600 hover:text-blue-700 text-sm font-medium hover:underline mr-3"
                      >
                        Edit
                      </button>
                      {user.user_type === 'doctor' && (
                        <button 
                          onClick={() => handleDoctorProfile(user)}
                          className={`text-sm font-medium hover:underline ${
                            user.doctor_profile ? 'text-green-600 hover:text-green-700' : 'text-orange-600 hover:text-orange-700'
                          }`}
                        >
                          {user.doctor_profile ? 'Edit Profile' : 'Add Profile'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Edit User Modal */}
      <EditUserModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setSelectedUser(null)
        }}
        user={selectedUser}
      />

      {/* Doctor Profile Modal */}
      <DoctorProfileModal
        isOpen={showDoctorProfileModal}
        onClose={() => {
          setShowDoctorProfileModal(false)
          setSelectedDoctor(null)
        }}
        user={selectedDoctor}
      />
    </div>
  )
}