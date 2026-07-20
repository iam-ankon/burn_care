import React, { useState, useEffect, useRef } from 'react'
import AgoraRTC from 'agora-rtc-sdk-ng'

export default function VideoCall({ appId, channel, token, uid, onLeave }) {
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [remoteUsers, setRemoteUsers] = useState([])
  
  const clientRef = useRef(null)
  const localVideoRef = useRef(null)
  const localAudioRef = useRef(null)

  useEffect(() => {
    initializeCall()
    
    return () => {
      leaveCall()
    }
  }, [])

  const initializeCall = async () => {
    try {
      const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' })
      clientRef.current = client

      await client.join(appId, channel, token, uid)

      const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks()
      
      if (localVideoRef.current) {
        videoTrack.play(localVideoRef.current)
      }
      
      await client.publish([audioTrack, videoTrack])

      client.on('user-published', async (user, mediaType) => {
        await client.subscribe(user, mediaType)
        
        if (mediaType === 'video') {
          setRemoteUsers(prev => [...prev, user])
        }
        
        if (mediaType === 'audio') {
          user.audioTrack?.play()
        }
      })

      client.on('user-unpublished', (user) => {
        setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid))
      })

      client.on('user-left', (user) => {
        setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid))
      })

    } catch (error) {
      console.error('Error initializing call:', error)
    }
  }

  const toggleMute = () => {
    if (clientRef.current) {
      const audioTrack = clientRef.current.localTracks.find(t => t.trackMediaType === 'audio')
      if (audioTrack) {
        audioTrack.setEnabled(isMuted)
        setIsMuted(!isMuted)
      }
    }
  }

  const toggleVideo = () => {
    if (clientRef.current) {
      const videoTrack = clientRef.current.localTracks.find(t => t.trackMediaType === 'video')
      if (videoTrack) {
        videoTrack.setEnabled(isVideoOff)
        setIsVideoOff(!isVideoOff)
      }
    }
  }

  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenTrack = await AgoraRTC.createScreenVideoTrack()
        const videoTrack = clientRef.current.localTracks.find(t => t.trackMediaType === 'video')
        
        await clientRef.current.unpublish(videoTrack)
        await clientRef.current.publish(screenTrack)
        
        screenTrack.play(localVideoRef.current)
        setIsScreenSharing(true)
      } catch (error) {
        console.error('Error sharing screen:', error)
      }
    } else {
      try {
        const cameraTrack = await AgoraRTC.createCameraVideoTrack()
        const screenTrack = clientRef.current.localTracks.find(t => t.trackMediaType === 'video')
        
        await clientRef.current.unpublish(screenTrack)
        screenTrack.close()
        
        await clientRef.current.publish(cameraTrack)
        cameraTrack.play(localVideoRef.current)
        
        setIsScreenSharing(false)
      } catch (error) {
        console.error('Error stopping screen share:', error)
      }
    }
  }

  const leaveCall = async () => {
    try {
      if (clientRef.current) {
        await clientRef.current.leave()
        onLeave?.()
      }
    } catch (error) {
      console.error('Error leaving call:', error)
    }
  }

  return (
    <div className="h-full bg-gray-900 rounded-2xl overflow-hidden relative">
      {/* Video Grid */}
      <div className="grid grid-cols-2 gap-2 h-full p-2">
        {/* Local Video */}
        <div className="relative bg-gray-800 rounded-xl overflow-hidden">
          <div ref={localVideoRef} className="w-full h-full" />
          <div className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
            You {isMuted && '🔇'} {isVideoOff && '📷'}
          </div>
        </div>
        
        {/* Remote Videos */}
        {remoteUsers.map((user) => (
          <div key={user.uid} className="relative bg-gray-800 rounded-xl overflow-hidden">
            <div id={`remote-${user.uid}`} className="w-full h-full" />
            <div className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
              User {user.uid}
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/50 backdrop-blur-lg rounded-2xl p-3">
        <button
          onClick={toggleMute}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
            isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-700 hover:bg-gray-600'
          }`}
        >
          {isMuted ? '🔇' : '🎤'}
        </button>
        
        <button
          onClick={toggleVideo}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
            isVideoOff ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-700 hover:bg-gray-600'
          }`}
        >
          {isVideoOff ? '📷❌' : '📷'}
        </button>
        
        <button
          onClick={toggleScreenShare}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
            isScreenSharing ? 'bg-blue-500 hover:bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'
          }`}
        >
          🖥️
        </button>
        
        <button
          onClick={leaveCall}
          className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all"
        >
          📞
        </button>
      </div>
    </div>
  )
}