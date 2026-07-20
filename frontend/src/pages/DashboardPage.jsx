import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import {
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ArrowTrendingUpIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline'
import { Link } from 'react-router-dom'

const StatCard = ({ title, value, icon: Icon, color, trend, subtitle }) => (
  <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 card-hover">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        {subtitle && (
          <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        )}
        {trend && (
          <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
            <ArrowTrendingUpIcon className="w-3 h-3" />
            {trend}% this month
          </p>
        )}
      </div>
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
)

export default function DashboardPage() {
  const { user } = useAuth()


  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      try {
        const response = await api.get('/dashboard/stats/')
        return response.data
      } catch (error) {
        console.error('Dashboard stats error:', error)
        // Return default empty stats
        return {
          total_consultations: 0,
          active_consultations: 0,
          pending_consultations: 0,
          completed_consultations: 0,
          total_doctors: 0,
          total_patients: 0,
          total_documents: 0,
          total_revenue: 0,
          recent_activities: []
        }
      }
    },
    retry: 1,
  })

  const getStatsConfig = () => {
    if (user?.user_type === 'patient') {
      return [
        { title: 'Total Consultations', value: stats?.total_consultations || 0, icon: ChatBubbleLeftRightIcon, color: 'from-blue-500 to-blue-600' },
        { title: 'Active Consultations', value: stats?.active_consultations || 0, icon: ClockIcon, color: 'from-green-500 to-green-600' },
        { title: 'Pending', value: stats?.pending_consultations || 0, icon: ExclamationCircleIcon, color: 'from-yellow-500 to-yellow-600' },
        { title: 'Completed', value: stats?.completed_consultations || 0, icon: CheckCircleIcon, color: 'from-purple-500 to-purple-600' },
        { title: 'Documents', value: stats?.total_documents || 0, icon: DocumentTextIcon, color: 'from-indigo-500 to-indigo-600' },
        { title: 'Total Spent', value: `$${stats?.total_revenue || 0}`, icon: CurrencyDollarIcon, color: 'from-emerald-500 to-emerald-600' },
      ]
    } else if (user?.user_type === 'doctor') {
      return [
        { title: 'Total Patients', value: stats?.total_patients || 0, icon: UserGroupIcon, color: 'from-blue-500 to-blue-600' },
        { title: 'Active Consultations', value: stats?.active_consultations || 0, icon: ClockIcon, color: 'from-green-500 to-green-600' },
        { title: 'Pending', value: stats?.pending_consultations || 0, icon: ExclamationCircleIcon, color: 'from-yellow-500 to-yellow-600' },
        { title: 'Completed', value: stats?.completed_consultations || 0, icon: CheckCircleIcon, color: 'from-purple-500 to-purple-600' },
        { title: 'Documents', value: stats?.total_documents || 0, icon: DocumentTextIcon, color: 'from-indigo-500 to-indigo-600' },
        { title: 'Revenue', value: `$${stats?.total_revenue || 0}`, icon: CurrencyDollarIcon, color: 'from-emerald-500 to-emerald-600' },
      ]
    } else {
      return [
        { title: 'Total Users', value: (stats?.total_patients || 0) + (stats?.total_doctors || 0), icon: UserGroupIcon, color: 'from-blue-500 to-blue-600' },
        { title: 'Total Consultations', value: stats?.total_consultations || 0, icon: ChatBubbleLeftRightIcon, color: 'from-green-500 to-green-600' },
        { title: 'Total Revenue', value: `$${stats?.total_revenue || 0}`, icon: CurrencyDollarIcon, color: 'from-emerald-500 to-emerald-600' },
        { title: 'Total Documents', value: stats?.total_documents || 0, icon: DocumentTextIcon, color: 'from-purple-500 to-purple-600' },
        { title: 'Active Sessions', value: stats?.active_consultations || 0, icon: ClockIcon, color: 'from-yellow-500 to-yellow-600' },
        { title: 'Pending', value: stats?.pending_consultations || 0, icon: ExclamationCircleIcon, color: 'from-orange-500 to-orange-600' },
      ]
    }
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 rounded-3xl p-8 text-white">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold">
            Welcome back, {user?.first_name || user?.username}!
          </h1>
          <p className="text-blue-100 mt-2 max-w-xl">
            {user?.user_type === 'patient' && 'Your health journey matters. Connect with expert burn care specialists today.'}
            {user?.user_type === 'doctor' && 'Your expertise saves lives. Manage your consultations and patients efficiently.'}
            {user?.user_type === 'admin' && 'Monitor and manage the platform. You have full control over the system.'}
          </p>
        </div>
        <div className="absolute right-0 top-0 -translate-y-1/2 translate-x-1/2">
          <div className="w-64 h-64 rounded-full bg-white/10 blur-3xl" />
        </div>
        <div className="absolute left-1/4 bottom-0 translate-y-1/2">
          <div className="w-48 h-48 rounded-full bg-white/5 blur-2xl" />
        </div>
      </div>

      {/* Stats Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 shadow-sm animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-24 mb-4" />
              <div className="h-8 bg-gray-200 rounded w-16" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {getStatsConfig().map((stat, index) => (
            <StatCard key={index} {...stat} />
          ))}
        </div>
      )}

      {/* Recent Activities */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Recent Activities</h2>
          <Link to="/consultations" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            View all →
          </Link>
        </div>
        <div className="divide-y divide-gray-100">
          {stats?.recent_activities?.slice(0, 5).map((activity, index) => (
            <div key={index} className="px-6 py-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{activity.message}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(activity.timestamp).toLocaleString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${activity.type === 'consultation' ? 'bg-blue-100 text-blue-700' :
                    activity.type === 'payment' ? 'bg-green-100 text-green-700' :
                      'bg-gray-100 text-gray-700'
                  }`}>
                  {activity.type}
                </span>
              </div>
            </div>
          ))}
          {(!stats?.recent_activities || stats.recent_activities.length === 0) && (
            <div className="px-6 py-8 text-center text-gray-500">
              No recent activities
            </div>
          )}
        </div>
      </div>
    </div>
  )
}