export const RAW_EMOTION_TO_AVATAR_EXPRESSION = {
  neutral: 'neutral',
  happy: 'happy',
  excited: 'excited',
  love: 'love',
  confused: 'confused',
  frustrated: 'sad',
  sad: 'sad',
  warning: 'thinking',
  thinking: 'thinking',
}

export function mapEmotionToAvatarExpression(emotion) {
  return RAW_EMOTION_TO_AVATAR_EXPRESSION[String(emotion).toLowerCase()] || 'neutral'
}

export const MEMORY_EMOTION_MAP = {
  happy: 'happy',
  excited: 'excited',
  focused: 'thinking',
  confused: 'confused',
  frustrated: 'sad',
  sad: 'sad',
  angry: 'sad',
  surprised: 'surprised',
  calm: 'calm',
  neutral: 'idle',
}

export function mapMemoryEmotionToAvatar(memoryEmotion) {
  return MEMORY_EMOTION_MAP[String(memoryEmotion).toLowerCase()] || 'idle'
}
