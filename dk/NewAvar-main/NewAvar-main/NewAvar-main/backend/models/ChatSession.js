import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  emotion: {
    type: String,
    default: null,
  },
  emotionIntensity: {
    type: Number,
    default: 0.5,
    min: 0,
    max: 1,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  // For voice messages
  isVoice: {
    type: Boolean,
    default: false,
  },
  voiceDuration: {
    type: Number,
    default: null,
  },
  // Metadata for memory extraction
  extractedFacts: [{
    type: { type: String, enum: ['preference', 'interest', 'project', 'goal', 'fact'] },
    content: { type: String },
    confidence: { type: Number, min: 0, max: 1 },
  }],
}, { _id: true })

const chatSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },

  // Session identification
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  // Session metadata
  title: {
    type: String,
    default: 'New Conversation',
  },

  status: {
    type: String,
    enum: ['active', 'paused', 'ended', 'archived'],
    default: 'active',
  },

  // Working Memory: Last 30 messages (15 user + 15 assistant)
  messages: [messageSchema],

  // Summary Memory
  summary: {
    current: { type: String, default: '' },
    previousSummaries: [{
      summary: { type: String },
      messageRange: {
        start: { type: Number },
        end: { type: Number },
      },
      generatedAt: { type: Date, default: Date.now },
    }],
    lastSummaryAt: { type: Date, default: null },
    exchangeCount: { type: Number, default: 0 }, // Count since last summary
  },

  // Topic Memory
  activeTopics: [{
    name: { type: String, required: true },
    relevance: { type: Number, min: 0, max: 1, default: 0.5 },
    firstIntroduced: { type: Date, default: Date.now },
    lastMentioned: { type: Date, default: Date.now },
    mentionCount: { type: Number, default: 1 },
  }],

  // Emotion Memory
  emotionalState: {
    current: {
      type: String,
      enum: ['neutral', 'happy', 'excited', 'focused', 'confused', 'frustrated', 'sad', 'angry', 'surprised', 'calm'],
      default: 'neutral',
    },
    intensity: { type: Number, min: 0, max: 1, default: 0.5 },
    history: [{
      emotion: { type: String },
      intensity: { type: Number },
      timestamp: { type: Date, default: Date.now },
    }],
    dominantEmotion: { type: String, default: 'neutral' },
    emotionShifts: { type: Number, default: 0 },
  },

  // Session timing
  startedAt: {
    type: Date,
    default: Date.now,
  },

  lastActivityAt: {
    type: Date,
    default: Date.now,
  },

  // Auto-expire after 30 minutes of inactivity (optional, handled by session manager)
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
  },

  // Context for quick access
  context: {
    userMessageCount: { type: Number, default: 0 },
    assistantMessageCount: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    averageResponseTime: { type: Number, default: 0 },
  },

}, { timestamps: true })

// Indexes
chatSessionSchema.index({ userId: 1, status: 1 })
chatSessionSchema.index({ userId: 1, lastActivityAt: -1 })
chatSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

// Update activity timestamp
chatSessionSchema.methods.updateActivity = function(save = true) {
  this.lastActivityAt = new Date()
  this.expiresAt = new Date(Date.now() + 30 * 60 * 1000) // Reset 30 min timer
  return save ? this.save() : Promise.resolve(this)
}

// Add message to working memory (keep last 30)
chatSessionSchema.methods.addMessage = async function(role, content, options = {}) {
  const message = {
    role,
    content,
    emotion: options.emotion || null,
    emotionIntensity: options.emotionIntensity || 0.5,
    timestamp: new Date(),
    isVoice: options.isVoice || false,
    voiceDuration: options.voiceDuration || null,
  }

  this.messages.push(message)

  // Update counts BEFORE pruning to ensure we hit summary triggers
  if (role === 'user') {
    this.context.userMessageCount += 1
  } else if (role === 'assistant') {
    this.context.assistantMessageCount += 1
  }

  // Increment exchange count for summary generation
  if (role === 'assistant') {
    this.summary.exchangeCount += 1
    console.log(`[ChatSession] Summary trigger: ${this.summary.exchangeCount} exchanges reached`)
  }

  // Keep only last 30 messages (15 exchanges) - do this AFTER summary trigger calculations
  if (this.messages.length > 30) {
    console.log(`[ChatSession] Pruning messages: ${this.messages.length} -> 30`)
    this.messages = this.messages.slice(-30)
  }

  await this.updateActivity(false)
  return message
}

// Update or add topic
chatSessionSchema.methods.updateTopic = async function(topicName, relevance = 0.5) {
  const existingTopic = this.activeTopics.find(t =>
    t.name.toLowerCase() === topicName.toLowerCase()
  )

  if (existingTopic) {
    existingTopic.relevance = Math.min(1, existingTopic.relevance + 0.1)
    existingTopic.lastMentioned = new Date()
    existingTopic.mentionCount += 1
  } else {
    this.activeTopics.push({
      name: topicName,
      relevance,
      firstIntroduced: new Date(),
      lastMentioned: new Date(),
      mentionCount: 1,
    })
  }

  // Sort by relevance and keep top 10
  this.activeTopics.sort((a, b) => b.relevance - a.relevance)
  if (this.activeTopics.length > 10) {
    this.activeTopics = this.activeTopics.slice(0, 10)
  }

  return this.save()
}

// Update emotional state
chatSessionSchema.methods.updateEmotion = async function(emotion, intensity = 0.5) {
  const previousEmotion = this.emotionalState.current

  this.emotionalState.history.push({
    emotion: previousEmotion,
    intensity: this.emotionalState.intensity,
    timestamp: new Date(),
  })

  // Keep only last 50 emotion records
  if (this.emotionalState.history.length > 50) {
    this.emotionalState.history = this.emotionalState.history.slice(-50)
  }

  this.emotionalState.current = emotion
  this.emotionalState.intensity = intensity

  // Count emotion shifts
  if (previousEmotion !== emotion) {
    this.emotionalState.emotionShifts += 1
  }

  // Calculate dominant emotion
  const emotionCounts = {}
  this.emotionalState.history.forEach(h => {
    emotionCounts[h.emotion] = (emotionCounts[h.emotion] || 0) + 1
  })
  emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1

  this.emotionalState.dominantEmotion = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])[0][0]

  return this.save()
}

// Update summary
chatSessionSchema.methods.updateSummary = async function(newSummary) {
  if (this.summary.current) {
    this.summary.previousSummaries.push({
      summary: this.summary.current,
      messageRange: {
        start: Math.max(0, this.messages.length - this.summary.exchangeCount * 2),
        end: this.messages.length,
      },
      generatedAt: this.summary.lastSummaryAt || new Date(),
    })
  }

  // Keep only last 5 previous summaries
  if (this.summary.previousSummaries.length > 5) {
    this.summary.previousSummaries = this.summary.previousSummaries.slice(-5)
  }

  this.summary.current = newSummary
  this.summary.lastSummaryAt = new Date()
  this.summary.exchangeCount = 0

  return this.save()
}

// Get working memory (last 15 exchanges)
chatSessionSchema.methods.getWorkingMemory = function() {
  return this.messages.slice(-30)
}

// Get recent messages for context
chatSessionSchema.methods.getRecentMessages = function(count = 10) {
  return this.messages.slice(-count)
}

// Check if summary should be generated
chatSessionSchema.methods.shouldGenerateSummary = function() {
  return this.summary.exchangeCount >= 10
}

// End session
chatSessionSchema.methods.endSession = async function() {
  this.status = 'ended'
  return this.save()
}

export default mongoose.model('ChatSession', chatSessionSchema)
