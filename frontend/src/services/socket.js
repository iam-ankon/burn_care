import { io } from 'socket.io-client'

class SocketService {
  constructor() {
    this.socket = null
    this.listeners = {}
    this.isConnected = false
    this.isEnabled = true // Keep enabled by default
  }

  connect(userId) {
    if (!this.isEnabled) {
      console.log('WebSocket is disabled')
      return null
    }

    if (this.socket && this.socket.connected) {
      return this.socket
    }

    try {
      const token = document.cookie
        .split('; ')
        .find(row => row.startsWith('access_token='))
        ?.split('=')[1]

      if (!token) {
        console.warn('No access token found, WebSocket not connecting')
        return null
      }

      const wsUrl = import.meta.env.VITE_WEBSOCKET_URL || 'ws://localhost:8000'
      
      // Connect to the notification endpoint specifically
      this.socket = io(wsUrl, {
        path: `/ws/notifications/${userId}`,
        query: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 1000,
        timeout: 10000,
        forceNew: true,
      })

      this.socket.on('connect', () => {
        console.log('WebSocket connected')
        this.isConnected = true
      })

      this.socket.on('disconnect', (reason) => {
        console.log('WebSocket disconnected:', reason)
        this.isConnected = false
      })

      this.socket.on('connect_error', (error) => {
        console.warn('WebSocket connection error:', error.message)
        this.isConnected = false
      })

      this.socket.on('error', (error) => {
        console.error('WebSocket error:', error)
      })

      // Setup event listeners
      this.socket.on('notification', (data) => {
        if (this.listeners.notification) {
          this.listeners.notification(data)
        }
      })

      this.socket.on('consultation_message', (data) => {
        if (this.listeners.consultation_message) {
          this.listeners.consultation_message(data)
        }
      })

      this.socket.on('typing', (data) => {
        if (this.listeners.typing) {
          this.listeners.typing(data)
        }
      })

      return this.socket
    } catch (error) {
      console.warn('Socket connection failed:', error.message)
      return null
    }
  }

  disconnect() {
    if (this.socket) {
      try {
        this.socket.disconnect()
        this.socket = null
        this.isConnected = false
      } catch (error) {
        console.error('Socket disconnect error:', error)
      }
    }
  }

  on(event, callback) {
    this.listeners[event] = callback
  }

  off(event) {
    delete this.listeners[event]
  }

  emit(event, data) {
    if (this.socket && this.socket.connected) {
      this.socket.emit(event, data)
    } else {
      console.warn('Socket not connected, cannot emit:', event)
    }
  }

  joinConsultation(consultationId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('join_consultation', { consultation_id: consultationId })
    }
  }

  leaveConsultation(consultationId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('leave_consultation', { consultation_id: consultationId })
    }
  }

  sendMessage(consultationId, message, attachments = []) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('send_message', {
        consultation_id: consultationId,
        message,
        attachments,
      })
    }
  }

  sendTyping(consultationId, isTyping) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('typing', {
        consultation_id: consultationId,
        is_typing: isTyping,
      })
    }
  }
}

export const socketService = new SocketService()