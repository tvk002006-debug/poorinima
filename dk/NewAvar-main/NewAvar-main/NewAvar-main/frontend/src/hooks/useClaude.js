import { useState, useRef, useCallback } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3005'

export default function useClaude(systemPrompt, token, options = {}) {
  const { useMemory = true, fullContext = true } = options

  const history = useRef([])
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [emotionData, setEmotionData] = useState({ emotion: 'neutral', intensity: 0.5 })

  const fetchWithAuth = useCallback(async (endpoint, body) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })

    const data = await response.json()
    if (!response.ok) {
      const error = new Error(data.error || 'Chat request failed')
      error.status = response.status
      throw error
    }

    return data
  }, [token])

  async function ask(userMessage, chatId = null, prescriptionContext = '') {
    setIsLoading(true)
    history.current = [...history.current, { role: 'user', content: userMessage }]

    try {
      const data = await fetchWithAuth('/api/chat', {
        messages: history.current,
        system: systemPrompt,
        chatId,
        prescriptionContext,
        sessionId,
        useMemory,
        fullContext,
      })

      // Update session ID if returned
      if (data.sessionId && data.sessionId !== sessionId) {
        setSessionId(data.sessionId)
      }

      // Update emotion data if returned
      if (data.emotion) {
        setEmotionData({
          emotion: data.emotion,
          intensity: 0.6,
        })
      }

      const reply = data.reply
      history.current = [...history.current, { role: 'assistant', content: reply }]

      // Keep history manageable (last 20 messages)
      if (history.current.length > 20) {
        history.current = history.current.slice(-20)
      }

      setIsLoading(false)
      return data
    } catch (error) {
      setIsLoading(false)
      throw error
    }
  }

  // Streaming version for real-time responses
  async function askStream(userMessage, chatId = null, prescriptionContext = '', onChunk) {
    setIsLoading(true)
    history.current = [...history.current, { role: 'user', content: userMessage }]

    try {
      const response = await fetch(`${API_URL}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: history.current,
          system: systemPrompt,
          chatId,
          prescriptionContext,
          sessionId,
          useMemory,
          fullContext,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Stream request failed')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullText = ''
      let finalData = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))

              if (data.done) {
                finalData = data
              } else if (data.chunk) {
                fullText = data.accumulated
                if (onChunk) {
                  onChunk(data.chunk, fullText)
                }
              }
            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }

      // Update session and emotion
      if (finalData?.sessionId && finalData.sessionId !== sessionId) {
        setSessionId(finalData.sessionId)
      }

      if (finalData?.emotion) {
        setEmotionData({
          emotion: finalData.emotion,
          intensity: 0.6,
        })
      }

      // Update history
      history.current = [...history.current, { role: 'assistant', content: finalData?.reply || fullText }]

      if (history.current.length > 20) {
        history.current = history.current.slice(-20)
      }

      setIsLoading(false)
      return finalData || { reply: fullText, emotion: 'neutral' }
    } catch (error) {
      setIsLoading(false)
      throw error
    }
  }

  // Get emotion guidance for avatar
  async function getEmotionGuidance() {
    if (!sessionId || !token) return null

    try {
      const response = await fetch(`${API_URL}/api/chat/emotion?sessionId=${sessionId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()
      if (response.ok) {
        setEmotionData({
          emotion: data.emotion,
          intensity: data.intensity,
        })
        return data
      }
    } catch (error) {
      console.warn('Failed to get emotion guidance:', error)
    }
    return null
  }

  // End current session
  async function endSession() {
    if (!sessionId || !token) return

    try {
      await fetch(`${API_URL}/api/chat/session/end`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ sessionId }),
      })
    } catch (error) {
      console.warn('Failed to end session:', error)
    } finally {
      setSessionId(null)
    }
  }

  function clearHistory() {
    history.current = []
  }

  function setHistory(newHistory) {
    history.current = newHistory || []
  }

  return {
    ask,
    askStream,
    history: history.current,
    isLoading,
    clearHistory,
    sessionId,
    emotionData,
    getEmotionGuidance,
    endSession,
    setHistory,
  }
}
