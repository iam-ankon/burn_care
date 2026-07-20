import React, { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'
import { useCookies } from 'react-cookie'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [cookies, setCookie, removeCookie] = useCookies(['access_token', 'refresh_token'])

  useEffect(() => {
    const token = cookies.access_token
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      fetchUser()
    } else {
      setIsLoading(false)
    }
  }, [])

  const fetchUser = async () => {
    try {
      const response = await api.get('/users/me/')
      setUser(response.data)
    } catch (error) {
      console.error('Error fetching user:', error)
      if (error.response?.status === 401) {
        logout()
      }
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login/', { username, password })
      const { access, refresh, user } = response.data
      
      setCookie('access_token', access, { path: '/', maxAge: 3600 })
      setCookie('refresh_token', refresh, { path: '/', maxAge: 604800 })
      
      api.defaults.headers.common['Authorization'] = `Bearer ${access}`
      setUser(user)
      
      toast.success(`Welcome back, ${user.first_name || user.username}!`)
      return { success: true, user }
    } catch (error) {
      const message = error.response?.data?.error || 'Login failed. Please try again.'
      toast.error(message)
      return { success: false, error: message }
    }
  }

  const register = async (userData) => {
    try {
      // Make sure we're sending the right data format
      const response = await api.post('/auth/register/', userData)
      
      // If registration is successful but requires email verification
      if (response.data.message) {
        toast.success(response.data.message)
      } else {
        toast.success('Registration successful! Please check your email to verify your account.')
      }
      
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Registration error:', error)
      
      // Extract error messages from response
      let errorMessage = 'Registration failed. Please try again.'
      
      if (error.response) {
        const data = error.response.data
        
        if (typeof data === 'object') {
          // Handle Django REST Framework error format
          if (data.detail) {
            errorMessage = data.detail
          } else {
            const messages = Object.values(data).flat().join('\n')
            if (messages) {
              errorMessage = messages
            }
          }
        } else if (typeof data === 'string') {
          errorMessage = data
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your connection.'
      }
      
      toast.error(errorMessage)
      return { success: false, error: errorMessage }
    }
  }

  const logout = () => {
    removeCookie('access_token')
    removeCookie('refresh_token')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
    toast.success('Logged out successfully')
  }

  const updateUser = (updatedData) => {
    setUser(prev => ({ ...prev, ...updatedData }))
  }

  const value = {
    user,
    isLoading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!user
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}