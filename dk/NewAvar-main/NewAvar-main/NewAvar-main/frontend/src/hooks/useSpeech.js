import { useEffect, useRef, useState, useCallback } from 'react'
import { buildVisemeTimeline, getVisemeAtTime, getVisemeParams } from '../engine/VisemeMapper'

const LERP_FACTOR = 0.6

const VOICE_PRESETS = {
  human: { rate: 0.95, pitch: 0.85, voicePreference: /male|man|guy|david|mark|james|daniel|george|ryan/i },
  cat: { rate: 1.15, pitch: 1.35, voicePreference: /female|woman|girl|zira|aria|jenny/i },
  spongebob: { rate: 1.25, pitch: 1.55, voicePreference: /male|guy/i },
  chibi: { rate: 1.1, pitch: 1.2, voicePreference: /female|woman|girl|aria|jenny/i },
}

const EMOTION_VOICE_MODS = {
  angry: { rateMod: 1.1, pitchMod: 0.85 },
  excited: { rateMod: 1.2, pitchMod: 1.15 },
  love: { rateMod: 0.9, pitchMod: 1.1 },
  shy: { rateMod: 0.85, pitchMod: 1.05 },
  sad: { rateMod: 0.85, pitchMod: 0.9 },
  happy: { rateMod: 1.05, pitchMod: 1.05 },
  surprised: { rateMod: 1.1, pitchMod: 1.2 },
  thinking: { rateMod: 0.9, pitchMod: 0.95 },
  empathetic: { rateMod: 0.9, pitchMod: 1.0 },
  calm: { rateMod: 0.95, pitchMod: 0.95 },
  reassured: { rateMod: 1.0, pitchMod: 1.05 },
}

export default function useSpeech(dispatch, avatarType = 'human') {
  const [voices, setVoices] = useState([])
  const [selectedVoice, setSelectedVoice] = useState(null)
  const [isSupported, setIsSupported] = useState(false)
  const utteranceRef = useRef(null)
  const pendingOnEndRef = useRef(null)

  const animationRef = useRef(null)
  const openAmountRef = useRef(0)
  const targetOpenRef = useRef(0)
  const isSpeakingRef = useRef(false)
  const partialCloseTimeoutRef = useRef(null)
  const visemeTimelineRef = useRef(null)
  const visemeStartRef = useRef(0)

  const animate = useCallback(() => {
    const current = openAmountRef.current
    const target = targetOpenRef.current

    const lerpedValue = current + (target - current) * LERP_FACTOR
    openAmountRef.current = lerpedValue

    let mouthValue = lerpedValue
    if (isSpeakingRef.current) {
      const time = Date.now() / 1000
      const oscillation = Math.sin(time * 18) * 0.03 + Math.sin(time * 27) * 0.01 + (Math.random() * 0.005)
      mouthValue = Math.max(0, lerpedValue + oscillation)
    }

    const isVisiblyOpen = mouthValue > 0.05

    // Dispatch viseme params for proper lip sync
    if (isVisiblyOpen) {
      const visemeParams = {
        openAmount: mouthValue,
        width: 1 + mouthValue * 0.1,
        height: mouthValue * 0.9,
        roundness: 0,
      }
      dispatch({ type: 'SET_SPEAKING', payload: mouthValue })
      dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: visemeParams } })
    } else {
      dispatch({ type: 'SET_SPEAKING', payload: 0 })
      dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: null } })
    }

    animationRef.current = requestAnimationFrame(animate)
  }, [dispatch])

  useEffect(() => {
    animationRef.current = requestAnimationFrame(animate)
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      if (partialCloseTimeoutRef.current) clearTimeout(partialCloseTimeoutRef.current)
    }
  }, [animate])

  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) { setIsSupported(false); return }

    setIsSupported(true)
    const loadVoices = () => {
      const allVoices = synth.getVoices()
      const englishVoices = allVoices.filter(v => v.lang?.toLowerCase().startsWith('en'))
      setVoices(englishVoices)
      if (!selectedVoice && englishVoices.length > 0) {
        const male = englishVoices.find(v => /male|man|guy|david|mark|james|daniel|george|ryan/i.test(v.name))
        setSelectedVoice(male || englishVoices[0])
      }
    }
    loadVoices()
    synth.onvoiceschanged = loadVoices
    return () => { if (synth.onvoiceschanged === loadVoices) synth.onvoiceschanged = null }
  }, [selectedVoice])

  const stop = () => {
    const synth = window.speechSynthesis
    if (!synth) return
    synth.cancel()
    if (typeof pendingOnEndRef.current === 'function') { pendingOnEndRef.current(); pendingOnEndRef.current = null }
    isSpeakingRef.current = false
    targetOpenRef.current = 0
    openAmountRef.current = 0
    visemeTimelineRef.current = null
    if (partialCloseTimeoutRef.current) { clearTimeout(partialCloseTimeoutRef.current); partialCloseTimeoutRef.current = null }
    // Clear speaking state and mouth params
    dispatch({ type: 'SET_SPEAKING', payload: 0 })
    dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: null } })
  }

  const speak = (text, { onStart, onEnd, avatarType: speakAvatarType, emotion, visemeTimeline: externalTimeline } = {}) => {
    const synth = window.speechSynthesis
    if (!synth) return

    stop()

    const currentAvatarType = speakAvatarType || avatarType || 'human'
    const preset = VOICE_PRESETS[currentAvatarType] || VOICE_PRESETS.human
    const emotionMod = emotion && EMOTION_VOICE_MODS[emotion] ? EMOTION_VOICE_MODS[emotion] : { rateMod: 1, pitchMod: 1 }

    isSpeakingRef.current = false
    openAmountRef.current = 0
    targetOpenRef.current = 0

    const timeline = externalTimeline || buildVisemeTimeline(text)
    visemeTimelineRef.current = timeline.timeline

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = Math.min(2, Math.max(0.1, preset.rate * emotionMod.rateMod))
    utterance.pitch = Math.min(2, Math.max(0.1, preset.pitch * emotionMod.pitchMod))
    utterance.volume = 1.0

    if (voices.length > 0) {
      const preferredVoice = voices.find(v => preset.voicePreference.test(v.name))
      utterance.voice = preferredVoice || selectedVoice || voices[0]
    } else if (selectedVoice) {
      utterance.voice = selectedVoice
    }

    utterance.onstart = () => {
      isSpeakingRef.current = true
      visemeStartRef.current = performance.now()
      // Set initial mouth open state
      dispatch({ type: 'SET_SPEAKING', payload: 0.5 })
      dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: { openAmount: 0.5, width: 1, height: 0.5, roundness: 0 } } })
      if (typeof onStart === 'function') onStart()
    }

    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        const word = text.substring(event.charIndex, event.charIndex + event.charLength).toLowerCase()

        let visemeParams = null

        if (visemeTimelineRef.current && visemeStartRef.current > 0) {
          // Find the word index to sync timeline
          const elapsed = performance.now() - visemeStartRef.current
          const { viseme } = getVisemeAtTime(visemeTimelineRef.current, elapsed)
          const vp = getVisemeParams(viseme)
          targetOpenRef.current = vp.openAmount
          visemeParams = vp
        } else {
          // Fallback: vowel-based targeting
          let target = 0.6
          let width = 1.0
          let height = 0.6
          if (/[oa]/.test(word)) { target = 1.0; width = 1.1; height = 0.9; }
          else if (/[eiu]/.test(word)) { target = 0.8; width = 0.8; height = 0.5; }
          else { target = 0.5 + Math.random() * 0.2; width = 0.9; height = 0.4; }
          targetOpenRef.current = target
          visemeParams = { openAmount: target, width, height, roundness: 0 }
        }

        // Dispatch viseme params for lip sync
        if (visemeParams) {
          dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: visemeParams } })
        }

        const closeDelay = 120 / utterance.rate
        if (partialCloseTimeoutRef.current) clearTimeout(partialCloseTimeoutRef.current)
        partialCloseTimeoutRef.current = setTimeout(() => {
          if (isSpeakingRef.current) {
            targetOpenRef.current = 0.1
            dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: { openAmount: 0.1, width: 1, height: 0.1, roundness: 0 } } })
          }
        }, closeDelay)
      } else if (event.name === 'sentence') {
        targetOpenRef.current = 0.05
        dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: { openAmount: 0.05, width: 1, height: 0.05, roundness: 0 } } })
      }
    }

    utterance.onend = () => {
      isSpeakingRef.current = false
      targetOpenRef.current = 0
      openAmountRef.current = 0
      visemeTimelineRef.current = null
      if (partialCloseTimeoutRef.current) { clearTimeout(partialCloseTimeoutRef.current); partialCloseTimeoutRef.current = null }
      // Clear mouth params when speech ends
      dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: null } })
      if (typeof onEnd === 'function') onEnd()
      pendingOnEndRef.current = null
    }

    pendingOnEndRef.current = onEnd
    utteranceRef.current = utterance
    try {
      synth.speak(utterance)
    } catch (error) {
      console.warn('Speech synthesis error:', error)
      isSpeakingRef.current = false
      targetOpenRef.current = 0
      openAmountRef.current = 0
      // Clear mouth params on error
      dispatch({ type: 'SET_SPEAKING', payload: 0 })
      dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: null } })
      if (typeof onEnd === 'function') onEnd()
      pendingOnEndRef.current = null
    }
  }

  const speakWithAvatar = (text, options = {}, type) => {
    return speak(text, { ...options, avatarType: type })
  }

  return { speak, speakWithAvatar, stop, voices, selectedVoice, setVoice: setSelectedVoice, isSupported }
}
