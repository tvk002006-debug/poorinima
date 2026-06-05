import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMOTION_VOICE_PROFILE, getVoiceProfileForEmotion } from '../utils/emotionVoiceSpeeds.js'

const mockStorage = {}
const localStorageMock = {
  getItem: (key) => (key in mockStorage ? mockStorage[key] : null),
  setItem: (key, value) => { mockStorage[key] = String(value) },
  removeItem: (key) => { delete mockStorage[key] },
  clear: () => { Object.keys(mockStorage).forEach((key) => delete mockStorage[key]) },
}

let useAvatarStore

describe('Avatar voice and emotion store', () => {
  beforeAll(async () => {
    vi.stubGlobal('window', { localStorage: localStorageMock })
    vi.stubGlobal('localStorage', localStorageMock)
    const storeModule = await import('./avatarStore.js')
    useAvatarStore = storeModule.default
  })

  beforeEach(() => {
    localStorageMock.clear()
    useAvatarStore.getState().reset()
  })

  it('applies expected speech rates for emotion-aware voice', () => {
    Object.entries(EMOTION_VOICE_PROFILE).forEach(([emotion, profile]) => {
      useAvatarStore.getState().reset()
      useAvatarStore.getState().setEmotion(emotion, 'ai', 0.5, 0.9)
      const state = useAvatarStore.getState()
      expect(state.emotion).toBe(emotion)
      expect(state.speechRate).toBe(profile.rate)
      expect(state.speechPitch).toBe(profile.pitch)
    })
  })

  it('maps the configured voice profile helper for requested values', () => {
    expect(getVoiceProfileForEmotion('excited').rate).toBe(1.15)
    expect(getVoiceProfileForEmotion('happy').rate).toBe(1.05)
    expect(getVoiceProfileForEmotion('neutral').rate).toBe(1.0)
    expect(getVoiceProfileForEmotion('thinking').rate).toBe(0.95)
    expect(getVoiceProfileForEmotion('sad').rate).toBe(0.9)
    expect(getVoiceProfileForEmotion('warning').rate).toBe(0.95)
    expect(getVoiceProfileForEmotion('love').rate).toBe(1.0)
    expect(getVoiceProfileForEmotion('confused').rate).toBe(1.0)
  })

  it('uses 1.00x speed when emotion-aware voice is disabled', () => {
    useAvatarStore.getState().setVoiceEmotion(false)
    useAvatarStore.getState().setEmotion('excited', 'ai', 0.8, 0.95)
    expect(useAvatarStore.getState().speechRate).toBe(1.0)
    expect(useAvatarStore.getState().emotion).toBe('excited')
  })

  it('still updates avatar emotion when emotion-aware voice is disabled', () => {
    useAvatarStore.getState().setVoiceEmotion(false)
    useAvatarStore.getState().setEmotion('happy', 'ai', 0.6, 0.9)
    expect(useAvatarStore.getState().emotion).toBe('happy')
    expect(useAvatarStore.getState().speechRate).toBe(1.0)
  })

  it('toggles emotion-aware voice without losing avatar state', () => {
    useAvatarStore.getState().setVoiceEmotion(false)
    useAvatarStore.getState().setEmotion('happy', 'ai', 0.4, 0.8)
    expect(useAvatarStore.getState().speechRate).toBe(1.0)

    useAvatarStore.getState().setVoiceEmotion(true)
    useAvatarStore.getState().setEmotion('thinking', 'ai', 0.4, 0.8)
    expect(useAvatarStore.getState().speechRate).toBe(0.95)
    expect(useAvatarStore.getState().emotion).toBe('thinking')
  })
})
