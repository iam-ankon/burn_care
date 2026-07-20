import React, { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import { socketService } from '../services/socket'
import {
  PlusIcon,
  PaperAirplaneIcon,
  VideoCameraIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function ConsultationPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [selectedConsultation, setSelectedConsultation] = useState(null)
  const [message, setMessage] = useState('')
  const [showNewConsultation, setShowNewConsultation] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [typingUsers, setTypingUsers] = useState({})
  const messagesEndRef = useRef(null)

  console.log('Current user:', user)

  const { data: consultations, isLoading, error, refetch } = useQuery({
    queryKey: ['consultations'],
    queryFn: async () => {
      try {
        console.log('Fetching consultations...')
        const response = await api.get('/consultations/')
        console.log('Consultations raw response:', response)
        console.log('Consultations data:', response.data)

        let consultationsData = []
        if (response.data && response.data.results) {
          consultationsData = response.data.results
          console.log('Using paginated results:', consultationsData)
        } else if (Array.isArray(response.data)) {
          consultationsData = response.data
          console.log('Using direct array:', consultationsData)
        }

        console.log('Consultations count:', consultationsData.length)
        return consultationsData
      } catch (error) {
        console.error('Error fetching consultations:', error)
        return []
      }
    },
    enabled: !!user,
    refetchInterval: 5000,
    retry: 1,
  })

  const { data: messages, refetch: refetchMessages } = useQuery({
    queryKey: ['consultation-messages', selectedConsultation?.id],
    queryFn: async () => {
      if (!selectedConsultation) return []
      try {
        const response = await api.get(`/consultations/${selectedConsultation.id}/messages/`)
        if (response.data && response.data.results) {
          return response.data.results
        }
        return Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error fetching messages:', error)
        return []
      }
    },
    enabled: !!selectedConsultation,
    refetchInterval: 5000,
  })

  useEffect(() => {
    if (messages) {
      scrollToBottom()
    }
  }, [messages])

  useEffect(() => {
    if (selectedConsultation && user) {
      socketService.joinConsultation(selectedConsultation.id)

      socketService.on('consultation_message', (data) => {
        queryClient.invalidateQueries(['consultation-messages', selectedConsultation.id])
      })

      socketService.on('typing', (data) => {
        setTypingUsers(prev => ({
          ...prev,
          [data.user_id]: data.is_typing
        }))
        setTimeout(() => {
          setTypingUsers(prev => ({
            ...prev,
            [data.user_id]: false
          }))
        }, 3000)
      })

      return () => {
        socketService.leaveConsultation(selectedConsultation.id)
      }
    }
  }, [selectedConsultation, user])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const sendMessageMutation = useMutation({
    mutationFn: async (data) => {
      console.log('Sending message data:', data)
      console.log('Consultation ID:', data.consultation, 'Type:', typeof data.consultation)

      // Ensure consultation ID is a number
      const payload = {
        consultation: parseInt(data.consultation),
        message: data.message,
        message_type: 'text',
        attachments: [],
      }

      console.log('Final payload:', payload)

      const response = await api.post('/messages/', payload)
      console.log('Message response:', response.data)
      return response.data
    },
    onSuccess: (data) => {
      console.log('Message sent successfully:', data)
      queryClient.invalidateQueries(['consultation-messages', selectedConsultation?.id])
      setMessage('')
      socketService.sendTyping(selectedConsultation.id, false)
      setIsTyping(false)
    },
    onError: (error) => {
      console.error('Error sending message:', error)
      console.error('Error response data:', error.response?.data)
      console.error('Error status:', error.response?.status)

      let errorMessage = 'Failed to send message'
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message
      }

      toast.error(errorMessage)
    },
  })

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, notes }) => {
      const response = await api.post(`/consultations/${id}/${status}/`, { notes })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['consultations'])
      toast.success('Consultation updated successfully')
    },
  })

  const handleSendMessage = () => {
    if (!message.trim()) {
      toast.error('Please enter a message')
      return
    }

    if (!selectedConsultation) {
      toast.error('Please select a consultation')
      return
    }

    console.log('Sending message for consultation:', selectedConsultation.id)
    console.log('Message content:', message)

    sendMessageMutation.mutate({
      consultation: selectedConsultation.id,
      message: message,
    })
  }

  const handleTyping = (e) => {
    const value = e.target.value
    setMessage(value)

    if (value.length > 0 && !isTyping) {
      setIsTyping(true)
      socketService.sendTyping(selectedConsultation.id, true)
    } else if (value.length === 0 && isTyping) {
      setIsTyping(false)
      socketService.sendTyping(selectedConsultation.id, false)
    }
  }

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-700',
      accepted: 'bg-blue-100 text-blue-700',
      in_progress: 'bg-purple-100 text-purple-700',
      completed: 'bg-green-100 text-green-700',
      cancelled: 'bg-red-100 text-red-700',
      rescheduled: 'bg-orange-100 text-orange-700',
      no_show: 'bg-gray-100 text-gray-700',
    }
    return colors[status] || 'bg-gray-100 text-gray-700'
  }

  const canAct = (status) => {
    if (user?.user_type === 'doctor') {
      return ['pending'].includes(status)
    }
    return ['accepted', 'in_progress'].includes(status) && user?.user_type === 'patient'
  }

  const isTypingVisible = () => {
    if (!selectedConsultation) return false
    const otherUserId = user?.user_type === 'patient'
      ? selectedConsultation.doctor
      : selectedConsultation.patient
    return typingUsers[otherUserId] || false
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="h-[calc(100vh-12rem)] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading consultations...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="h-[calc(100vh-12rem)] flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 font-medium">Error loading consultations</p>
          <p className="text-sm text-gray-500 mt-2">{error.message}</p>
          <button
            onClick={() => refetch()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  // Show empty state
  if (!consultations || consultations.length === 0) {
    return (
      <div className="h-[calc(100vh-12rem)] flex items-center justify-center">
        <div className="text-center">
          <ChatBubbleLeftRightIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-lg font-medium text-gray-600">No consultations yet</p>
          <p className="text-sm text-gray-400 mt-2">
            {user?.user_type === 'patient'
              ? 'Book a consultation with a doctor to get started'
              : 'Wait for patients to request consultations'}
          </p>
          {user?.user_type === 'patient' && (
            <button
              onClick={() => window.location.href = '/doctors'}
              className="mt-4 px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-300"
            >
              Find a Doctor
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-12rem)]">
      <div className="flex h-full gap-6">
        {/* Sidebar */}
        <div className="w-80 flex-shrink-0 bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Consultations</h2>
            <button
              onClick={() => setShowNewConsultation(!showNewConsultation)}
              className="p-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg transition-all duration-300"
            >
              <PlusIcon className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {consultations.map((consultation) => (
              <div
                key={consultation.id}
                onClick={() => setSelectedConsultation(consultation)}
                className={`p-4 border-b border-gray-100 cursor-pointer transition-all duration-200 hover:bg-gray-50 ${selectedConsultation?.id === consultation.id ? 'bg-blue-50' : ''
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">
                      {user?.user_type === 'patient'
                        ? `Dr. ${consultation.doctor_name || consultation.doctor}`
                        : consultation.patient_name || consultation.patient}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {consultation.title || 'No title'}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(consultation.status)}`}>
                    {consultation.status || 'pending'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {consultation.created_at ? new Date(consultation.created_at).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col">
          {selectedConsultation ? (
            <>
              {/* Header */}
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {user?.user_type === 'patient'
                      ? `Dr. ${selectedConsultation.doctor_name || selectedConsultation.doctor}`
                      : selectedConsultation.patient_name || selectedConsultation.patient}
                  </h3>
                  <p className="text-sm text-gray-500">{selectedConsultation.title || 'No title'}</p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedConsultation.status === 'accepted' && (
                    <button
                      onClick={() => {
                        console.log('Starting call for consultation:', selectedConsultation.id)
                        window.location.href = `/video-call/${selectedConsultation.id}`
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-all flex items-center gap-2"
                    >
                      <VideoCameraIcon className="w-4 h-4" />
                      Start Call
                    </button>
                  )}
                  {canAct(selectedConsultation.status) && (
                    <button
                      onClick={() => {
                        const action = user?.user_type === 'doctor' ? 'accept' : 'cancel'
                        updateStatusMutation.mutate({
                          id: selectedConsultation.id,
                          status: action,
                        })
                      }}
                      className={`px-4 py-2 rounded-lg font-medium transition-all ${user?.user_type === 'doctor'
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-red-600 text-white hover:bg-red-700'
                        }`}
                    >
                      {user?.user_type === 'doctor' ? 'Accept' : 'Cancel'}
                    </button>
                  )}
                  {selectedConsultation.status === 'in_progress' && (
                    <button
                      onClick={() => {
                        updateStatusMutation.mutate({
                          id: selectedConsultation.id,
                          status: 'complete',
                        })
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-all"
                    >
                      Complete
                    </button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages?.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender === user?.id ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${msg.sender === user?.id
                          ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                        }`}
                    >
                      {msg.sender !== user?.id && (
                        <p className="text-xs font-medium text-gray-500 mb-1">
                          {msg.sender_name || 'User'}
                        </p>
                      )}
                      <p className="text-sm">{msg.message}</p>
                      {msg.attachments?.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {msg.attachments.map((att, idx) => (
                            <a
                              key={idx}
                              href={att}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs underline opacity-80 hover:opacity-100"
                            >
                              Attachment {idx + 1}
                            </a>
                          ))}
                        </div>
                      )}
                      <p className="text-xs opacity-70 mt-1">
                        {msg.created_at ? new Date(msg.created_at).toLocaleTimeString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                ))}

                {isTypingVisible() && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 rounded-2xl px-4 py-2.5">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-gray-200">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={message}
                    onChange={handleTyping}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!message.trim()}
                    className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <PaperAirplaneIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8">
              <ChatBubbleLeftRightIcon className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-lg font-medium text-gray-600">Select a consultation</p>
              <p className="text-sm">Choose a conversation from the sidebar to start messaging</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}