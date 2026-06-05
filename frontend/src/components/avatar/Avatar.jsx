import React, { memo, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAvatarStore } from '../../store/avatarStore'
import AvatarFace from './AvatarFace'
import AvatarEmotionOverlay from './AvatarEmotionOverlay'
import AvatarThinkingAnimation from './AvatarThinkingAnimation'
import AvatarSpeechAnimation from './AvatarSpeechAnimation'
import AvatarPrescriptionMode from './AvatarPrescriptionMode'

const emotionTransitions = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
}

const containerVariants = {
  idle: { scale: 1, rotate: 0 },
  listening: { scale: [1, 1.02, 1], transition: { repeat: Infinity, duration: 1.5 } },
  thinking: { scale: 1, y: [0, -2, 0], transition: { repeat: Infinity, duration: 2 } },
  speaking: { scale: 1, rotate: [0, -1, 1, 0], transition: { repeat: Infinity, duration: 0.3 } },
  excited: { scale: [1, 1.05, 1], rotate: [-2, 2, -2, 2, -2], transition: { repeat: Infinity, duration: 0.4 } },
  sad: { scale: 0.98, y: 2 },
  sleepy: { scale: 0.99, rotate: 2 },
  love: { scale: [1, 1.03, 1], rotate: [0, -2, 0, 2, 0], transition: { repeat: Infinity, duration: 1.5 } },
}

const Avatar = memo(({
  skin = '#FAD4A6',
  skinShade = '#F0B07A',
  hair = '#3A2A1A',
  hairStyle = 'long',
  eye = '#2C1A0E',
  lip = '#C0704A',
  acc = 'none',
  width = 180,
  height = 180,
  className = '',
}) => {
  const containerRef = useRef(null)
  const animationFrameRef = useRef()

  const {
    emotion,
    isListening,
    isThinking,
    isSpeaking,
    isBlinking,
    isPrescriptionMode,
    prescriptionConfidence,
    visemeParams,
    microExpressions,
    updateMicroExpressions,
  } = useAvatarStore()

  // Start breathing animation
  useEffect(() => {
    const animate = (time) => {
      updateMicroExpressions()
      animationFrameRef.current = requestAnimationFrame(animate)
    }

    animationFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [updateMicroExpressions])

  // Get accessory SVG elements
  const getAccessorySVG = useCallback(() => {
    switch (acc) {
      case 'glasses':
        return (
          <g>
            <ellipse cx="62" cy="98" rx="14" ry="11" fill="rgba(100,160,255,0.08)" />
            <ellipse cx="118" cy="98" rx="14" ry="11" fill="rgba(100,160,255,0.08)" />
            <ellipse cx="62" cy="98" rx="14" ry="11" fill="none" stroke="#2a2a2a" strokeWidth="3" />
            <ellipse cx="118" cy="98" rx="14" ry="11" fill="none" stroke="#2a2a2a" strokeWidth="3" />
            <path d="M76 98 Q90 93 104 98" fill="none" stroke="#2a2a2a" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="48" y1="94" x2="32" y2="90" stroke="#2a2a2a" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="132" y1="94" x2="148" y2="90" stroke="#2a2a2a" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )
      case 'cap':
        return (
          <g>
            <ellipse cx="90" cy="24" rx="64" ry="24" fill="#2255AA" />
            <rect x="40" y="34" width="100" height="14" rx="8" fill="#2255AA" />
          </g>
        )
      case 'earrings':
        return (
          <g>
            <circle cx="32" cy="108" r="6" fill="#D9B200" />
            <circle cx="148" cy="108" r="6" fill="#D9B200" />
          </g>
        )
      default:
        return null
    }
  }, [acc])

  // Determine which animation component to render
  const renderActiveAnimation = () => {
    if (isPrescriptionMode) {
      return (
        <AvatarPrescriptionMode
          confidence={prescriptionConfidence}
          isAnalyzing={isThinking}
        />
      )
    }

    if (isSpeaking) {
      return <AvatarSpeechAnimation />
    }

    if (isThinking) {
      return <AvatarThinkingAnimation />
    }

    return null
  }

  // Get container animation variant based on emotion
  const getContainerVariant = () => {
    if (emotion === 'excited') return 'excited'
    if (emotion === 'sad') return 'sad'
    if (emotion === 'sleepy') return 'sleepy'
    if (emotion === 'love') return 'love'
    if (isSpeaking) return 'speaking'
    if (isListening) return 'listening'
    if (isThinking) return 'thinking'
    return 'idle'
  }

  const hasEmotionOverlay = [
    'thinking',
    'hesitation',
    'love',
    'excited',
    'sad',
    'confused',
    'happy',
    'sleepy',
    'warning',
    'prescription_mode',
  ].includes(emotion)

  return (
    <motion.div
      ref={containerRef}
      className={`relative inline-block ${className}`}
      style={{ width, height }}
      variants={containerVariants}
      animate={getContainerVariant()}
      transition={emotionTransitions}
    >
      {/* Main Avatar SVG */}
      <svg
        viewBox="0 0 180 200"
        width={width}
        height={height}
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <AvatarFace
          emotion={emotion}
          skin={skin}
          skinShade={skinShade}
          eye={eye}
          lip={lip}
          hair={hair}
          hairStyle={hairStyle}
          isBlinking={isBlinking}
          isSpeaking={isSpeaking}
          isListening={isListening}
          breathingOffset={microExpressions.breathingOffset ?? 0}
          headSwayX={microExpressions.headSwayX ?? 0}
          headTilt={microExpressions.headTilt ?? 0}
          eyeScaleY={microExpressions.eyeScaleY ?? 1}
          visemeParams={visemeParams}
        />

        {/* Accessories */}
        {getAccessorySVG()}
      </svg>

      {/* Emotion overlays — rendered OUTSIDE SVG so framer-motion CSS transforms work correctly */}
      {(hasEmotionOverlay || isListening) && (
        <svg
          viewBox="0 0 180 200"
          width={width}
          height={height}
          xmlns="http://www.w3.org/2000/svg"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          {hasEmotionOverlay && (
            <AvatarEmotionOverlay emotion={emotion} isActive={hasEmotionOverlay} />
          )}
          {isListening && (
            <AvatarEmotionOverlay emotion="listening" isActive={true} />
          )}
        </svg>
      )}

      {/* Active state animations */}
      <AnimatePresence mode="wait">
        {renderActiveAnimation()}
      </AnimatePresence>
    </motion.div>
  )
})

Avatar.displayName = 'Avatar'

export default Avatar
