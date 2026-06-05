# VOAV Memory System - Critical Fixes & Improvements

## PHASE 1: CRITICAL FIXES (PRODUCTION BLOCKING)

### Fix 1: Add Transaction-Based Message Addition

**File:** `backend/services/memoryService.js`

**Current Problem:**
```javascript
// Race condition - concurrent additions corrupt state
async addMessage(sessionId, role, content, options = {}) {
  const session = await this.getSession(sessionId)
  const message = await session.addMessage(role, content, options)
  // Between here and save, another request could modify
  await session.save() // Last write wins!
}
```

**Fix:**
```javascript
async addMessage(sessionId, role, content, options = {}) {
  // Use MongoDB transactions if available, or atomic operations
  try {
    // Method 1: Atomic findByIdAndUpdate
    const session = await ChatSession.findOneAndUpdate(
      { sessionId },
      {
        $push: {
          messages: {
            role,
            content,
            emotion: options.emotion || null,
            emotionIntensity: options.emotionIntensity || 0.5,
            timestamp: new Date(),
            isVoice: options.isVoice || false,
            voiceDuration: options.voiceDuration || null,
          }
        },
        $set: {
          'context.userMessageCount': role === 'user' ? { $inc: 1 } : undefined,
          'context.assistantMessageCount': role === 'assistant' ? { $inc: 1 } : undefined,
          lastActivityAt: new Date(),
        }
      },
      { 
        new: true,
        // Handle message pruning atomically
        arrayFilters: [],
        upsert: false
      }
    )

    // Handle pruning atomically
    if (session.messages.length > 30) {
      await ChatSession.updateOne(
        { sessionId },
        { 
          $set: { 
            messages: session.messages.slice(-30)
          }
        }
      )
    }

    this._invalidateCache(sessionId, 'session')
    return { message: session.messages[session.messages.length - 1], session }
  } catch (error) {
    console.error('Message addition failed:', error)
    throw error
  }
}
```

---

### Fix 2: Implement LRU Cache with Size Limit

**File:** `backend/services/sessionManager.js`

**Current Problem:**
```javascript
this.activeSessions = new Map() // UNBOUNDED GROWTH
```

**Fix:**
```javascript
class LRUCache {
  constructor(maxSize = 1000) {
    this.maxSize = maxSize
    this.cache = new Map()
  }

  set(key, value) {
    // Remove if exists (to update order)
    if (this.cache.has(key)) {
      this.cache.delete(key)
    }

    // If at capacity, remove least recently used
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value
      this.cache.delete(firstKey)
    }

    this.cache.set(key, value)
  }

  get(key) {
    if (!this.cache.has(key)) return null
    const value = this.cache.get(key)
    // Move to end (most recently used)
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
}

// In SessionManager:
class SessionManager {
  constructor() {
    this.activeSessions = new LRUCache(1000) // MAX 1000 sessions
    this.SESSION_TIMEOUT = 30 * 60 * 1000
    this.CLEANUP_INTERVAL = 5 * 60 * 1000
    this._startCleanupInterval()
  }

  async _cleanupExpiredSessions() {
    const now = Date.now()
    const sessionsToRemove = []

    for (const [sessionId, session] of this.activeSessions.cache) {
      if (now - session.lastActivity > this.SESSION_TIMEOUT) {
        sessionsToRemove.push(sessionId)
      }
    }

    for (const sessionId of sessionsToRemove) {
      await this.endSession(sessionId)
      this.activeSessions.delete(sessionId)
    }

    console.log(`Cleaned up ${sessionsToRemove.length} expired sessions`)
    console.log(`Active sessions in cache: ${this.activeSessions.size}`)
  }
}
```

---

### Fix 3: Trigger Summary BEFORE Message Pruning

**File:** `backend/models/ChatSession.js`

**Current Problem:**
```javascript
// Messages added, then pruned BEFORE checking summary
chatSessionSchema.methods.addMessage = async function(role, content, options = {}) {
  this.messages.push(message)
  
  // WRONG ORDER: Increment first
  if (role === 'assistant') {
    this.summary.exchangeCount += 1  // Now count is 10
  }

  // THEN prune (after count reached 10)
  if (this.messages.length > 30) {
    this.messages = this.messages.slice(-30)  // LOST MESSAGES
  }
}
```

**Fix:**
```javascript
chatSessionSchema.methods.addMessage = async function(role, content, options = {}) {
  this.messages.push(message)

  // Check if summary needed BEFORE incrementing
  const willTriggerSummary = role === 'assistant' && 
                             this.summary.exchangeCount + 1 >= 10

  if (willTriggerSummary) {
    // Generate summary before pruning
    const summaryService = require('../services/summaryGenerator.js')
    const summary = await summaryService.generateSummary(this.sessionId)
    
    if (summary) {
      console.log('Summary generated before message pruning')
    }
  }

  // NOW increment count
  if (role === 'assistant') {
    this.summary.exchangeCount += 1
  }

  // NOW prune messages (after summary captured them)
  if (this.messages.length > 30) {
    console.log(`Pruning from ${this.messages.length} to 30 messages`)
    this.messages = this.messages.slice(-30)
  }

  // Update counts
  if (role === 'user') {
    this.context.userMessageCount += 1
  } else if (role === 'assistant') {
    this.context.assistantMessageCount += 1
  }

  await this.updateActivity()
  return message
}
```

---

### Fix 4: Wire Fact Extraction to UserMemory Updates

**File:** `backend/services/memoryService.js`

**Add new method:**
```javascript
async updateUserMemoryFromFacts(userId, facts) {
  const memory = await this.getOrCreateUserMemory(userId)
  
  for (const fact of facts) {
    if (!fact.type) continue

    switch (fact.type) {
      case 'profile':
        if (fact.key === 'name' || fact.key === 'preferredName') {
          memory.profile.preferredName = fact.value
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
          i.name.toLowerCase() === fact.value.toLowerCase()
        )
        if (!existingInterest) {
          memory.interests.push({
            name: fact.value,
            category: fact.category || 'general',
            level: fact.level || 'casual',
            confidence: fact.confidence || 1.0,
            firstMentioned: new Date(),
            lastMentioned: new Date(),
            mentionCount: 1,
          })
        } else {
          existingInterest.lastMentioned = new Date()
          existingInterest.mentionCount += 1
          existingInterest.confidence = Math.min(1, existingInterest.confidence + 0.1)
        }
        break

      case 'preference':
        await memory.setPreference(fact.category, fact.key, fact.value, fact.confidence || 1.0)
        break

      case 'goal':
        const existingGoal = memory.goals.find(g => 
          g.description.toLowerCase() === fact.value.toLowerCase()
        )
        if (!existingGoal) {
          memory.goals.push({
            description: fact.value,
            category: fact.category || 'personal',
            status: 'active',
            progress: 0,
            createdAt: new Date(),
            lastUpdated: new Date(),
          })
        }
        break

      case 'project':
        const existingProject = memory.projects.find(p => 
          p.name.toLowerCase() === fact.value.toLowerCase()
        )
        if (!existingProject) {
          memory.projects.push({
            name: fact.value,
            description: fact.description || '',
            status: 'active',
            progress: 0,
            priority: 'medium',
            startDate: new Date(),
            lastDiscussed: new Date(),
          })
        } else {
          existingProject.lastDiscussed = new Date()
        }
        break
    }
  }

  memory.lastInteractionAt = new Date()
  await memory.save()
  this._invalidateCache(userId, 'memory')
  
  return memory
}
```

**In chat route:**
```javascript
// After fact extraction
const { facts, updatedMemory } = await factExtractionService.extractFacts(
  userId,
  userMessage,
  'user'
)

// Wire facts to memory
if (facts.length > 0) {
  await memoryService.updateUserMemoryFromFacts(userId, facts)
  console.log(`Updated user memory with ${facts.length} facts`)
}
```

---

### Fix 5: Deduplicate Preferences

**File:** `backend/models/UserMemory.js`

**Add new method:**
```javascript
userMemorySchema.methods.setPreference = async function(category, key, value, confidence = 1.0) {
  // Find and remove existing preference with same category+key
  const existingIndex = this.preferences.findIndex(p => 
    p.category === category && p.key === key
  )

  if (existingIndex !== -1) {
    // Update existing (keep highest confidence)
    const existing = this.preferences[existingIndex]
    this.preferences[existingIndex] = {
      category,
      key,
      value,
      confidence: Math.max(existing.confidence, confidence),
      lastUpdated: new Date(),
      source: 'explicit',
    }
  } else {
    // Add new preference
    this.preferences.push({
      category,
      key,
      value,
      confidence,
      lastUpdated: new Date(),
      source: 'explicit',
    })
  }

  // Keep only top 100 preferences (by confidence)
  if (this.preferences.length > 100) {
    this.preferences.sort((a, b) => b.confidence - a.confidence)
    this.preferences = this.preferences.slice(0, 100)
  }

  return this.save()
}
```

---

### Fix 6: Fix Cache Invalidation Timing

**File:** `backend/services/memoryService.js`

**Current Problem:**
```javascript
// Invalidate cache BEFORE save completes
const { message, session } = await memoryService.addMessage(...)
this._invalidateCache(sessionId, 'session')  // Cache cleared
// But save might fail!
await session.save()  // If this fails, cache is already cleared
```

**Fix:**
```javascript
async addMessage(sessionId, role, content, options = {}) {
  const session = await this.getSession(sessionId)
  if (!session) throw new Error('Session not found')

  const message = await session.addMessage(role, content, options)

  // Update emotion if provided
  if (options.emotion) {
    await session.updateEmotion(options.emotion, options.emotionIntensity || 0.5)
  }

  // Update topic if provided
  if (options.topic) {
    await session.updateTopic(options.topic, options.topicRelevance || 0.5)
  }

  // Save FIRST
  try {
    await session.save()
  } catch (error) {
    console.error('Failed to save session:', error)
    throw error
  }

  // THEN invalidate cache (only if save succeeds)
  this._invalidateCache(sessionId, 'session')
  
  // Refresh cache
  const freshSession = await this.getSession(sessionId)
  this._setCache(this._getCacheKey(sessionId, 'session'), freshSession)

  return { message, session: freshSession }
}
```

---

### Fix 7: Track Emotion for Voice Messages

**File:** `backend/services/summaryGenerator.js`

**Add voice emotion detection:**
```javascript
async updateEmotionalStateForVoice(sessionId, message, voiceDuration) {
  // Voice messages should have emotion analyzed
  const prompt = `Analyze the emotional tone and urgency in this transcribed speech:

"${message}"

Duration: ${voiceDuration}ms

Return JSON: { emotion: "emotion", intensity: 0.0-1.0, urgency: "low|medium|high" }`

  try {
    const response = await this.groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 100,
    })

    const content = response.choices[0]?.message?.content
    const result = JSON.parse(content)
    
    await memoryService.updateSessionEmotion(
      sessionId, 
      result.emotion, 
      result.intensity
    )

    return result
  } catch (error) {
    console.warn('Voice emotion detection failed:', error)
  }
}
```

---

### Fix 8: Add Unique Constraints to MongoDB Schema

**File:** `backend/models/UserMemory.js`

```javascript
// On preferences array - add compound unique index
userMemorySchema.index(
  { userId: 1, 'preferences.category': 1, 'preferences.key': 1 },
  { unique: true, sparse: true }
)

// On interests array
userMemorySchema.index(
  { userId: 1, 'interests.name': 1 },
  { unique: true, sparse: true }
)
```

---

### Fix 9: Add Indexes for Performance

**File:** `backend/models/ChatSession.js`

```javascript
// Add missing indexes
chatSessionSchema.index({ userId: 1, expiresAt: 1 })
chatSessionSchema.index({ userId: 1, status: 1, lastActivityAt: -1 })
chatSessionSchema.index({ sessionId: 1, lastActivityAt: -1 })
chatSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }) // TTL index
```

---

### Fix 10: Implement Batch Operations

**File:** `backend/services/memoryService.js`

```javascript
async archiveOldSessions(userId, keepActive = 5) {
  // Get sessions to archive
  const sessions = await ChatSession.find({ userId })
    .sort({ lastActivityAt: -1 })
    .skip(keepActive)

  if (sessions.length === 0) return 0

  // Use bulk operations for efficiency
  const bulk = ChatSession.collection.initializeUnorderedBulkOp()

  for (const session of sessions) {
    bulk
      .find({ _id: session._id })
      .updateOne({ $set: { status: 'archived' } })
  }

  await bulk.execute()

  // Invalidate cache for all
  for (const session of sessions) {
    this._invalidateCache(session.sessionId, 'session')
  }

  return sessions.length
}
```

---

## PHASE 2: HIGH PRIORITY IMPROVEMENTS

### Improvement 1: Conflict Resolution for Contradictory Facts

```javascript
// In factExtractionService
async resolveFact(userId, fact) {
  const memory = await memoryService.getOrCreateUserMemory(userId)

  // Check for conflicting fact
  const conflicting = memory.preferences?.find(p =>
    p.category === fact.category &&
    p.key === fact.key &&
    p.value !== fact.value
  )

  if (conflicting && conflicting.confidence >= fact.confidence) {
    // Keep existing
    console.log(`Conflict: keeping ${conflicting.value} over ${fact.value}`)
    return
  }

  // New fact wins or no conflict
  await memoryService.updateUserMemoryFromFacts(userId, [fact])
}
```

---

### Improvement 2: Intelligent Context Pruning

```javascript
// In contextBuilder.js
async buildContext(sessionId, options = {}) {
  // Calculate available tokens
  const availableTokens = this.MAX_CONTEXT_TOKENS

  // Build context with priority
  const sections = [
    { name: 'system', priority: 1, estimatedTokens: 150 },
    { name: 'userProfile', priority: 2, estimatedTokens: 100 },
    { name: 'activeTopics', priority: 3, estimatedTokens: 50 },
    { name: 'summary', priority: 4, estimatedTokens: 200 },
    { name: 'emotion', priority: 5, estimatedTokens: 50 },
    { name: 'workingMemory', priority: 6, estimatedTokens: 1500 },
  ]

  let used = 0
  let finalContext = ''

  for (const section of sections.sort((a, b) => a.priority - b.priority)) {
    if (used + section.estimatedTokens > availableTokens) {
      if (section.priority <= 4) {
        // Critical sections - must include
        console.warn(`Warning: critical section ${section.name} may exceed budget`)
      } else {
        // Skip optional sections
        continue
      }
    }

    const content = await this[`_build${section.name}Context`](sessionContext)
    finalContext += content
    used += this._estimateTokens(content)
  }

  return { prompt: finalContext, used }
}
```

---

### Improvement 3: Session Expiry Check on Access

```javascript
// In memoryService.js
async getSession(sessionId) {
  const session = await ChatSession.findOne({ sessionId })
  
  if (!session) return null

  // Check if expired
  if (session.expiresAt < new Date()) {
    console.log(`Session ${sessionId} expired`)
    await session.endSession()
    return null
  }

  return session
}
```

---

### Improvement 4: Add Rate Limiting

```javascript
// New file: backend/middleware/rateLimiter.js
import rateLimit from 'express-rate-limit'

export const memoryUpdateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // 1000 updates per 15 min
  message: 'Too many memory updates, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
})

export const factExtractionLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 fact extractions per minute
  message: 'Too many fact extraction requests',
})
```

---

### Improvement 5: Add Monitoring & Alerting

```javascript
// New file: backend/services/monitoringService.js
class MonitoringService {
  constructor() {
    this.metrics = {
      cacheHits: 0,
      cacheMisses: 0,
      messagesPruned: 0,
      factsExtracted: 0,
      summariesGenerated: 0,
      memoryUpdateErrors: 0,
    }
  }

  recordCacheHit() {
    this.metrics.cacheHits++
  }

  recordCacheMiss() {
    this.metrics.cacheMisses++
  }

  recordMessagePruned(count) {
    this.metrics.messagesPruned += count
  }

  getCacheHitRate() {
    const total = this.metrics.cacheHits + this.metrics.cacheMisses
    return total > 0 ? (this.metrics.cacheHits / total * 100).toFixed(2) : 0
  }

  logMetrics() {
    console.log(`
    === Memory System Metrics ===
    Cache Hit Rate: ${this.getCacheHitRate()}%
    Messages Pruned: ${this.metrics.messagesPruned}
    Facts Extracted: ${this.metrics.factsExtracted}
    Summaries Generated: ${this.metrics.summariesGenerated}
    Memory Update Errors: ${this.metrics.memoryUpdateErrors}
    `)
  }

  async checkHealth() {
    // Check MongoDB connection
    // Check cache size
    // Check for errors
  }
}

export default new MonitoringService()
```

---

## PHASE 3: OPTIMIZATION & SCALING

### Optimization 1: Implement Vector Embeddings for Better Context Retrieval

```javascript
// Store embeddings of important facts for semantic search
async storeFact(userId, fact) {
  const embedding = await this.getEmbedding(fact.value)
  
  fact.embedding = embedding
  
  await UserMemory.updateOne(
    { userId },
    { $push: { facts: fact } }
  )
}

async findRelevantFacts(userId, query) {
  const queryEmbedding = await this.getEmbedding(query)
  
  return await UserMemory.aggregate([
    { $match: { userId } },
    { $project: { facts: 1, similarity: { $cosimSimilarity: [queryEmbedding, '$embedding'] } } },
    { $sort: { similarity: -1 } },
    { $limit: 5 }
  ])
}
```

---

### Optimization 2: Implement Message Compression

```javascript
// Compress old messages to reduce DB size
async compressOldMessages(sessionId) {
  const session = await ChatSession.findOne({ sessionId })
  
  const threshold = Date.now() - 7 * 24 * 60 * 60 * 1000 // 7 days

  const oldMessages = session.messages.filter(m => m.timestamp < threshold)
  const newMessages = session.messages.filter(m => m.timestamp >= threshold)

  if (oldMessages.length > 0) {
    // Compress old messages
    const compressed = this.compressMessages(oldMessages)
    
    // Store separately or archive
    await MessageArchive.create({
      sessionId,
      compressedMessages: compressed,
      archivedAt: new Date(),
    })

    session.messages = newMessages
    await session.save()
  }
}
```

---

## DEPLOYMENT CHECKLIST

- [ ] Phase 1 fixes implemented and tested
- [ ] Unit tests passing (new test suite: `memoryAudit.test.js`)
- [ ] Integration tests with MongoDB
- [ ] Load testing (simulate 100+ concurrent sessions)
- [ ] Data migration script (backfill existing data)
- [ ] Rollback plan documented
- [ ] Monitoring dashboards set up
- [ ] Alert thresholds configured
- [ ] Documentation updated
- [ ] Code review completed
- [ ] QA sign-off

---

## SUCCESS CRITERIA

**After Phase 1:**
- ✅ All race conditions eliminated
- ✅ Long-term memory working (name, preferences, projects recalled)
- ✅ No message loss on pruning
- ✅ Cache bounded at 1000 sessions max
- ✅ Memory extraction wired to updates

**After Phase 2:**
- ✅ 100 concurrent sessions without memory issues
- ✅ Context builds reliably within token limits
- ✅ No silent failures in memory operations
- ✅ Comprehensive monitoring and alerting

**After Phase 3:**
- ✅ 1000+ concurrent users supported
- ✅ Sub-100ms memory lookups
- ✅ Semantic memory retrieval working
- ✅ Production-grade reliability and scaling

---

**Estimated Implementation Time:**
- Phase 1 (Critical): 1-2 weeks
- Phase 2 (High Priority): 1-2 weeks
- Phase 3 (Optimization): 2-3 weeks
- Testing & QA: 1 week

**Total: ~5-8 weeks to production-ready**
