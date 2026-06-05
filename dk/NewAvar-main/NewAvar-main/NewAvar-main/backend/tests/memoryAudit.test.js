import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import mongoose from 'mongoose'

vi.mock('../services/factExtractionService.js', () => {
  return {
    default: {
      extractFacts: vi.fn(async (userId, message, role = 'user', options = {}) => {
        const facts = []
        if (/my name is ([A-Za-z]+)/i.test(message)) {
          facts.push({ type: 'profile', key: 'name', value: message.match(/my name is ([A-Za-z]+)/i)[1], confidence: 0.95 })
        }
        if (/prefer .*Tamil/i.test(message) || /i prefer Tamil/i.test(message)) {
          facts.push({ type: 'preference', key: 'primary', value: 'Tamil', confidence: 0.9, category: 'language' })
        }
        if (/work as a developer/i.test(message)) {
          facts.push({ type: 'profile', key: 'occupation', value: 'developer', confidence: 0.9 })
        }
        return { facts, updatedMemory: facts.length > 0 }
      }),
    },
  }
})

vi.mock('../services/summaryGenerator.js', () => {
  return {
    default: {
      shouldGenerateSummary: vi.fn(async () => true),
      generateSummary: vi.fn(async sessionId => {
        const module = await import('../models/ChatSession.js')
        const ChatSessionModel = module.default
        const session = await ChatSessionModel.findOne({ sessionId })
        if (!session) return null
        session.summary.current = 'Mocked summary for audit validation.'
        session.summary.exchangeCount = 0
        await session.save()
        return session.summary.current
      }),
      updateEmotionalState: vi.fn(async () => {}),
      getEmotionGuidance: vi.fn(async () => ({ emotion: 'neutral', intensity: 0.5 })),
    },
  }
})

import ChatSession from '../models/ChatSession.js'
import UserMemory from '../models/UserMemory.js'
import User from '../models/User.js'
import memoryService from '../services/memoryService.js'
import sessionManager from '../services/sessionManager.js'
import factExtractionService from '../services/factExtractionService.js'
import summaryGenerator from '../services/summaryGenerator.js'
import contextBuilder from '../services/contextBuilder.js'

let testUserId
let testUser
let testSessionId

describe('VOAV Memory System - Comprehensive Audit', () => {
  beforeAll(async () => {
    // Connect to test database
    // Assumes MongoDB is running
    try {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/voav_test')
    } catch (err) {
      console.error('DB Connection failed:', err.message)
    }

    // Create test user
    testUser = await User.create({
      name: `Test User ${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'testpass123',
    })
    testUserId = testUser._id
  })

  afterAll(async () => {
    // Cleanup
    await User.deleteMany({ _id: testUserId })
    await UserMemory.deleteMany({ userId: testUserId })
    await ChatSession.deleteMany({ userId: testUserId })
    await mongoose.disconnect()
  })

  // ==================== CRITICAL ISSUE TESTS ====================

  describe('CRITICAL: Message Race Conditions', () => {
    it('should handle concurrent message additions without data corruption', async () => {
      const session = await sessionManager.createSession(testUserId)
      testSessionId = session.sessionId

      // Simulate concurrent additions
      const promises = []
      for (let i = 0; i < 10; i++) {
        promises.push(
          memoryService.addMessage(
            testSessionId,
            i % 2 === 0 ? 'user' : 'assistant',
            `Message ${i}`
          )
        )
      }

      await Promise.all(promises)

      const finalSession = await ChatSession.findOne({ sessionId: testSessionId })

      // Verify no duplicates
      const messageContents = finalSession.messages.map(m => m.content)
      const uniqueContents = new Set(messageContents)

      expect(uniqueContents.size).toBe(10)
      expect(finalSession.messages.length).toBe(10)
    })
  })

  describe('CRITICAL: Session Manager Cache Overflow', () => {
    it('should not allow unbounded cache growth', async () => {
      // Create more than the cache capacity to force eviction
      for (let i = 0; i < 1100; i++) {
        await sessionManager.createSession(testUserId, `Test Session ${i}`)
      }

      const cacheAfterCreation = sessionManager.activeSessions.size
      console.log(`Cache size after 1100 sessions: ${cacheAfterCreation}`)

      expect(cacheAfterCreation).toBeLessThanOrEqual(1000)
      expect(cacheAfterCreation).toBeGreaterThan(0)
    })
  })

  describe('CRITICAL: Message Pruning Without Summary', () => {
    it('should generate a summary before pruning and preserve summary context', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Add 35 messages to trigger summary generation and pruning
      for (let i = 0; i < 35; i++) {
        await memoryService.addMessage(
          session.sessionId,
          i % 2 === 0 ? 'user' : 'assistant',
          `This is message number ${i}. Important context here.`
        )
      }

      const finalSession = await ChatSession.findOne({ sessionId: session.sessionId })

      console.log(`Final message count: ${finalSession.messages.length}`)
      console.log(`Summary generated: ${finalSession.summary.current ? 'Yes' : 'No'}`)

      expect(finalSession.messages.length).toBeLessThanOrEqual(30)
      expect(finalSession.summary.current).toBe('Mocked summary for audit validation.')
    })
  })

  describe('CRITICAL: Fact Extraction Not Saved to Long-Term Memory', () => {
    it('should extract name and save to UserMemory via memoryService', async () => {
      const session = await sessionManager.createSession(testUserId)
      const testMessage = 'My name is Dinesh and I work as a developer'

      await memoryService.addMessage(session.sessionId, 'user', testMessage)

      const userMemory = await UserMemory.findOne({ userId: testUserId })
      const nameInProfile = userMemory.profile.name || userMemory.profile.preferredName

      console.log(`Name in profile: ${nameInProfile}`)
      expect(nameInProfile).toBe('Dinesh')
    })
  })

  describe('CRITICAL: Preference Deduplication', () => {
    it('should not create duplicate preferences', async () => {
      // Set preference
      await memoryService.setPreference(testUserId, 'language', 'preference', 'English', 0.9)

      // Set same preference again
      await memoryService.setPreference(testUserId, 'language', 'preference', 'English', 0.95)

      const userMemory = await UserMemory.findOne({ userId: testUserId })
      const languagePrefs = userMemory.preferences.filter(p => p.key === 'preference' && p.category === 'language')

      console.log(`Language preferences count: ${languagePrefs.length}`)
      console.log(`Preferences:`, languagePrefs)

      expect(languagePrefs.length).toBe(1)
      expect(languagePrefs[0].value).toBe('English')
      expect(languagePrefs[0].confidence).toBe(0.95)
    })

    it('should handle contradictory preferences correctly', async () => {
      // Set preference
      await memoryService.setPreference(testUserId, 'language', 'primary', 'English', 0.9)

      // Change preference
      await memoryService.setPreference(testUserId, 'language', 'primary', 'Tamil', 0.9)

      const userMemory = await UserMemory.findOne({ userId: testUserId })
      const primaryLangPrefs = userMemory.preferences.filter(p => p.key === 'primary' && p.category === 'language')

      console.log(`Primary language prefs: ${primaryLangPrefs.length}`)
      console.log(`Values:`, primaryLangPrefs.map(p => p.value))

      expect(primaryLangPrefs.length).toBe(1)
      expect(primaryLangPrefs[0].value).toBe('Tamil')
    })
  })

  describe('CRITICAL: Voice Message Emotion Not Tracked', () => {
    it('should capture emotion for voice messages', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Add voice message
      await memoryService.addMessage(
        session.sessionId,
        'user',
        'I am very excited about this project',
        {
          isVoice: true,
          voiceDuration: 3500,
          emotion: 'excited', // Should be captured
          emotionIntensity: 0.8,
        }
      )

      const finalSession = await ChatSession.findOne({ sessionId: session.sessionId })
      const voiceMessage = finalSession.messages[finalSession.messages.length - 1]

      console.log(`Voice message emotion: ${voiceMessage.emotion}`)
      console.log(`Voice message intensity: ${voiceMessage.emotionIntensity}`)

      expect(voiceMessage.isVoice).toBe(true)
      expect(voiceMessage.emotion).toBe('excited') // THIS MIGHT BE NULL
      expect(voiceMessage.emotionIntensity).toBeGreaterThan(0.5)
    })
  })

  // ==================== WORKING MEMORY TESTS ====================

  describe('Working Memory: 50 Message Test', () => {
    it('should maintain only last 30 messages', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Add 50 messages
      for (let i = 0; i < 50; i++) {
        await memoryService.addMessage(
          session.sessionId,
          i % 2 === 0 ? 'user' : 'assistant',
          `Message ${i}: This is message number ${i}`
        )
      }

      const finalSession = await ChatSession.findOne({ sessionId: session.sessionId })

      console.log(`Total messages stored: ${finalSession.messages.length}`)
      console.log(`First message content: ${finalSession.messages[0].content}`)
      console.log(`Last message content: ${finalSession.messages[finalSession.messages.length - 1].content}`)

      // Should have exactly 30
      expect(finalSession.messages.length).toBe(30)

      // Should be messages 20-49
      const firstMessageNum = parseInt(finalSession.messages[0].content.match(/\d+/)[0])
      expect(firstMessageNum).toBeGreaterThanOrEqual(20)
    })

    it('should not have duplicate messages', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Add messages rapidly
      const promises = []
      for (let i = 0; i < 20; i++) {
        promises.push(
          memoryService.addMessage(session.sessionId, 'user', `Rapid message ${i}`)
        )
      }
      await Promise.all(promises)

      const finalSession = await ChatSession.findOne({ sessionId: session.sessionId })
      const contents = finalSession.messages.map(m => m.content)
      const uniqueContents = new Set(contents)

      console.log(`Total messages: ${finalSession.messages.length}`)
      console.log(`Unique messages: ${uniqueContents.size}`)

      expect(uniqueContents.size).toBe(finalSession.messages.length)
    })
  })

  // ==================== SUMMARY MEMORY TESTS ====================

  describe('Summary Memory: 100 Message Test', () => {
    it('should generate summary every 10 exchanges', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Add 20 messages (10 exchanges)
      for (let i = 0; i < 20; i++) {
        await memoryService.addMessage(
          session.sessionId,
          i % 2 === 0 ? 'user' : 'assistant',
          i % 2 === 0 ? `User message ${i} about AI Avatar` : `Assistant response to ${i}`
        )
      }

      // Trigger summary generation
      const shouldGen = await summaryGenerator.shouldGenerateSummary(session.sessionId)
      console.log(`Should generate summary: ${shouldGen}`)

      if (shouldGen) {
        await summaryGenerator.generateSummary(session.sessionId)
      }

      const finalSession = await ChatSession.findOne({ sessionId: session.sessionId })
      console.log(`Summary present: ${finalSession.summary.current ? 'Yes' : 'No'}`)
      console.log(`Summary content: ${finalSession.summary.current}`)
      console.log(`Exchange count: ${finalSession.summary.exchangeCount}`)

      expect(finalSession.summary.current).not.toBe('') // Should have summary
    })
  })

  // ==================== LONG-TERM MEMORY TESTS ====================

  describe('Long-Term Memory: Name Recall', () => {
    it('should recall user name after 20 messages', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Message 1: User provides name
      await memoryService.addMessage(session.sessionId, 'user', 'My name is Dinesh')

      // 20 more messages
      for (let i = 0; i < 20; i++) {
        await memoryService.addMessage(
          session.sessionId,
          i % 2 === 0 ? 'user' : 'assistant',
          `Message ${i}`
        )
      }

      // Get user memory
      const userMemory = await UserMemory.findOne({ userId: testUserId })
      const storedName = userMemory.profile.name || userMemory.profile.preferredName

      console.log(`Stored name: ${storedName}`)

      expect(storedName).toBe('Dinesh') // THIS WILL LIKELY FAIL
    })

    it('should recall user preferences after 30 messages', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Message 1: User provides preference
      await memoryService.addMessage(session.sessionId, 'user', 'I prefer Tamil')

      // 30 more messages
      for (let i = 0; i < 30; i++) {
        await memoryService.addMessage(
          session.sessionId,
          i % 2 === 0 ? 'user' : 'assistant',
          `Message ${i}`
        )
      }

      // Get user memory
      const userMemory = await UserMemory.findOne({ userId: testUserId })
      const preferences = userMemory.preferences.filter(p => p.value === 'Tamil')

      console.log(`Stored preferences: ${preferences.length}`)
      console.log(`Preferences values:`, preferences.map(p => p.value))

      expect(preferences.length).toBeGreaterThan(0) // THIS WILL LIKELY FAIL
    })
  })

  // ==================== EMOTION MEMORY TESTS ====================

  describe('Emotion Memory Tests', () => {
    it('should track emotion state changes', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Add happy message
      await memoryService.updateSessionEmotion(session.sessionId, 'happy', 0.8)

      // Add sad message
      await memoryService.updateSessionEmotion(session.sessionId, 'sad', 0.6)

      // Add excited message
      await memoryService.updateSessionEmotion(session.sessionId, 'excited', 0.9)

      const finalSession = await ChatSession.findOne({ sessionId: session.sessionId })

      console.log(`Current emotion: ${finalSession.emotionalState.current}`)
      console.log(`Emotion history length: ${finalSession.emotionalState.history.length}`)
      console.log(`Emotion shifts: ${finalSession.emotionalState.emotionShifts}`)
      console.log(`Dominant emotion: ${finalSession.emotionalState.dominantEmotion}`)

      expect(finalSession.emotionalState.current).toBe('excited')
      expect(finalSession.emotionalState.history.length).toBeGreaterThan(0)
      expect(finalSession.emotionalState.emotionShifts).toBeGreaterThan(0)
    })
  })

  // ==================== CONTEXT BUILDER TESTS ====================

  describe('Context Builder Analysis', () => {
    it('should build context within token limits', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Add some messages
      for (let i = 0; i < 10; i++) {
        await memoryService.addMessage(
          session.sessionId,
          i % 2 === 0 ? 'user' : 'assistant',
          `This is a sample message about testing the context builder. Message ${i}`
        )
      }

      // Build context
      const context = await contextBuilder.buildContext(session.sessionId)

      console.log(`Total tokens: ${context.metadata.totalTokens}`)
      console.log(`Max allowed: ${contextBuilder.MAX_CONTEXT_TOKENS}`)
      console.log(`Sections included:`, context.metadata.sections.map(s => s.name))

      expect(context.metadata.totalTokens).toBeLessThanOrEqual(contextBuilder.MAX_CONTEXT_TOKENS)
      expect(context.prompt).toBeTruthy()
    })
  })

  // ==================== SESSION MANAGEMENT TESTS ====================

  describe('Session Management', () => {
    it('should handle session expiry correctly', async () => {
      const session = await sessionManager.createSession(testUserId)

      // Session should be active
      let activeSession = await ChatSession.findOne({ sessionId: session.sessionId })
      expect(activeSession.status).toBe('active')

      // Manually set to expired
      activeSession.expiresAt = new Date(Date.now() - 1000) // Past time
      await activeSession.save()

      // Try to get expired session
      const retrieved = await memoryService.getSession(session.sessionId)
      console.log(`Retrieved expired session: ${retrieved ? 'Yes' : 'No'}`)

      // THIS WILL LIKELY FAIL - getSession doesn't check expiry
      expect(retrieved).toBeNull() // EXPECTED TO FAIL
    })
  })
})

export default describe
