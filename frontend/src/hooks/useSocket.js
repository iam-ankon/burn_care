import { useEffect, useState } from 'react'
import { socketService } from '../services/socket'
import { useAuth } from './useAuth'

export const useSocket = () => {
  const { user } = useAuth()
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (user) {
      const socket = socketService.connect(user.id)
      
      socket.on('connect', () => {
        setIsConnected(true)
      })

      socket.on('disconnect', () => {
        setIsConnected(false)
      })

      return () => {
        socketService.disconnect()
      }
    }
  }, [user])

  return { socketService, isConnected }
}