import { v4 as uuidv4 } from 'uuid'
import memoryService from './memoryService.js'
import summaryGenerator from './summaryGenerator.js'
import factExtractionService from './factExtractionService.js'
import contextBuilder from './contextBuilder.js'

// LRU Cache to prevent unbounded memory growth
class LRUCache {
  constructor(maxSize = 1000) {
    this.maxSize = maxSize
    this.cache = new Map()
  }

  set(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key)
    }

    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value
      console.warn(`LRU cache at capacity, removing: ${firstKey}`)
      this.cache.delete(firstKey)
    }

    this.cache.set(key, value)
  }

  get(key) {
    if (!this.cache.has(key)) return null
    const value = this.cache.get(key)
    this.cache.delete(key)
    this.cache.set(key, value)
    return value
  }

  has(key) {
    return this.cache.has(key)
  }

  delete(key) {
    return this.cache.delete(key)
  }

  get size() {
    return this.cache.size
  }

  [Symbol.iterator]() {
    return this.cache[Symbol.iterator]()
  }
}

class SessionManager {
  constructor() {
    this.activeSessions = new LRUCache(1000) // FIX: Bounded to 1000 sessions max
    this.SESSION_TIMEOUT = 30 * 60 * 1000 // 30 minutes
    this.CLEANUP_INTERVAL = 5 * 60 * 1000 // Check every 5 minutes

    // Start cleanup interval
    this._startCleanupInterval()
  }

  _startCleanupInterval() {
    setInterval(async () => {
      await this._cleanupExpiredSessions()
    }, this.CLEANUP_INTERVAL)
  }

  async _cleanupExpiredSessions() {
    const now = Date.now()
    const expiredSessions = []

    // FIX: Work with LRU cache structure
    for (const [sessionId, session] of this.activeSessions.cache) {
      if (now - session.lastActivity > this.SESSION_TIMEOUT) {
        expiredSessions.push(sessionId)
      }
    }

    for (const sessionId of expiredSessions) {
      await this.endSession(sessionId)
      this.activeSessions.delete(sessionId)
    }

    console.log(`[SessionManager] Cleaned up ${expiredSessions.length} expired sessions. Cache size: ${this.activeSessions.size}`)

    // Also cleanup database
    await memoryService.cleanupExpiredSessions()
  }

  // Create new session
  async createSession(userId, title = 'New Conversation') {
    const sessionId = uuidv4()

    const session = await memoryService.createSession(userId, sessionId, title)

    // Cache in memory
    this.activeSessions.set(sessionId, {
      userId,
      sessionId,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      messageCount: 0,
    })

    return session
  }

  // Get or create session for user
  async getOrCreateSession(userId, preferredSessionId = null) {
    // If specific session requested
    if (preferredSessionId) {
      const session = await memoryService.getSession(preferredSessionId)
      if (session && session.userId.toString() === userId.toString()) {
        await this._touchSession(preferredSessionId)
        return session
      }
    }

    // Find active session for user
    const activeSession = await memoryService.getActiveSession(userId)
    if (activeSession) {
      await this._touchSession(activeSession.sessionId)
      return activeSession
    }

    // Create new session
    return await this.createSession(userId)
  }

  // Touch session to update activity
  async _touchSession(sessionId) {
    const session = this.activeSessions.get(sessionId)
    if (session) {
      session.lastActivity = Date.now()
    }

    // Also update in database
    const dbSession = await memoryService.getSession(sessionId)
    if (dbSession) {
      await dbSession.updateActivity()
    }
  }

  // Add message to session
  async addMessage(sessionId, role, content, options = {}) {
    await this._touchSession(sessionId)

    const { message, session } = await memoryService.addMessage(sessionId, role, content, options)

    // Update message count in cache
    const cached = this.activeSessions.get(sessionId)
    if (cached) {
      cached.messageCount = session.messages.length
    }

    // Update emotional state for new user messages
    if (role === 'user') {
      try {
        await summaryGenerator.updateEmotionalState(sessionId, content, role, options.isVoice || false)
      } catch (error) {
        console.warn('Emotion update error:', error)
      }
    }

    return { message, session }
  }

  // Get context for AI request
  async getContext(sessionId, options = {}) {
    await this._touchSession(sessionId)

    const contextType = options.fullContext ? 'full' : 'minimal'

    try {
      if (contextType === 'full') {
        return await contextBuilder.buildFullContext(sessionId)
      } else {
        return await contextBuilder.buildMinimalContext(sessionId)
      }
    } catch (error) {
      console.error('Context building error:', error)
      // Return minimal fallback context
      return {
        prompt: '',
        sessionContext: await memoryService.getSessionContext(sessionId),
        metadata: { totalTokens: 0, sections: [] },
      }
    }
  }

  // Get emotion guidance for avatar
  async getEmotionGuidance(sessionId) {
    try {
      return await summaryGenerator.getEmotionGuidance(sessionId)
    } catch (error) {
      console.warn('Emotion guidance error:', error)
      return { emotion: 'neutral', intensity: 0.5 }
    }
  }

  // End session
  async endSession(sessionId) {
    // Remove from cache
    this.activeSessions.delete(sessionId)

    // End in database
    const session = await memoryService.endSession(sessionId)

    return session
  }

  // Pause session (user away but not ended)
  async pauseSession(sessionId) {
    const session = await memoryService.getSession(sessionId)
    if (!session) return null

    session.status = 'paused'
    await session.save()

    // Keep in cache but mark as paused
    const cached = this.activeSessions.get(sessionId)
    if (cached) {
      cached.status = 'paused'
    }

    return session
  }

  // Resume session
  async resumeSession(sessionId) {
    const session = await memoryService.getSession(sessionId)
    if (!session) return null

    session.status = 'active'
    await session.updateActivity()

    // Update cache
    this.activeSessions.set(sessionId, {
      userId: session.userId,
      sessionId,
      createdAt: session.startedAt.getTime(),
      lastActivity: Date.now(),
      messageCount: session.messages.length,
      status: 'active',
    })

    return session
  }

  // Get session stats
  async getSessionStats(sessionId) {
    const session = await memoryService.getSession(sessionId)
    if (!session) return null

    const cached = this.activeSessions.get(sessionId)

    return {
      sessionId,
      messageCount: session.messages.length,
      duration: Date.now() - session.startedAt.getTime(),
      lastActivity: session.lastActivityAt,
      activeTopics: session.activeTopics.length,
      emotionShifts: session.emotionalState.emotionShifts,
      isActive: cached?.status === 'active' || session.status === 'active',
    }
  }

  // Get user session history
  async getUserSessions(userId, limit = 10) {
    return await memoryService.getUserSessions(userId, limit)
  }

  // Archive old sessions
  async archiveOldSessions(userId, keepActive = 5) {
    await memoryService.archiveOldSessions(userId, keepActive)
  }

  // Force generate summary
  async forceGenerateSummary(sessionId) {
    return await summaryGenerator.generateSummary(sessionId)
  }

  // Get memory summary for UI
  async getMemorySummary(userId) {
    return await memoryService.getUserMemorySummary(userId)
  }

  // Get active session count (for monitoring)
  getActiveSessionCount() {
    return this.activeSessions.size
  }

  // Get session IDs for user
  getUserActiveSessionIds(userId) {
    const sessions = []
    for (const [sessionId, session] of this.activeSessions) {
      if (session.userId.toString() === userId.toString()) {
        sessions.push(sessionId)
      }
    }
    return sessions
  }
}

export default new SessionManager()
