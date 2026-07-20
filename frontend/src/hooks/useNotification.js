import { useState, useEffect } from 'react'
import { useSocket } from './useSocket'
import toast from 'react-hot-toast'

export const useNotification = () => {
  const { socketService, isConnected } = useSocket()
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    if (isConnected) {
      socketService.on('notification', (data) => {
        setNotifications(prev => [data, ...prev])
        
        // Show toast notification
        toast(data.message, {
          icon: '🔔',
          duration: 5000,
        })
      })
    }

    return () => {
      socketService.off('notification')
    }
  }, [isConnected])

  return { notifications }
}