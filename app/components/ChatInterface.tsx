'use client'

import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism'
import { Send, Loader2, Code2 } from 'lucide-react'

interface Message {
  id?: number
  role: 'user' | 'assistant'
  content: string
  isCode?: boolean
  codeOutput?: any
  createdAt?: string
}

interface ChatInterfaceProps {
  sessionId: string
  token: string | null
  isAuthenticated: boolean
  onRequiresLogin: () => void
}

export default function ChatInterface({
  sessionId,
  token,
  isAuthenticated,
  onRequiresLogin
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [canSend, setCanSend] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

  useEffect(() => {
    loadHistory()
  }, [sessionId, token, isAuthenticated])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const loadHistory = async () => {
    try {
      const headers: any = {}
      if (token) {
        headers.Authorization = `Bearer ${token}`
      }

      const response = await axios.get(`${API_URL}/chat/history/${sessionId}`, { headers })
      setMessages(response.data.messages || [])
      setRemaining(response.data.remaining)
      setCanSend(response.data.canSend)
    } catch (error) {
      console.error('Error loading history:', error)
    }
  }

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage: Message = {
      role: 'user',
      content: input.trim()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const headers: any = {
        'Content-Type': 'application/json'
      }
      if (token) {
        headers.Authorization = `Bearer ${token}`
      }

      const response = await axios.post(
        `${API_URL}/chat/message`,
        {
          message: userMessage.content,
          sessionId
        },
        { headers }
      )

      if (response.data.requiresLogin) {
        onRequiresLogin()
        setMessages(prev => prev.slice(0, -1))
        setLoading(false)
        return
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.response,
        isCode: response.data.isCode,
        codeOutput: response.data.codeOutput
      }

      setMessages(prev => [...prev, assistantMessage])
      setRemaining(response.data.remaining)
      setCanSend(true)
    } catch (error: any) {
      console.error('Error sending message:', error)
      console.error('Error response:', error.response?.data)
      
      if (error.response?.data?.requiresLogin) {
        onRequiresLogin()
        setMessages(prev => prev.slice(0, -1))
      } else {
        // Show detailed error message
        const errorDetails = error.response?.data?.details || 
                            error.response?.data?.error || 
                            error.response?.data?.message ||
                            error.message || 
                            'Unknown error occurred'
        
        const errorMessage: Message = {
          role: 'assistant',
          content: `❌ **Error**: ${errorDetails}\n\nPlease check:\n- Server is running on port 5000\n- API key is configured correctly\n- Database connection is working\n\nCheck the server console for more details.`
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900 transition-colors">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 dark:text-gray-300 mt-20">
            <h2 className="text-2xl font-bold mb-2">Welcome to Source AI</h2>
            <p>Start a conversation or ask me to generate code!</p>
            {!isAuthenticated && (
              <p className="text-sm mt-2">
                You have {remaining !== null ? remaining : 10} free messages remaining
              </p>
            )}
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-3xl rounded-lg p-4 shadow-sm ${
                message.role === 'user'
                  ? 'bg-primary-600 text-white dark:bg-primary-500'
                  : 'bg-white border border-gray-200 text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-50'
              }`}
            >
              {message.role === 'assistant' ? (
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <ReactMarkdown
                    components={{
                      code({ node, inline, className, children, ...props }: any) {
                        const match = /language-(\w+)/.exec(className || '')
                        return !inline && match ? (
                          <div>
                            <SyntaxHighlighter
                              style={vscDarkPlus}
                              language={match[1]}
                              PreTag="div"
                              {...props}
                            >
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                            {message.codeOutput && (
                              <div className="mt-2 p-3 bg-gray-100 dark:bg-gray-900/60 rounded border border-gray-300 dark:border-gray-600">
                                <div className="flex items-center gap-2 mb-2 text-gray-700 dark:text-gray-200">
                                  <Code2 size={16} />
                                  <span className="font-semibold text-sm">Output Preview</span>
                                </div>
                                <pre className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-wrap">
                                  {typeof message.codeOutput === 'string'
                                    ? message.codeOutput
                                    : message.codeOutput?.output || JSON.stringify(message.codeOutput, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        ) : (
                          <code className={className} {...props}>
                            {children}
                          </code>
                        )
                      }
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{message.content}</p>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <Loader2 className="animate-spin text-primary-600" size={20} />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {!canSend && !isAuthenticated && (
        <div className="bg-yellow-50 dark:bg-yellow-900/40 border-t border-yellow-200 dark:border-yellow-700 p-4 text-center">
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            You've reached the free message limit. Please login to continue.
          </p>
        </div>
      )}

      {remaining !== null && remaining <= 3 && !isAuthenticated && (
        <div className="bg-blue-50 dark:bg-blue-900/40 border-t border-blue-200 dark:border-blue-700 p-2 text-center">
          <p className="text-xs text-blue-800 dark:text-blue-100">
            {remaining} free message{remaining !== 1 ? 's' : ''} remaining
          </p>
        </div>
      )}

      <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
            className="flex-1 resize-none border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-900 dark:text-gray-100"
            rows={1}
            disabled={loading || !canSend}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim() || !canSend}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <Send size={20} />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

