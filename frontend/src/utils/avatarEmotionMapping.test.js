import { describe, expect, it } from 'vitest'
import { mapEmotionToAvatarExpression, mapMemoryEmotionToAvatar } from './avatarEmotionMapping.js'

describe('Avatar emotion mapping utility', () => {
  const rawEmotionCases = [
    { emotion: 'excited', expected: 'excited' },
    { emotion: 'love', expected: 'love' },
    { emotion: 'happy', expected: 'happy' },
    { emotion: 'confused', expected: 'confused' },
    { emotion: 'frustrated', expected: 'sad' },
    { emotion: 'sad', expected: 'sad' },
    { emotion: 'warning', expected: 'thinking' },
    { emotion: 'thinking', expected: 'thinking' },
    { emotion: 'neutral', expected: 'neutral' },
    { emotion: 'unknown', expected: 'neutral' },
  ]

  rawEmotionCases.forEach(({ emotion, expected }) => {
    it(`maps raw emotion ${emotion} to avatar expression ${expected}`, () => {
      expect(mapEmotionToAvatarExpression(emotion)).toBe(expected)
    })
  })

  const memoryEmotionCases = [
    { memoryEmotion: 'happy', expected: 'happy' },
    { memoryEmotion: 'excited', expected: 'excited' },
    { memoryEmotion: 'focused', expected: 'thinking' },
    { memoryEmotion: 'confused', expected: 'confused' },
    { memoryEmotion: 'frustrated', expected: 'sad' },
    { memoryEmotion: 'sad', expected: 'sad' },
    { memoryEmotion: 'angry', expected: 'sad' },
    { memoryEmotion: 'surprised', expected: 'surprised' },
    { memoryEmotion: 'calm', expected: 'calm' },
    { memoryEmotion: 'neutral', expected: 'idle' },
    { memoryEmotion: 'unknown', expected: 'idle' },
  ]

  memoryEmotionCases.forEach(({ memoryEmotion, expected }) => {
    it(`maps memory emotion ${memoryEmotion} to avatar state ${expected}`, () => {
      expect(mapMemoryEmotionToAvatar(memoryEmotion)).toBe(expected)
    })
  })
})
