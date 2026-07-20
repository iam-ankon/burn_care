import React, { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BellIcon } from '@heroicons/react/24/outline'
import { Menu, Transition } from '@headlessui/react'
import { Fragment } from 'react'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { formatDistanceToNow } from 'date-fns'

export default function NotificationBell() {
  const { user } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState([])

  const { data, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      try {
        const response = await api.get('/notifications/')
        return response.data || []
      } catch (error) {
        console.error('Error fetching notifications:', error)
        return []
      }
    },
    enabled: !!user,
    refetchInterval: 30000,
  })

  useEffect(() => {
    if (data && Array.isArray(data)) {
      setNotifications(data)
      setUnreadCount(data.filter(n => !n.is_read).length)
    } else {
      setNotifications([])
      setUnreadCount(0)
    }
  }, [data])

  // Polling only - No WebSocket
  useEffect(() => {
    if (user) {
      const interval = setInterval(() => {
        refetch()
      }, 30000)
      
      return () => clearInterval(interval)
    }
  }, [user, refetch])

  const markAsRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/mark_read/`)
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      await api.post('/notifications/mark_all_read/')
      setNotifications(prev => 
        prev.map(n => ({ ...n, is_read: true }))
      )
      setUnreadCount(0)
    } catch (error) {
      console.error('Error marking all as read:', error)
    }
  }

  const getNotificationColor = (type) => {
    const colors = {
      consultation: 'bg-blue-100 text-blue-600',
      message: 'bg-green-100 text-green-600',
      appointment: 'bg-purple-100 text-purple-600',
      document: 'bg-yellow-100 text-yellow-600',
      system: 'bg-gray-100 text-gray-600',
      payment: 'bg-emerald-100 text-emerald-600',
      reminder: 'bg-orange-100 text-orange-600',
    }
    return colors[type] || 'bg-gray-100 text-gray-600'
  }

  return (
    <Menu as="div" className="relative">
      <Menu.Button className="p-2 rounded-lg hover:bg-gray-100 transition-all relative">
        <BellIcon className="w-5 h-5 text-gray-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center border-2 border-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Menu.Button>

      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute right-0 mt-2 w-96 max-h-[32rem] overflow-y-auto bg-white rounded-2xl shadow-xl border border-gray-100 focus:outline-none z-50">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Mark all as read
              </button>
            )}
          </div>
          
          <div className="divide-y divide-gray-100">
            {notifications && notifications.length > 0 ? (
              notifications.slice(0, 20).map((notification) => (
                <Menu.Item key={notification.id}>
                  {({ close }) => (
                    <div
                      className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                        !notification.is_read ? 'bg-blue-50/50' : ''
                      }`}
                      onClick={() => {
                        if (!notification.is_read) {
                          markAsRead(notification.id)
                        }
                        if (notification.link) {
                          window.location.href = notification.link
                        }
                        close()
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-full ${getNotificationColor(notification.type)} flex items-center justify-center flex-shrink-0`}>
                          <BellIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">
                            {notification.title}
                          </p>
                          <p className="text-sm text-gray-600 truncate">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <span className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-2" />
                        )}
                      </div>
                    </div>
                  )}
                </Menu.Item>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">
                <BellIcon className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-sm">No notifications yet</p>
                <p className="text-xs mt-1">We'll notify you when something happens</p>
              </div>
            )}
          </div>
        </Menu.Items>
      </Transition>
    </Menu>
  )
}