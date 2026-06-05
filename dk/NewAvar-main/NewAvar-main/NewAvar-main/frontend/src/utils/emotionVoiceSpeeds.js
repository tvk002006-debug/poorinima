export const EMOTION_VOICE_PROFILE = {
  excited: { rate: 1.15, pitch: 1.0 },
  happy: { rate: 1.05, pitch: 1.0 },
  neutral: { rate: 1.0, pitch: 1.0 },
  thinking: { rate: 0.95, pitch: 1.0 },
  sad: { rate: 0.9, pitch: 1.0 },
  warning: { rate: 0.95, pitch: 1.0 },
  love: { rate: 1.0, pitch: 1.0 },
  confused: { rate: 1.0, pitch: 1.0 },
  frustrated: { rate: 1.0, pitch: 1.0 },
}

export function getVoiceProfileForEmotion(emotion) {
  const normalized = String(emotion || '').toLowerCase()
  return EMOTION_VOICE_PROFILE[normalized] || { rate: 1.0, pitch: 1.0 }
}
