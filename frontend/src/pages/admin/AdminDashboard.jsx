import React from 'react'
import { Routes, Route } from 'react-router-dom'
import AdminAnalytics from './AdminAnalytics'
import AdminUsers from './AdminUsers'
import AdminSettings from './AdminSettings'

export default function AdminDashboard() {
  return (
    <Routes>
      <Route index element={<AdminAnalytics />} />
      <Route path="users" element={<AdminUsers />} />
      <Route path="analytics" element={<AdminAnalytics />} />
      <Route path="settings" element={<AdminSettings />} />
    </Routes>
  )
}