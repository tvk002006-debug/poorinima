import { useState, useCallback, useRef, useEffect } from 'react'

/**
 * useEmotion - Hook for detecting and managing emotions
 * Integrates with backend emotion service
 */
export default function useEmotion(token, apiUrl = 'http://localhost:3005') {
  const [emotion, setEmotion] = useState({ emotion: 'neutral', confidence: 0.5 })
  const [isDetecting, setIsDetecting] = useState(false)
  const [emotionHistory, setEmotionHistory] = useState([])
  const detectionCacheRef = useRef(new Map())

  /**
   * Detect emotion from a message
   */
  const detectEmotion = useCallback(async (message, useCache = true) => {
    if (!message || typeof message !== 'string') {
      return { emotion: 'neutral', confidence: 0.5 }
    }

    // Check local cache
    if (useCache && detectionCacheRef.current.has(message)) {
      const cached = detectionCacheRef.current.get(message)
      if (Date.now() - cached.timestamp < 5 * 60 * 1000) { // 5 min cache
        return cached.result
      }
    }

    setIsDetecting(true)
    try {
      const response = await fetch(`${apiUrl}/api/detect-emotion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message, useCache }),
      })

      if (!response.ok) {
        throw new Error('Emotion detection failed')
      }

      const data = await response.json()
      const result = {
        emotion: data.emotion || 'neutral',
        confidence: data.confidence || 0.5,
        timestamp: new Date()
      }

      // Cache result
      detectionCacheRef.current.set(message, {
        result,
        timestamp: Date.now()
      })

      setEmotion(result)

      // Add to history
      setEmotionHistory(prev => [
        ...prev.slice(-99), // Keep last 100
        {
          ...result,
          message: message.substring(0, 100)
        }
      ])

      return result
    } catch (error) {
      console.error('[useEmotion] Detection error:', error.message)
      const fallback = { emotion: 'neutral', confidence: 0.5 }
      setEmotion(fallback)
      return fallback
    } finally {
      setIsDetecting(false)
    }
  }, [token, apiUrl])

  /**
   * Batch detect emotions
   */
  const detectEmotionsBatch = useCallback(async (messages) => {
    if (!Array.isArray(messages) || messages.length === 0) {
      return []
    }

    setIsDetecting(true)
    try {
      const response = await fetch(`${apiUrl}/api/detect-emotions-batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messages }),
      })

      if (!response.ok) {
        throw new Error('Batch emotion detection failed')
      }

      const data = await response.json()
      return data.emotions || []
    } catch (error) {
      console.error('[useEmotion] Batch detection error:', error.message)
      return messages.map(() => ({ emotion: 'neutral', confidence: 0.5 }))
    } finally {
      setIsDetecting(false)
    }
  }, [token, apiUrl])

  /**
   * Clear emotion history
   */
  const clearHistory = useCallback(() => {
    setEmotionHistory([])
  }, [])

  /**
   * Clear detection cache
   */
  const clearCache = useCallback(() => {
    detectionCacheRef.current.clear()
  }, [])

  /**
   * Get dominant emotion from history
   */
  const getDominantEmotion = useCallback((count = 10) => {
    if (emotionHistory.length === 0) return 'neutral'

    const recent = emotionHistory.slice(-count)
    const emotionMap = {}

    recent.forEach(entry => {
      emotionMap[entry.emotion] = (emotionMap[entry.emotion] || 0) + (entry.confidence || 0.5)
    })

    const dominant = Object.entries(emotionMap).sort(([, a], [, b]) => b - a)[0]
    return dominant ? dominant[0] : 'neutral'
  }, [emotionHistory])

  /**
   * Get emotion statistics
   */
  const getStats = useCallback(() => {
    return {
      current: emotion,
      historyLength: emotionHistory.length,
      cacheSize: detectionCacheRef.current.size,
      isDetecting
    }
  }, [emotion, emotionHistory, isDetecting])

  return {
    emotion,
    isDetecting,
    emotionHistory,
    detectEmotion,
    detectEmotionsBatch,
    clearHistory,
    clearCache,
    getDominantEmotion,
    getStats,
  }
}
