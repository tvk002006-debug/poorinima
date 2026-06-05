/**
 * Emotion Animation Configuration
 * Defines spring animations for emotion transitions
 */

export const EMOTION_ANIMATIONS = {
  // Fast thinking/listening emotions
  thinking: {
    transition: { type: 'spring', damping: 18, stiffness: 180, mass: 1, duration: 200 },
    intensity: 0.5,
    canInterrupt: true,
  },
  listening: {
    transition: { type: 'spring', damping: 18, stiffness: 180, mass: 1, duration: 200 },
    intensity: 0.4,
    canInterrupt: true,
  },
  
  // Medium speed emotions
  speaking: {
    transition: { type: 'spring', damping: 16, stiffness: 160, mass: 1.2, duration: 250 },
    intensity: 0.6,
    canInterrupt: false,
  },
  warning: {
    transition: { type: 'spring', damping: 14, stiffness: 140, mass: 1.1, duration: 400 },
    intensity: 0.8,
    canInterrupt: true,
  },
  
  // Positive emotions
  happy: {
    transition: { type: 'spring', damping: 14, stiffness: 130, mass: 1.3, duration: 400 },
    intensity: 0.7,
    canInterrupt: false,
  },
  excited: {
    transition: { type: 'spring', damping: 12, stiffness: 150, mass: 1, duration: 600 },
    intensity: 0.9,
    canInterrupt: false,
  },
  love: {
    transition: { type: 'spring', damping: 20, stiffness: 80, mass: 1.5, duration: 700 },
    intensity: 0.85,
    canInterrupt: false,
  },
  
  // Negative emotions
  sad: {
    transition: { type: 'spring', damping: 20, stiffness: 100, mass: 1.4, duration: 700 },
    intensity: 0.7,
    canInterrupt: false,
  },
  confused: {
    transition: { type: 'spring', damping: 16, stiffness: 120, mass: 1.2, duration: 500 },
    intensity: 0.6,
    canInterrupt: true,
  },
  frustrated: {
    transition: { type: 'spring', damping: 12, stiffness: 160, mass: 1, duration: 400 },
    intensity: 0.75,
    canInterrupt: true,
  },
  
  // Neutral/Default
  neutral: {
    transition: { type: 'spring', damping: 20, stiffness: 100, mass: 1, duration: 300 },
    intensity: 0.3,
    canInterrupt: true,
  },
  idle: {
    transition: { type: 'spring', damping: 20, stiffness: 100, mass: 1, duration: 300 },
    intensity: 0.3,
    canInterrupt: true,
  },
}

/**
 * Emotion to visual expression mapping
 */
export const EMOTION_EXPRESSIONS = {
  happy: {
    mouth: 'smile',
    eyes: 'open',
    eyebrows: 'raised',
    cheeks: 'blushed',
    animation: 'pulse'
  },
  excited: {
    mouth: 'openMouth',
    eyes: 'wide',
    eyebrows: 'raised',
    cheeks: 'blushed',
    animation: 'bounce',
    sparkles: true
  },
  love: {
    mouth: 'smile',
    eyes: 'hearts',
    eyebrows: 'soft',
    cheeks: 'bright',
    animation: 'float',
    hearts: true
  },
  sad: {
    mouth: 'frown',
    eyes: 'sad',
    eyebrows: 'sad',
    cheeks: 'pale',
    animation: 'droop',
    tears: true
  },
  confused: {
    mouth: 'uncertain',
    eyes: 'confused',
    eyebrows: 'furrowed',
    cheeks: 'neutral',
    animation: 'tilt',
    questionMarks: true
  },
  frustrated: {
    mouth: 'angry',
    eyes: 'narrow',
    eyebrows: 'angry',
    cheeks: 'flushed',
    animation: 'shake'
  },
  thinking: {
    mouth: 'thinking',
    eyes: 'looking_up',
    eyebrows: 'raised',
    cheeks: 'neutral',
    animation: 'nod',
    thoughtCloud: true
  },
  warning: {
    mouth: 'straight',
    eyes: 'alert',
    eyebrows: 'raised',
    cheeks: 'neutral',
    animation: 'pulse',
    warningIcon: true
  },
  neutral: {
    mouth: 'neutral',
    eyes: 'open',
    eyebrows: 'neutral',
    cheeks: 'neutral',
    animation: 'none'
  },
  listening: {
    mouth: 'neutral',
    eyes: 'open',
    eyebrows: 'neutral',
    cheeks: 'neutral',
    animation: 'listen'
  },
  speaking: {
    mouth: 'open',
    eyes: 'open',
    eyebrows: 'neutral',
    cheeks: 'neutral',
    animation: 'talk'
  }
}

/**
 * Get animation config for emotion
 */
export function getEmotionAnimation(emotion) {
  return EMOTION_ANIMATIONS[emotion] || EMOTION_ANIMATIONS.neutral
}

/**
 * Get expression mapping for emotion
 */
export function getEmotionExpression(emotion) {
  return EMOTION_EXPRESSIONS[emotion] || EMOTION_EXPRESSIONS.neutral
}

/**
 * Determine if emotion can interrupt current emotion
 */
export function canTransitionTo(currentEmotion, nextEmotion) {
  const currentConfig = getEmotionAnimation(currentEmotion)
  const nextConfig = getEmotionAnimation(nextEmotion)

  // If current emotion cannot be interrupted, don't switch
  if (!currentConfig.canInterrupt) {
    return false
  }

  // If next emotion is high priority, allow it
  const priorityEmotions = ['warning', 'excited', 'sad']
  if (priorityEmotions.includes(nextEmotion)) {
    return true
  }

  return true
}

/**
 * Calculate emotion blend between two emotions
 */
export function blendEmotions(emotion1, emotion2, blend = 0.5) {
  const config1 = getEmotionAnimation(emotion1)
  const config2 = getEmotionAnimation(emotion2)

  return {
    intensity: config1.intensity * (1 - blend) + config2.intensity * blend,
    canInterrupt: config1.canInterrupt || config2.canInterrupt,
    transition: config2.transition
  }
}

export default {
  EMOTION_ANIMATIONS,
  EMOTION_EXPRESSIONS,
  getEmotionAnimation,
  getEmotionExpression,
  canTransitionTo,
  blendEmotions,
}
