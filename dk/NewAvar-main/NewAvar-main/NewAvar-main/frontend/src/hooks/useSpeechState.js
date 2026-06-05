import { useCallback, useRef, useEffect } from 'react'
import { useAvatarStore } from '../store/avatarStore'
import { useEmotionDetection } from './useEmotionDetection'

export function useSpeechState(options = {}) {
  const {
    onListeningStart,
    onListeningEnd,
    onSpeechStart,
    onSpeechEnd,
    onEmotionDetected,
  } = options

  const {
    emotion,
    setListening,
    setSpeaking,
    setEmotion,
    setThinking,
  } = useAvatarStore()

  const { detectEmotion, getEmotionIntensity } = useEmotionDetection()

  const recognitionRef = useRef(null)
  const isListeningRef = useRef(false)
  const isSpeakingRef = useRef(false)

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.lang = 'en-US'
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = true

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript

        // Detect emotion from speech
        if (event.results[event.results.length - 1].isFinal) {
          const detectedEmotion = detectEmotion(transcript)
          if (detectedEmotion !== 'idle') {
            const intensity = getEmotionIntensity(transcript, detectedEmotion)
            setEmotion(detectedEmotion, 'voice', intensity)
            onEmotionDetected?.(detectedEmotion)
          }
        }
      }

      recognitionRef.current.onend = () => {
        if (isListeningRef.current) {
          setListening(false)
          isListeningRef.current = false
          onListeningEnd?.()
          // Transition to thinking state
          setThinking(true)
        }
      }

      recognitionRef.current.onerror = (event) => {
        if (event.error !== 'no-speech') {
          console.warn('Speech recognition error:', event.error)
        }
        setListening(false)
        isListeningRef.current = false
        onListeningEnd?.()
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [setListening, setThinking, detectEmotion, getEmotionIntensity, setEmotion, onListeningEnd, onEmotionDetected])

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      console.warn('Speech recognition not supported')
      return false
    }

    try {
      recognitionRef.current.start()
      isListeningRef.current = true
      setListening(true)
      onListeningStart?.()
      return true
    } catch (error) {
      console.warn('Failed to start listening:', error)
      return false
    }
  }, [setListening, onListeningStart])

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListeningRef.current) {
      recognitionRef.current.stop()
      isListeningRef.current = false
      setListening(false)
      onListeningEnd?.()
    }
  }, [setListening, onListeningEnd])

  const toggleListening = useCallback(() => {
    if (isListeningRef.current) {
      stopListening()
    } else {
      startListening()
    }
  }, [startListening, stopListening])

  const startSpeaking = useCallback((text) => {
    isSpeakingRef.current = true
    setSpeaking(true)

    // Detect emotion from text being spoken
    const detectedEmotion = detectEmotion(text)
    if (detectedEmotion !== 'idle') {
      const intensity = getEmotionIntensity(text, detectedEmotion)
      setEmotion(detectedEmotion, 'ai', intensity)
    }

    onSpeechStart?.()
  }, [setSpeaking, detectEmotion, getEmotionIntensity, setEmotion, onSpeechStart])

  const stopSpeaking = useCallback(() => {
    isSpeakingRef.current = false
    setSpeaking(false)
    onSpeechEnd?.()
  }, [setSpeaking, onSpeechEnd])

  const startThinking = useCallback(() => {
    setThinking(true)
  }, [setThinking])

  const stopThinking = useCallback(() => {
    setThinking(false)
  }, [setThinking])

  const triggerEmotion = useCallback((
    emotionState,
    source = 'manual',
    intensity = 0.5
  ) => {
    setEmotion(emotionState, source, intensity)
  }, [setEmotion])

  return {
    emotion,
    isListening: isListeningRef.current,
    isSpeaking: isSpeakingRef.current,
    startListening,
    stopListening,
    toggleListening,
    startSpeaking,
    stopSpeaking,
    startThinking,
    stopThinking,
    triggerEmotion,
    detectEmotion,
    getEmotionIntensity,
  }
}

export default useSpeechState
