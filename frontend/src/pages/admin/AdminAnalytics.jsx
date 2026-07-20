import React from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import {
  UserGroupIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon
} from '@heroicons/react/24/outline'

const StatCard = ({ title, value, icon: Icon, color, change, changeType }) => (
  <div className="bg-white rounded-2xl p-6 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
        {change && (
          <p className={`text-xs mt-1 flex items-center gap-1 ${
            changeType === 'increase' ? 'text-green-600' : 'text-red-600'
          }`}>
            {changeType === 'increase' ? (
              <ArrowTrendingUpIcon className="w-3 h-3" />
            ) : (
              <ArrowTrendingDownIcon className="w-3 h-3" />
            )}
            {change}% this month
          </p>
        )}
      </div>
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
)

export default function AdminAnalytics() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const response = await api.get('/dashboard/stats/')
      return response.data
    },
  })
  
  const statsData = [
    { title: 'Total Users', value: (stats?.total_patients || 0) + (stats?.total_doctors || 0), icon: UserGroupIcon, color: 'from-blue-500 to-blue-600', change: 12, changeType: 'increase' },
    { title: 'Consultations', value: stats?.total_consultations || 0, icon: ChatBubbleLeftRightIcon, color: 'from-green-500 to-green-600', change: 8, changeType: 'increase' },
    { title: 'Documents', value: stats?.total_documents || 0, icon: DocumentTextIcon, color: 'from-purple-500 to-purple-600', change: 5, changeType: 'increase' },
    { title: 'Revenue', value: `$${stats?.total_revenue || 0}`, icon: CurrencyDollarIcon, color: 'from-emerald-500 to-emerald-600', change: 15, changeType: 'increase' },
  ]
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-500">Platform overview and statistics</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsData.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>
      
      {/* Charts placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Consultations Overview</h3>
          <div className="h-64 bg-gray-100 rounded-xl flex items-center justify-center text-gray-400">
            Chart placeholder - Add your preferred chart library
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trends</h3>
          <div className="h-64 bg-gray-100 rounded-xl flex items-center justify-center text-gray-400">
            Chart placeholder - Add your preferred chart library
          </div>
        </div>
      </div>
      
      {/* Recent Activity */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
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
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  activity.type === 'consultation' ? 'bg-blue-100 text-blue-700' :
                  activity.type === 'payment' ? 'bg-green-100 text-green-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {activity.type}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}