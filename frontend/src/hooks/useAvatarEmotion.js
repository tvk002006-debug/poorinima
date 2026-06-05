import { useEffect, useRef, useCallback, useState } from 'react'
import { useAvatarStore } from '../store/avatarStore'
import { useEmotionDetection } from './useEmotionDetection'
import {
  mapEmotionToAvatarExpression,
  mapMemoryEmotionToAvatar,
} from '../utils/avatarEmotionMapping'

export function useAvatarEmotion(
  messageContent,
  isSpeaking = false,
  options = {}
) {
  const {
    autoDetect = true,
    holdDuration = 2500,
    onEmotionChange,
    memoryEmotion = null, // New: emotion from memory system
  } = options

  const { detectEmotion, getEmotionIntensity } = useEmotionDetection()
  const holdTimerRef = useRef(null)
  const previousEmotionRef = useRef('idle')
  const memoryEmotionRef = useRef(null)

  const [isMemoryOverride, setIsMemoryOverride] = useState(false)

  const {
    emotion,
    setEmotion,
    setSpeaking,
    transitionToIdle,
  } = useAvatarStore()

  // Handle memory-based emotion updates
  useEffect(() => {
    if (memoryEmotion && memoryEmotion !== memoryEmotionRef.current) {
      memoryEmotionRef.current = memoryEmotion

      // Map memory emotion to avatar emotion
      const avatarEmotion = mapMemoryEmotionToAvatar(memoryEmotion)

      // Don't override if currently speaking or in a strong emotion state
      if (!isSpeaking && emotion !== 'speaking') {
        setIsMemoryOverride(true)
        setEmotion(avatarEmotion, 'memory', 0.6)

        // Clear override after hold duration
        if (holdTimerRef.current) {
          clearTimeout(holdTimerRef.current)
        }

        holdTimerRef.current = setTimeout(() => {
          setIsMemoryOverride(false)
          transitionToIdle()
        }, holdDuration)
      }
    }
  }, [memoryEmotion, isSpeaking, emotion, setEmotion, holdDuration, transitionToIdle])

  // Handle speaking state
  useEffect(() => {
    if (isSpeaking) {
      setSpeaking(true)
    } else {
      setSpeaking(false)
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current)
        holdTimerRef.current = null
      }

      if (!isMemoryOverride) {
        holdTimerRef.current = setTimeout(() => {
          transitionToIdle()
        }, holdDuration)
      }
    }

    return () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current)
      }
    }
  }, [isSpeaking, holdDuration, setSpeaking, transitionToIdle, isMemoryOverride])

  // Auto-detect emotion from message content
  useEffect(() => {
    if (autoDetect && messageContent && !isSpeaking && !isMemoryOverride) {
      const detectedEmotion = detectEmotion(messageContent)
      const avatarEmotion = mapEmotionToAvatarExpression(detectedEmotion)
      if (avatarEmotion !== 'idle' && avatarEmotion !== emotion) {
        const intensity = getEmotionIntensity(messageContent, detectedEmotion)
        setEmotion(avatarEmotion, 'ai', intensity)
      }
    }
  }, [messageContent, autoDetect, detectEmotion, getEmotionIntensity, isSpeaking, setEmotion, emotion, isMemoryOverride])

  // Call onEmotionChange callback
  useEffect(() => {
    if (emotion !== previousEmotionRef.current) {
      onEmotionChange?.(emotion, previousEmotionRef.current)
      previousEmotionRef.current = emotion
    }
  }, [emotion, onEmotionChange])

  const triggerEmotion = useCallback((
    newEmotion,
    source = 'manual',
    intensity = 0.5
  ) => {
    const avatarEmotion = mapEmotionToAvatarExpression(newEmotion)
    setIsMemoryOverride(false)
    setEmotion(avatarEmotion, source, intensity)

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current)
    }

    if (newEmotion !== 'idle' && newEmotion !== 'listening' && newEmotion !== 'thinking') {
      holdTimerRef.current = setTimeout(() => {
        transitionToIdle()
      }, holdDuration)
    }
  }, [setEmotion, holdDuration, transitionToIdle])

  const triggerMemoryEmotion = useCallback((memoryEmotionName, intensity = 0.6) => {
    const avatarEmotion = mapMemoryEmotionToAvatar(memoryEmotionName)
    memoryEmotionRef.current = memoryEmotionName
    setIsMemoryOverride(true)
    setEmotion(avatarEmotion, 'memory', intensity)
  }, [setEmotion])

  const clearEmotion = useCallback(() => {
    setIsMemoryOverride(false)
    memoryEmotionRef.current = null
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    transitionToIdle()
  }, [transitionToIdle])

  const clearMemoryOverride = useCallback(() => {
    setIsMemoryOverride(false)
    memoryEmotionRef.current = null
  }, [])

  return {
    emotion,
    isMemoryOverride,
    triggerEmotion,
    triggerMemoryEmotion,
    clearEmotion,
    clearMemoryOverride,
  }
}

export default useAvatarEmotion
