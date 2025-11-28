'use client'

import { useState, useEffect } from 'react'
import ChatInterface from './components/ChatInterface'
import AuthModal from './components/AuthModal'
import { v4 as uuidv4 } from 'uuid'
import { Sun, Moon } from 'lucide-react'

export default function Home() {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [token, setToken] = useState<string | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    // Get or create session ID
    let storedSessionId = localStorage.getItem('sessionId')
    if (!storedSessionId) {
      storedSessionId = uuidv4()
      localStorage.setItem('sessionId', storedSessionId)
    }
    setSessionId(storedSessionId)

    // Check for existing auth
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    if (storedToken && storedUser) {
      setToken(storedToken)
      setUser(JSON.parse(storedUser))
      setIsAuthenticated(true)
    }

    // Theme preference
    const storedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const initialTheme = storedTheme || (prefersDark ? 'dark' : 'light')
    setTheme(initialTheme)
    document.documentElement.classList.toggle('dark', initialTheme === 'dark')
  }, [])

  const handleAuthSuccess = (authToken: string, userData: any) => {
    setToken(authToken)
    setUser(userData)
    setIsAuthenticated(true)
    setShowAuthModal(false)
    localStorage.setItem('token', authToken)
    localStorage.setItem('user', JSON.stringify(userData))
    // ChatInterface will reload history when isAuthenticated changes
  }

  const handleLogout = () => {
    setToken(null)
    setUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  const handleRequiresLogin = () => {
    setShowAuthModal(true)
  }

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    localStorage.setItem('theme', nextTheme)
    document.documentElement.classList.toggle('dark', nextTheme === 'dark')
  }

  if (!sessionId) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400">Source AI</h1>
          <span className="text-sm text-gray-500 dark:text-gray-300">Powered by Zerokost</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {isAuthenticated ? (
            <>
              <span className="text-sm text-gray-600 dark:text-gray-200">Welcome, {user?.username}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg transition"
              >
                Logout
              </button>
            </>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-4 py-2 text-sm bg-primary-600 text-white hover:bg-primary-700 rounded-lg transition"
            >
              Login
            </button>
          )}
        </div>
      </header>

      <ChatInterface
        sessionId={sessionId}
        token={token}
        isAuthenticated={isAuthenticated}
        onRequiresLogin={handleRequiresLogin}
        key={isAuthenticated ? `auth-${user?.id}` : 'guest'}
      />

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  )
}

