import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import AgoraRTC from 'agora-rtc-sdk-ng'
import {
  VideoCameraIcon,
  VideoCameraSlashIcon,
  MicrophoneIcon,
  PhoneIcon,
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  SpeakerXMarkIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

export default function VideoCallPage() {
  const { roomId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [isCallActive, setIsCallActive] = useState(true)
  const [showChat, setShowChat] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [remoteUsers, setRemoteUsers] = useState([])
  const [connectionState, setConnectionState] = useState('connecting')
  const [error, setError] = useState(null)
  const [participants, setParticipants] = useState([])

  const localVideoRef = useRef(null)
  const clientRef = useRef(null)
  const localTrackRef = useRef({})
  const timerRef = useRef(null)
  const isLeavingRef = useRef(false)

  console.log('🟢 VideoCallPage mounted with roomId:', roomId)

  useEffect(() => {
    initializeCall()
    return () => {
      if (!isLeavingRef.current) {
        leaveCall()
      }
    }
  }, [roomId])

  useEffect(() => {
    if (isCallActive) {
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1)
      }, 1000)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [isCallActive])

  const initializeCall = async () => {
    try {
      setIsLoading(true)
      setError(null)
      console.log('🚀 Starting video call for consultation:', roomId)

      // Get consultation details
      const consultationResponse = await api.get(`/consultations/${roomId}/`)
      const consultation = consultationResponse.data
      console.log('📋 Consultation details:', consultation)

      // Create video session and get token
      const videoSessionResponse = await api.post(`/consultations/${roomId}/start_video/`)
      console.log('🎥 Video session response:', videoSessionResponse.data)

      const { room_name, app_id, token, consultation_id } = videoSessionResponse.data

      if (!app_id || app_id === 'null' || app_id === '') {
        console.error('❌ Agora App ID is not configured')
        toast.error('Video call is not configured.')
        setError('Video call not configured')
        setIsLoading(false)
        return
      }

      console.log('📱 Agora App ID:', app_id)
      console.log('🏠 Room name:', room_name)
      console.log('🔑 Token:', token ? '✅ Token generated' : '⚠️ No token')

      // Initialize Agora client
      const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' })
      clientRef.current = client

      // Set up event listeners BEFORE joining
      client.on('user-published', async (remoteUser, mediaType) => {
        console.log(`👤 User ${remoteUser.uid} published ${mediaType}`)
        await client.subscribe(remoteUser, mediaType)

        if (mediaType === 'video') {
          setRemoteUsers(prev => [...prev, remoteUser])

          // Create video container for remote user
          const remoteContainer = document.createElement('div')
          remoteContainer.id = `remote-${remoteUser.uid}`
          remoteContainer.className = 'relative bg-gray-800 rounded-2xl overflow-hidden shadow-2xl border border-gray-700 h-full'

          const remoteVideos = document.getElementById('remote-videos')
          if (remoteVideos) {
            remoteVideos.innerHTML = ''
            remoteVideos.appendChild(remoteContainer)
          }

          remoteUser.videoTrack.play(remoteContainer)

          // Add user label
          const label = document.createElement('div')
          label.className = 'absolute bottom-4 left-4 bg-black/70 backdrop-blur-sm text-white text-sm px-4 py-2 rounded-xl border border-white/10'
          label.textContent = `Dr. ${consultation.doctor_name || 'Doctor'}`
          remoteContainer.appendChild(label)

          // Add live indicator
          const liveIndicator = document.createElement('div')
          liveIndicator.className = 'absolute top-3 right-3'
          liveIndicator.innerHTML = `
            <span class="text-xs text-green-400 bg-green-400/20 px-2 py-0.5 rounded-full border border-green-400/30">
              Live
            </span>
          `
          remoteContainer.appendChild(liveIndicator)

          setParticipants(prev => [...prev, `Dr. ${consultation.doctor_name || 'Doctor'}`])
          toast.success('Doctor joined the call!', { duration: 3000 })
        }

        if (mediaType === 'audio') {
          remoteUser.audioTrack.play()
        }
      })

      client.on('user-unpublished', (remoteUser) => {
        console.log(`👤 User ${remoteUser.uid} unpublished`)
        const container = document.getElementById(`remote-${remoteUser.uid}`)
        if (container) {
          container.remove()
        }
        setRemoteUsers(prev => prev.filter(u => u.uid !== remoteUser.uid))
      })

      client.on('user-left', (remoteUser) => {
        console.log(`👤 User ${remoteUser.uid} left`)
        const container = document.getElementById(`remote-${remoteUser.uid}`)
        if (container) {
          container.remove()
        }
        setRemoteUsers(prev => prev.filter(u => u.uid !== remoteUser.uid))
        toast.info('Doctor has left the call')
        setParticipants(prev => prev.filter(p => !p.includes('Doctor')))

        // Show waiting message
        const remoteVideos = document.getElementById('remote-videos')
        if (remoteVideos && remoteVideos.children.length === 0) {
          remoteVideos.innerHTML = `
            <div class="flex items-center justify-center h-full bg-gray-800 rounded-2xl">
              <div class="text-center text-gray-500">
                <div class="text-6xl mb-4">👤</div>
                <p class="text-lg font-medium text-gray-400">Waiting for doctor...</p>
                <p class="text-sm text-gray-500">The doctor will join shortly</p>
              </div>
            </div>
          `
        }
      })

      // Join the channel with the token
      console.log('🔗 Joining channel...')
      await client.join(app_id, room_name, token || null, user?.id)
      console.log('✅ Joined channel successfully')

      // Create local tracks
      const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks()
      localTrackRef.current = { audioTrack, videoTrack }

      // Play local video
      if (localVideoRef.current) {
        console.log('📹 Playing local video')
        videoTrack.play(localVideoRef.current)
      }

      // Publish tracks
      await client.publish([audioTrack, videoTrack])
      console.log('✅ Published local tracks')

      setIsCallActive(true)
      setConnectionState('connected')
      setIsLoading(false)
      setParticipants([user?.first_name || 'You'])

      toast.success('Connected to video call!', { duration: 3000 })

    } catch (error) {
      console.error('❌ Error initializing call:', error)
      setIsLoading(false)
      setConnectionState('failed')
      setError(error.message || 'Failed to start video call')
      toast.error('Failed to start video call')
    }
  }

  const leaveCall = async () => {
    if (isLeavingRef.current) return
    isLeavingRef.current = true

    setIsCallActive(false)
    clearInterval(timerRef.current)

    try {
      if (localTrackRef.current.audioTrack) {
        localTrackRef.current.audioTrack.close()
      }
      if (localTrackRef.current.videoTrack) {
        localTrackRef.current.videoTrack.close()
      }

      if (clientRef.current) {
        await clientRef.current.leave()
      }
      console.log('✅ Left call successfully')
    } catch (error) {
      console.error('Error leaving call:', error)
    }

    navigate('/consultations')
  }

  const toggleMute = () => {
    if (localTrackRef.current.audioTrack) {
      if (isMuted) {
        localTrackRef.current.audioTrack.setEnabled(true)
      } else {
        localTrackRef.current.audioTrack.setEnabled(false)
      }
      setIsMuted(!isMuted)
      toast.info(isMuted ? '🎤 Microphone unmuted' : '🔇 Microphone muted')
    }
  }

  const toggleVideo = () => {
    if (localTrackRef.current.videoTrack) {
      if (isVideoOff) {
        localTrackRef.current.videoTrack.setEnabled(true)
      } else {
        localTrackRef.current.videoTrack.setEnabled(false)
      }
      setIsVideoOff(!isVideoOff)
      toast.info(isVideoOff ? '📷 Camera on' : '📷 Camera off')
    }
  }

  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenTrack = await AgoraRTC.createScreenVideoTrack()
        const videoTrack = localTrackRef.current.videoTrack

        await clientRef.current.unpublish(videoTrack)
        await clientRef.current.publish(screenTrack)

        screenTrack.play(localVideoRef.current)

        localTrackRef.current.videoTrack = screenTrack
        setIsScreenSharing(true)
        toast.success('🖥️ Screen sharing started')
      } catch (error) {
        console.error('Error sharing screen:', error)
        toast.error('Failed to share screen')
      }
    } else {
      try {
        const cameraTrack = await AgoraRTC.createCameraVideoTrack()
        const screenTrack = localTrackRef.current.videoTrack

        await clientRef.current.unpublish(screenTrack)
        screenTrack.close()

        await clientRef.current.publish(cameraTrack)
        cameraTrack.play(localVideoRef.current)

        localTrackRef.current.videoTrack = cameraTrack
        setIsScreenSharing(false)
        toast.success('🖥️ Screen sharing stopped')
      } catch (error) {
        console.error('Error stopping screen share:', error)
        toast.error('Failed to stop screen sharing')
      }
    }
  }

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 z-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-blue-500 border-t-transparent mx-auto"></div>
          <p className="mt-6 text-white text-lg font-semibold">Connecting to video call...</p>
          <p className="text-sm text-gray-400 mt-2">Room: {roomId}</p>
        </div>
      </div>
    )
  }

  if (connectionState === 'failed') {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 z-50">
        <div className="text-center max-w-md mx-4">
          <div className="text-6xl mb-4">😅</div>
          <h2 className="text-2xl font-bold text-white mb-2">Connection Failed</h2>
          <p className="text-gray-400 mb-6">{error || 'Unable to establish video call.'}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => {
                setConnectionState('connecting')
                setIsLoading(true)
                setError(null)
                initializeCall()
              }}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl transition-all"
            >
              Retry
            </button>
            <button
              onClick={() => navigate('/consultations')}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-gray-900 to-gray-800 z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-black/30 backdrop-blur-sm border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
            <span className="text-white text-sm font-bold">📹</span>
          </div>
          <div>
            <h2 className="text-white font-semibold">Video Call</h2>
            <p className="text-xs text-gray-400">Room: {roomId}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-white text-sm">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            <span className="text-gray-300">{formatDuration(callDuration)}</span>
          </div>
          <div className="flex items-center gap-2">
            {participants.map((p, i) => (
              <span key={i} className="text-xs text-gray-300 bg-white/10 px-2 py-1 rounded-full">
                {p}
              </span>
            ))}
          </div>
          <button
            onClick={leaveCall}
            className="px-4 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2"
          >
            <PhoneIcon className="w-4 h-4 rotate-135" />
            End Call
          </button>
        </div>
      </div>

      {/* Video Grid */}
      <div className="flex-1 p-4">
        <div className="grid grid-cols-2 gap-4 h-full">
          {/* Local Video */}
          <div className="relative bg-gray-800 rounded-2xl overflow-hidden shadow-2xl border border-gray-700">
            <div
              ref={localVideoRef}
              className="w-full h-full bg-gray-900"
            />
            <div className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-sm text-white text-sm px-4 py-2 rounded-xl flex items-center gap-2 border border-white/10">
              <span className="font-medium">{user?.first_name || 'You'}</span>
              {isMuted && <span className="text-red-400">🔇</span>}
              {isVideoOff && <span className="text-red-400">📷</span>}
              <span className="text-xs text-gray-400">(You)</span>
            </div>
            <div className="absolute top-3 right-3">
              <span className="text-xs text-green-400 bg-green-400/20 px-2 py-0.5 rounded-full border border-green-400/30">
                Live
              </span>
            </div>
          </div>

          {/* Remote Video */}
          <div id="remote-videos" className="relative bg-gray-800 rounded-2xl overflow-hidden shadow-2xl border border-gray-700">
            {remoteUsers.length === 0 && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center text-gray-500">
                  <div className="text-6xl mb-4">👤</div>
                  <p className="text-lg font-medium text-gray-400">Waiting for doctor...</p>
                  <p className="text-sm text-gray-500">The doctor will join shortly</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Call Controls */}
      <div className="pb-6">
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={toggleMute}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all transform hover:scale-105 ${isMuted ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30' : 'bg-gray-700 hover:bg-gray-600 shadow-lg shadow-gray-700/30'
              }`}
          >
            {isMuted ? <SpeakerXMarkIcon className="w-7 h-7 text-white" /> : <MicrophoneIcon className="w-7 h-7 text-white" />}
          </button>

          <button
            onClick={toggleVideo}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all transform hover:scale-105 ${isVideoOff ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30' : 'bg-gray-700 hover:bg-gray-600 shadow-lg shadow-gray-700/30'
              }`}
          >
            {isVideoOff ? <VideoCameraSlashIcon className="w-7 h-7 text-white" /> : <VideoCameraIcon className="w-7 h-7 text-white" />}
          </button>

          <button
            onClick={toggleScreenShare}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all transform hover:scale-105 ${isScreenSharing ? 'bg-blue-500 hover:bg-blue-600 shadow-lg shadow-blue-500/30' : 'bg-gray-700 hover:bg-gray-600 shadow-lg shadow-gray-700/30'
              }`}
          >
            <UserGroupIcon className="w-7 h-7 text-white" />
          </button>

          <button
            onClick={leaveCall}
            className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all transform hover:scale-105 shadow-lg shadow-red-500/30"
          >
            <PhoneIcon className="w-7 h-7 text-white rotate-135" />
          </button>

          <button
            onClick={() => setShowChat(!showChat)}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all transform hover:scale-105 ${showChat ? 'bg-blue-500 hover:bg-blue-600 shadow-lg shadow-blue-500/30' : 'bg-gray-700 hover:bg-gray-600 shadow-lg shadow-gray-700/30'
              }`}
          >
            <ChatBubbleLeftRightIcon className="w-7 h-7 text-white" />
          </button>
        </div>

        <div className="mt-4 text-center">
          <span className="bg-black/50 backdrop-blur-sm text-white text-sm px-6 py-2 rounded-full border border-white/10">
            {formatDuration(callDuration)}
          </span>
        </div>
      </div>

      {/* Chat Sidebar */}
      {showChat && (
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-white shadow-2xl flex flex-col">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <ChatBubbleLeftRightIcon className="w-5 h-5 text-blue-500" />
              Call Chat
            </h3>
            <button onClick={() => setShowChat(false)} className="text-gray-500 hover:text-gray-700">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="text-center text-sm text-gray-400 py-8">
              <ChatBubbleLeftRightIcon className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p>Chat messages will appear here</p>
            </div>
          </div>
          <div className="p-4 border-t border-gray-200">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Type a message..."
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all">
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}