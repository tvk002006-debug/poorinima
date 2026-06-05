import { useState, useEffect, useCallback, useRef } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

const SESSION_TIMEOUT = 30 * 60 * 1000 // 30 minutes

export function useMemory(token) {
  const [sessionId, setSessionId] = useState(null)
  const [memoryContext, setMemoryContext] = useState({
    recentMessages: [],
    summary: '',
    activeTopics: [],
    emotionalState: { current: 'neutral' },
    userProfile: {},
  })
  const [memorySummary, setMemorySummary] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const lastActivityRef = useRef(Date.now())
  const activityIntervalRef = useRef(null)

  // Track user activity to manage session timeout
  useEffect(() => {
    const updateActivity = () => {
      lastActivityRef.current = Date.now()
    }

    // Update activity on user interactions
    window.addEventListener('mousemove', updateActivity)
    window.addEventListener('keydown', updateActivity)
    window.addEventListener('click', updateActivity)
    window.addEventListener('scroll', updateActivity)

    // Check for session timeout every minute
    activityIntervalRef.current = setInterval(() => {
      const inactive = Date.now() - lastActivityRef.current
      if (inactive > SESSION_TIMEOUT && sessionId) {
        // Session expired, clear it
        endSession()
      }
    }, 60000)

    return () => {
      window.removeEventListener('mousemove', updateActivity)
      window.removeEventListener('keydown', updateActivity)
      window.removeEventListener('click', updateActivity)
      window.removeEventListener('scroll', updateActivity)
      if (activityIntervalRef.current) {
        clearInterval(activityIntervalRef.current)
      }
    }
  }, [sessionId])

  // Initialize session on mount
  useEffect(() => {
    if (token && !sessionId) {
      // Session will be created automatically on first message
      // or we can load an existing one from localStorage
      const savedSession = localStorage.getItem('voav_session_id')
      if (savedSession) {
        setSessionId(savedSession)
        refreshContext(savedSession)
      }
    }
  }, [token])

  const fetchWithAuth = useCallback(async (endpoint, options = {}) => {
    if (!token) throw new Error('Not authenticated')

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Request failed')
    }

    return response.json()
  }, [token])

  const refreshContext = useCallback(async (sid = sessionId) => {
    if (!sid) return

    setIsLoading(true)
    setError(null)

    try {
      const data = await fetchWithAuth(`/api/chat/context?sessionId=${sid}`)
      setMemoryContext({
        recentMessages: data.recentMessages || [],
        summary: data.summary || '',
        activeTopics: data.activeTopics || [],
        emotionalState: data.emotionalState || { current: 'neutral' },
        userProfile: data.memorySummary || {},
      })
    } catch (err) {
      console.error('Failed to refresh context:', err)
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [sessionId, fetchWithAuth])

  const refreshMemorySummary = useCallback(async () => {
    if (!token) return

    setIsLoading(true)
    setError(null)

    try {
      const data = await fetchWithAuth('/api/chat/memory')
      setMemorySummary(data.memory)
    } catch (err) {
      console.error('Failed to refresh memory summary:', err)
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [token, fetchWithAuth])

  const getEmotionGuidance = useCallback(async (sid = sessionId) => {
    if (!sid) return { emotion: 'neutral', intensity: 0.5 }

    try {
      const data = await fetchWithAuth(`/api/chat/emotion?sessionId=${sid}`)
      return {
        emotion: data.emotion,
        intensity: data.intensity,
        sessionEmotion: data.sessionEmotion,
      }
    } catch (err) {
      console.warn('Failed to get emotion guidance:', err)
      return { emotion: 'neutral', intensity: 0.5 }
    }
  }, [sessionId, fetchWithAuth])

  const getSessions = useCallback(async (limit = 10) => {
    if (!token) return []

    try {
      const data = await fetchWithAuth(`/api/chat/sessions?limit=${limit}`)
      return data.sessions || []
    } catch (err) {
      console.error('Failed to get sessions:', err)
      return []
    }
  }, [token, fetchWithAuth])

  const endSession = useCallback(async () => {
    if (!sessionId) return

    try {
      await fetchWithAuth('/api/chat/session/end', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      })
    } catch (err) {
      console.warn('Failed to end session:', err)
    } finally {
      setSessionId(null)
      localStorage.removeItem('voav_session_id')
      setMemoryContext({
        recentMessages: [],
        summary: '',
        activeTopics: [],
        emotionalState: { current: 'neutral' },
        userProfile: {},
      })
    }
  }, [sessionId, fetchWithAuth])

  const updateSessionId = useCallback((newSessionId) => {
    setSessionId(newSessionId)
    if (newSessionId) {
      localStorage.setItem('voav_session_id', newSessionId)
    } else {
      localStorage.removeItem('voav_session_id')
    }
  }, [])

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now()
  }, [])

  return {
    // Session state
    sessionId,
    setSessionId: updateSessionId,

    // Memory context
    memoryContext,
    memorySummary,

    // Status
    isLoading,
    error,

    // Actions
    refreshContext,
    refreshMemorySummary,
    getEmotionGuidance,
    getSessions,
    endSession,
    touchActivity,
  }
}

export default useMemory
