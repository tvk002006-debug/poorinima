import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../services/groqService.js', () => ({
  default: {
    generateResponse: vi.fn()
  }
}))

import groqService from '../services/groqService.js'
import { detectEmotion, clearEmotionCache, getCacheStats } from '../services/emotionService.js'

const message = 'Thank you'

describe('EmotionService cache behavior', () => {
  beforeEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
    clearEmotionCache()
  })

  it('misses cache on first call and hits cache on repeated identical message', async () => {
    groqService.generateResponse.mockResolvedValueOnce(JSON.stringify({ emotion: 'love', confidence: 0.9 }))

    const first = await detectEmotion(message)
    expect(first.fromCache).toBeUndefined()
    expect(groqService.generateResponse).toHaveBeenCalledTimes(1)

    const second = await detectEmotion(message)
    expect(second.fromCache).toBe(true)
    expect(groqService.generateResponse).toHaveBeenCalledTimes(1)
    expect(getCacheStats().size).toBe(1)
  })

  it('treats same text with different casing as separate cache entries', async () => {
    groqService.generateResponse.mockResolvedValueOnce(JSON.stringify({ emotion: 'love', confidence: 0.9 }))
    const first = await detectEmotion('Thank you')

    groqService.generateResponse.mockResolvedValueOnce(JSON.stringify({ emotion: 'love', confidence: 0.9 }))
    const second = await detectEmotion('thank you')

    expect(groqService.generateResponse).toHaveBeenCalledTimes(2)
    expect(getCacheStats().size).toBe(2)
    expect(first.emotion).toBe('love')
    expect(second.emotion).toBe('love')
  })

  it('expires the cache after 5 minutes and reruns Groq detection', async () => {
    const now = Date.now()
    vi.useFakeTimers({ now })

    groqService.generateResponse.mockResolvedValueOnce(JSON.stringify({ emotion: 'love', confidence: 0.9 }))
    const first = await detectEmotion(message)
    expect(first.fromCache).toBeUndefined()
    expect(groqService.generateResponse).toHaveBeenCalledTimes(1)

    vi.setSystemTime(now + 5 * 60 * 1000 + 1)

    groqService.generateResponse.mockResolvedValueOnce(JSON.stringify({ emotion: 'love', confidence: 0.9 }))
    const second = await detectEmotion(message)
    expect(second.fromCache).toBeUndefined()
    expect(groqService.generateResponse).toHaveBeenCalledTimes(2)
  })
})
