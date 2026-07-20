import React from 'react'

export default function LoadingSpinner({ size = 'md', fullScreen = false, text = 'Loading...' }) {
  const sizes = {
    sm: 'h-6 w-6',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
    xl: 'h-24 w-24',
  }

  const spinner = (
    <div className="flex flex-col items-center gap-4">
      <div className={`${sizes[size]} animate-spin rounded-full border-4 border-blue-500 border-t-transparent`} />
      {text && <p className="text-gray-500 font-medium">{text}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        {spinner}
      </div>
    )
  }

  return spinner
}