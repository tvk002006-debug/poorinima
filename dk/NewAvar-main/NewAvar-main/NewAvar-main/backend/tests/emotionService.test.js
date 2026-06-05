import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../services/groqService.js', () => ({
  default: {
    generateResponse: vi.fn()
  }
}))

import groqService from '../services/groqService.js'
import {
  detectEmotion,
  detectEmotionsBatch,
  clearEmotionCache,
  getEmotionStrength,
  isPositiveEmotion,
  isNegativeEmotion,
  VALID_EMOTIONS,
} from '../services/emotionService.js'

const messageCases = [
  {
    message: "I finally completed my AI project!",
    expectedEmotion: 'excited',
    expectedAvatarState: 'excited',
    confidence: 0.96,
    note: 'Strong celebration message should classify as excited',
  },
  {
    message: 'Thank you so much ❤️',
    expectedEmotion: 'love',
    expectedAvatarState: 'love',
    confidence: 0.94,
    note: 'Gratitude and affection should map to love',
  },
  {
    message: "I'm really happy today.",
    expectedEmotion: 'happy',
    expectedAvatarState: 'happy',
    confidence: 0.92,
    note: 'Positive mood should classify as happy',
  },
  {
    message: "I don't understand this code.",
    expectedEmotion: 'confused',
    expectedAvatarState: 'confused',
    confidence: 0.88,
    note: 'Lack of understanding should classify as confused',
  },
  {
    message: 'This bug is driving me crazy.',
    expectedEmotion: 'frustrated',
    expectedAvatarState: 'sad',
    confidence: 0.91,
    note: 'Frustration should map to a sad avatar state',
  },
  {
    message: "I'm feeling sad today.",
    expectedEmotion: 'sad',
    expectedAvatarState: 'sad',
    confidence: 0.92,
    note: 'Explicit sadness should classify as sad',
  },
  {
    message: 'Can you explain this step by step?',
    expectedEmotion: 'thinking',
    expectedAvatarState: 'thinking',
    confidence: 0.89,
    note: 'Requesting explanation should classify as thinking',
  },
  {
    message: 'I think something is wrong with this medicine.',
    expectedEmotion: 'warning',
    expectedAvatarState: 'thinking',
    confidence: 0.87,
    note: 'Safety concern should classify as warning and map to a supported avatar state',
  },
  {
    message: 'Hello',
    expectedEmotion: 'neutral',
    expectedAvatarState: 'neutral',
    confidence: 0.82,
    note: 'Simple greeting should classify as neutral',
  },
  {
    message: "Wow! That's amazing!",
    expectedEmotion: 'excited',
    expectedAvatarState: 'excited',
    confidence: 0.98,
    note: 'Clear excitement should classify as excited',
  },
  {
    message: "I'm nervous about tomorrow.",
    expectedEmotion: 'warning',
    expectedAvatarState: 'thinking',
    confidence: 0.86,
    note: 'Anxious anticipation should classify as warning',
  },
  {
    message: 'The prescription analysis worked!',
    expectedEmotion: 'happy',
    expectedAvatarState: 'happy',
    confidence: 0.91,
    note: 'Positive prescription outcome should classify as happy',
  },
  {
    message: "I'm stuck and don't know what to do.",
    expectedEmotion: 'frustrated',
    expectedAvatarState: 'sad',
    confidence: 0.90,
    note: 'Being stuck should classify as frustrated',
  },
  {
    message: 'Good morning.',
    expectedEmotion: 'neutral',
    expectedAvatarState: 'neutral',
    confidence: 0.80,
    note: 'Neutral greeting should classify as neutral',
  },
]

describe('EmotionService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearEmotionCache()
  })

  it('exports the known valid emotion set', () => {
    expect(VALID_EMOTIONS).toEqual(
      expect.arrayContaining([
        'happy',
        'excited',
        'love',
        'sad',
        'confused',
        'frustrated',
        'thinking',
        'warning',
        'neutral',
      ])
    )
  })

  messageCases.forEach(({ message, expectedEmotion, confidence, note }) => {
    it(`detects ${expectedEmotion} for message: ${message} (${note})`, async () => {
      groqService.generateResponse.mockResolvedValueOnce(
        JSON.stringify({ emotion: expectedEmotion, confidence })
      )

      const result = await detectEmotion(message)
      expect(result.emotion).toBe(expectedEmotion)
      expect(result.confidence).toBeCloseTo(confidence, 2)
    })
  })

  it('falls back to neutral when confidence is below threshold', async () => {
    const message = 'This may be wrong or uncertain.'
    groqService.generateResponse.mockResolvedValueOnce(
      JSON.stringify({ emotion: 'confused', confidence: 0.58 })
    )

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = await detectEmotion(message)

    expect(result.emotion).toBe('neutral')
    expect(result.confidence).toBe(0.58)
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Low confidence (0.58). Falling back to neutral.')
    )
    warnSpy.mockRestore()
  })

  it('returns neutral for invalid Groq output and logs uncertainty', async () => {
    groqService.generateResponse.mockResolvedValueOnce('I feel excited but cannot output JSON')
    const result = await detectEmotion('An invalid response test')

    expect(result.emotion).toBe('neutral')
    expect(result.confidence).toBe(0.5)
  })

  it('normalizes invalid emotion labels to neutral', async () => {
    groqService.generateResponse.mockResolvedValueOnce(
      JSON.stringify({ emotion: 'angry', confidence: 0.82 })
    )

    const result = await detectEmotion('Angry text should not be accepted as valid')
    expect(result.emotion).toBe('neutral')
    expect(result.confidence).toBe(0.82)
  })

  it('caches emotion detection results and returns cached values', async () => {
    const message = 'Caching should preserve the last result.'
    groqService.generateResponse.mockResolvedValueOnce(
      JSON.stringify({ emotion: 'happy', confidence: 0.95 })
    )

    const first = await detectEmotion(message)
    const second = await detectEmotion(message)

    expect(first.fromCache).toBeUndefined()
    expect(second.fromCache).toBe(true)
    expect(second.emotion).toBe('happy')
  })

  it('processes a batch of messages and returns structured results', async () => {
    groqService.generateResponse
      .mockResolvedValueOnce(JSON.stringify({ emotion: 'happy', confidence: 0.9 }))
      .mockResolvedValueOnce(JSON.stringify({ emotion: 'sad', confidence: 0.85 }))

    const results = await detectEmotionsBatch([
      'The prescription analysis worked!',
      "I'm feeling low today."
    ])

    expect(results).toEqual([
      { message: 'The prescription analysis worked!', emotion: 'happy', confidence: 0.9 },
      { message: "I'm feeling low today.", emotion: 'sad', confidence: 0.85 },
    ])
  })

  it('calculates emotion strength and positive / negative classification correctly', () => {
    expect(getEmotionStrength('excited', 0.9)).toBeCloseTo(0.81, 2)
    expect(getEmotionStrength('neutral', 0.7)).toBeCloseTo(0.21, 2)
    expect(isPositiveEmotion('happy')).toBe(true)
    expect(isPositiveEmotion('warning')).toBe(false)
    expect(isNegativeEmotion('frustrated')).toBe(true)
    expect(isNegativeEmotion('love')).toBe(false)
  })
})
