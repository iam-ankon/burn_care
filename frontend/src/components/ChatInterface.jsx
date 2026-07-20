import React, { useState, useRef, useEffect } from 'react'
import { PaperAirplaneIcon, PhotoIcon, DocumentIcon } from '@heroicons/react/24/outline'
import { useDropzone } from 'react-dropzone'

export default function ChatInterface({ messages, onSendMessage, onUpload, isTyping, currentUser }) {
  const [message, setMessage] = useState('')
  const [files, setFiles] = useState([])
  const messagesEndRef = useRef(null)

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const { getRootProps, getInputProps } = useDropzone({
    onDrop: (acceptedFiles) => {
      setFiles(acceptedFiles)
      onUpload(acceptedFiles)
    },
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png'],
      'application/pdf': ['.pdf'],
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (message.trim()) {
      onSendMessage(message)
      setMessage('')
    }
  }

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages?.map((msg, index) => (
          <div
            key={msg.id || index}
            className={`flex ${msg.sender === currentUser?.id ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                msg.sender === currentUser?.id
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              {msg.sender !== currentUser?.id && (
                <p className="text-xs font-medium text-gray-500 mb-1">
                  {msg.sender_name || 'User'}
                </p>
              )}
              <p className="text-sm">{msg.message}</p>
              {msg.attachments?.length > 0 && (
                <div className="mt-2 space-y-1">
                  {msg.attachments.map((att, idx) => (
                    <a
                      key={idx}
                      href={att}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs underline opacity-80 hover:opacity-100 block"
                    >
                      📎 Attachment {idx + 1}
                    </a>
                  ))}
                </div>
              )}
              <p className="text-xs opacity-70 mt-1">
                {formatTime(msg.created_at)}
              </p>
            </div>
          </div>
        ))}
        
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-2xl px-4 py-2.5">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <div className="flex-1 flex items-center gap-2 bg-gray-100 rounded-xl px-3">
            <button
              type="button"
              {...getRootProps()}
              className="p-2 hover:bg-gray-200 rounded-lg transition-all"
            >
              <input {...getInputProps()} />
              <PhotoIcon className="w-5 h-5 text-gray-500" />
            </button>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 py-2.5 bg-transparent focus:outline-none text-gray-900 placeholder-gray-500"
            />
          </div>
          <button
            type="submit"
            disabled={!message.trim()}
            className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  )
}