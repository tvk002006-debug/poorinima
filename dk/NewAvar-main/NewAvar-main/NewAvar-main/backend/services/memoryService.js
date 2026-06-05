import UserMemory from '../models/UserMemory.js'
import ChatSession from '../models/ChatSession.js'

class MemoryService {
  constructor() {
    this.cache = new Map()
    this.CACHE_TTL = 5 * 60 * 1000 // 5 minutes for user memory
    this.SESSION_CACHE_TTL = 0 // Always refresh session state from DB for correctness
    this._pendingSessionOperations = new Map()
  }

  // Cache helpers
  _getCacheKey(userId, type) {
    return `${type}:${userId}`
  }

  _getFromCache(key) {
    const cached = this.cache.get(key)
    if (!cached) return null

    const ttl = key.startsWith('session:') ? this.SESSION_CACHE_TTL : this.CACHE_TTL
    if (Date.now() - cached.timestamp < ttl) {
      return cached.data
    }

    this.cache.delete(key)
    return null
  }

  _setCache(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() })
  }

  _invalidateCache(userId, type) {
    this.cache.delete(this._getCacheKey(userId, type))
  }

  _queueSessionOperation(sessionId, operation) {
    const previous = this._pendingSessionOperations.get(sessionId) || Promise.resolve()
    const next = previous.then(() => operation(), () => operation())
    this._pendingSessionOperations.set(sessionId, next)

    next.finally(() => {
      if (this._pendingSessionOperations.get(sessionId) === next) {
        this._pendingSessionOperations.delete(sessionId)
      }
    })

    return next
  }

  // ==================== USER MEMORY OPERATIONS ====================

  async getOrCreateUserMemory(userId) {
    const cacheKey = this._getCacheKey(userId, 'memory')
    let memory = this._getFromCache(cacheKey)

    if (!memory) {
      memory = await UserMemory.findOne({ userId })
      if (!memory) {
        memory = await UserMemory.create({ userId })
      }
      this._setCache(cacheKey, memory)
    }

    return memory
  }

  async updateUserProfile(userId, profileUpdates) {
    const memory = await this.getOrCreateUserMemory(userId)

    Object.assign(memory.profile, profileUpdates)
    memory.lastInteractionAt = new Date()

    await memory.save()
    this._invalidateCache(userId, 'memory')
    return memory
  }

  async addInterest(userId, name, category, level = 'casual') {
    const memory = await this.getOrCreateUserMemory(userId)
    await memory.addOrUpdateInterest(name, category, level)
    this._invalidateCache(userId, 'memory')
    return memory
  }

  async updateProject(userId, projectName, updates) {
    const memory = await this.getOrCreateUserMemory(userId)
    await memory.updateProject(projectName, updates)
    this._invalidateCache(userId, 'memory')
    return memory
  }

  async setPreference(userId, category, key, value, confidence = 1.0) {
    const memory = await this.getOrCreateUserMemory(userId)
    await memory.setPreference(category, key, value, confidence)
    this._invalidateCache(userId, 'memory')
    return memory
  }

  async addGoal(userId, goalData) {
    const memory = await this.getOrCreateUserMemory(userId)
    memory.goals.push({
      ...goalData,
      createdAt: new Date(),
      lastUpdated: new Date(),
    })
    await memory.save()
    this._invalidateCache(userId, 'memory')
    return memory
  }

  async updateGoal(userId, goalId, updates) {
    const memory = await this.getOrCreateUserMemory(userId)
    const goal = memory.goals.id(goalId)
    if (goal) {
      Object.assign(goal, updates, { lastUpdated: new Date() })
      await memory.save()
      this._invalidateCache(userId, 'memory')
    }
    return memory
  }

  async getUserMemorySummary(userId) {
    const memory = await this.getOrCreateUserMemory(userId)

    return {
      profile: memory.profile,
      topInterests: memory.interests
        .sort((a, b) => b.mentionCount - a.mentionCount)
        .slice(0, 5),
      activeProjects: memory.projects
        .filter(p => p.status === 'active')
        .slice(0, 5),
      activeGoals: memory.goals
        .filter(g => g.status === 'active')
        .slice(0, 5),
      keyPreferences: memory.preferences
        .filter(p => p.confidence >= 0.7)
        .slice(0, 10),
      patterns: memory.patterns,
    }
  }

  // ==================== CHAT SESSION OPERATIONS ====================

  async createSession(userId, sessionId, title = 'New Conversation') {
    const session = await ChatSession.create({
      userId,
      sessionId,
      title,
    })

    this._setCache(this._getCacheKey(sessionId, 'session'), session)
    return session
  }

  async getSession(sessionId) {
    const cacheKey = this._getCacheKey(sessionId, 'session')
    let session = this._getFromCache(cacheKey)

    if (!session) {
      session = await ChatSession.findOne({ sessionId })
      if (session) {
        this._setCache(cacheKey, session)
      }
    }

    if (session && session.expiresAt && session.expiresAt < new Date()) {
      console.warn(`[MemoryService] Expired session requested: ${sessionId}`)
      await session.endSession()
      this._invalidateCache(sessionId, 'session')
      return null
    }

    return session
  }

  async getActiveSession(userId) {
    return await ChatSession.findOne({
      userId,
      status: 'active',
    }).sort({ lastActivityAt: -1 })
  }

  async addMessage(sessionId, role, content, options = {}) {
    return this._queueSessionOperation(sessionId, async () => {
      let session = await this.getSession(sessionId)
      if (!session) throw new Error('Session not found')

      const message = await session.addMessage(role, content, options)

      // FIX 4: WIRE FACT EXTRACTION - Extract facts from user messages and persist them once
      if (role === 'user' && options.extractFacts !== false) {
        try {
          const factExtractionService = (await import('./factExtractionService.js')).default
          const { facts } = await factExtractionService.extractFacts(session.userId, content, 'user', { autoUpdateMemory: false })

          if (facts && facts.length > 0) {
            await this.updateUserMemoryFromFacts(session.userId, facts)
            console.log(`[MemoryService] Wired ${facts.length} facts to user memory`)
          }
        } catch (err) {
          console.warn(`[MemoryService] Fact extraction error: ${err.message}`)
        }
      }

      // Update emotion if provided
      if (options.emotion) {
        await session.updateEmotion(options.emotion, options.emotionIntensity || 0.5)
      }

      // Update topic if provided
      if (options.topic) {
        await session.updateTopic(options.topic, options.topicRelevance || 0.5)
      }

      // FIX 11: SAVE FIRST, THEN INVALIDATE (prevent cache stale data)
      await session.save()
      this._invalidateCache(sessionId, 'session')

      // FIX 12: Ensure summary generation occurs after assistant exchanges even when using memoryService directly
      if (role === 'assistant' && session.summary.exchangeCount >= 10) {
        try {
          const { default: summaryGenerator } = await import('./summaryGenerator.js')
          await summaryGenerator.generateSummary(sessionId)
          session = await ChatSession.findOne({ sessionId })
        } catch (err) {
          console.warn('[MemoryService] Summary generation error:', err.message)
        }
      }

      return { message, session }
    })
  }

  async updateSessionEmotion(sessionId, emotion, intensity = 0.5) {
    const session = await this.getSession(sessionId)
    if (!session) throw new Error('Session not found')

    await session.updateEmotion(emotion, intensity)
    this._invalidateCache(sessionId, 'session')
    return session
  }

  async updateSessionTopic(sessionId, topicName, relevance = 0.5) {
    const session = await this.getSession(sessionId)
    if (!session) throw new Error('Session not found')

    await session.updateTopic(topicName, relevance)
    this._invalidateCache(sessionId, 'session')
    return session
  }

  async updateSessionSummary(sessionId, summary) {
    const session = await this.getSession(sessionId)
    if (!session) throw new Error('Session not found')

    await session.updateSummary(summary)
    this._invalidateCache(sessionId, 'session')
    return session
  }

  async getSessionContext(sessionId) {
    const session = await this.getSession(sessionId)
    if (!session) return null

    const userMemory = await this.getOrCreateUserMemory(session.userId)

    return {
      // Working memory
      recentMessages: session.getRecentMessages(15),

      // Summary memory
      summary: session.summary.current,
      previousSummaries: session.summary.previousSummaries.slice(-2),

      // Topic memory
      activeTopics: session.activeTopics.slice(0, 5),

      // Emotion memory
      emotionalState: {
        current: session.emotionalState.current,
        intensity: session.emotionalState.intensity,
        dominant: session.emotionalState.dominantEmotion,
      },

      // Long-term memory
      userProfile: userMemory.profile,
      userPreferences: userMemory.preferences
        .filter(p => p.confidence >= 0.6)
        .slice(0, 5),
      relevantInterests: this._getRelevantInterests(userMemory, session.activeTopics),
      activeProjects: userMemory.projects
        .filter(p => p.status === 'active')
        .slice(0, 3),

      // Session metadata
      exchangeCount: session.context.userMessageCount + session.context.assistantMessageCount,
    }
  }

  _getRelevantInterests(userMemory, activeTopics) {
    if (!activeTopics || activeTopics.length === 0) {
      return userMemory.interests.slice(0, 3)
    }

    const topicNames = activeTopics.map(t => t.name.toLowerCase())
    return userMemory.interests
      .filter(interest =>
        topicNames.some(topic =>
          interest.name.toLowerCase().includes(topic) ||
          topic.includes(interest.name.toLowerCase())
        )
      )
      .slice(0, 3)
  }

  async endSession(sessionId) {
    const session = await this.getSession(sessionId)
    if (!session) return null

    await session.endSession()
    this._invalidateCache(sessionId, 'session')
    return session
  }

  async getUserSessions(userId, limit = 10) {
    return await ChatSession.find({ userId })
      .sort({ lastActivityAt: -1 })
      .limit(limit)
      .select('sessionId title status summary.current emotionalState.current lastActivityAt startedAt')
  }

  // ==================== MEMORY MAINTENANCE ====================

  async cleanupExpiredSessions() {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000)

    const expiredSessions = await ChatSession.find({
      status: 'active',
      lastActivityAt: { $lt: thirtyMinutesAgo },
    })

    for (const session of expiredSessions) {
      session.status = 'ended'
      await session.save()
      this._invalidateCache(session.sessionId, 'session')
    }

    return expiredSessions.length
  }

  async archiveOldSessions(userId, keepActive = 5) {
    const sessions = await ChatSession.find({ userId })
      .sort({ lastActivityAt: -1 })
      .skip(keepActive)

    for (const session of sessions) {
      if (session.status !== 'active') {
        session.status = 'archived'
        await session.save()
        this._invalidateCache(session.sessionId, 'session')
      }
    }
  }

  // ==================== FIX 1: WIRE FACT EXTRACTION TO USER MEMORY ====================
  async updateUserMemoryFromFacts(userId, facts) {
    if (!facts || facts.length === 0) return null

    const memory = await this.getOrCreateUserMemory(userId)

    for (const fact of facts) {
      if (!fact.type) continue

      try {
        switch (fact.type) {
          case 'profile':
            if (fact.key === 'name' || fact.key === 'preferredName') {
              memory.profile.name = fact.value
              memory.profile.preferredName = fact.value
              console.log(`[FactExtraction] Stored name: ${fact.value}`)
            } else if (fact.key === 'age') {
              memory.profile.age = fact.value
            } else if (fact.key === 'location') {
              memory.profile.location = fact.value
            } else if (fact.key === 'job' || fact.key === 'occupation') {
              memory.profile.occupation = fact.value
            }
            break

          case 'interest':
            const existingInterest = memory.interests.find(i =>
              i.name.toLowerCase() === (fact.value || '').toLowerCase()
            )
            if (!existingInterest && fact.value) {
              memory.interests.push({
                name: fact.value,
                category: fact.category || 'general',
                level: fact.level || 'casual',
                confidence: fact.confidence || 1.0,
                firstMentioned: new Date(),
                lastMentioned: new Date(),
                mentionCount: 1,
              })
            } else if (existingInterest) {
              existingInterest.lastMentioned = new Date()
              existingInterest.mentionCount += 1
              existingInterest.confidence = Math.min(1, existingInterest.confidence + 0.05)
            }
            break

          case 'preference':
            await memory.setPreference(fact.category, fact.key, fact.value, fact.confidence || 1.0)
            console.log(`[FactExtraction] Stored preference: ${fact.category} > ${fact.key} = ${fact.value}`)
            break

          case 'goal':
            const existingGoal = memory.goals.find(g =>
              g.description.toLowerCase() === (fact.value || '').toLowerCase()
            )
            if (!existingGoal && fact.value) {
              memory.goals.push({
                description: fact.value,
                category: fact.category || 'personal',
                status: 'active',
                progress: 0,
                deadline: null,
                createdAt: new Date(),
                lastUpdated: new Date(),
              })
            }
            break

          case 'project':
            const existingProject = memory.projects.find(p =>
              p.name.toLowerCase() === (fact.value || '').toLowerCase()
            )
            if (!existingProject && fact.value) {
              memory.projects.push({
                name: fact.value,
                description: fact.description || '',
                status: 'active',
                progress: 0,
                priority: 'medium',
                startDate: new Date(),
                targetDate: null,
                completedDate: null,
                lastDiscussed: new Date(),
              })
            } else if (existingProject) {
              existingProject.lastDiscussed = new Date()
            }
            break
        }
      } catch (err) {
        console.warn(`[FactExtraction] Error processing fact: ${err.message}`)
      }
    }

    memory.lastInteractionAt = new Date()
    memory.updatedAt = new Date()
    await memory.save()
    this._invalidateCache(userId, 'memory')

    console.log(`[FactExtraction] Updated user memory with ${facts.length} facts`)
    return memory
  }

  // ==================== FIX 7: ADD EXPIRY CHECK ====================
  async getSessionValidated(sessionId) {
    const session = await this.getSession(sessionId)

    if (!session) return null

    // FIX: Check if expired
    if (session.expiresAt && session.expiresAt < new Date()) {
      console.warn(`[SessionManager] Session ${sessionId} expired at ${session.expiresAt}`)
      await session.endSession()
      return null
    }

    return session
  }
}

export default new MemoryService()
