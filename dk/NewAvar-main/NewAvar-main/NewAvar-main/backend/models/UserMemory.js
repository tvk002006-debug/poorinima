import mongoose from 'mongoose'

const userMemorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },

  // Core profile information
  profile: {
    name: { type: String, default: null },
    preferredName: { type: String, default: null },
    age: { type: Number, default: null },
    location: { type: String, default: null },
    occupation: { type: String, default: null },
    bio: { type: String, default: null },
    language: { type: String, default: 'en' },
    timezone: { type: String, default: null },
  },

  // User preferences
  preferences: [{
    category: { type: String, required: true }, // e.g., 'communication', 'avatar', 'privacy'
    key: { type: String, required: true },
    value: { type: mongoose.Schema.Types.Mixed },
    confidence: { type: Number, default: 1.0, min: 0, max: 1 },
    lastUpdated: { type: Date, default: Date.now },
    source: { type: String, default: 'explicit' }, // 'explicit', 'inferred'
  }],

  // User interests
  interests: [{
    name: { type: String, required: true },
    category: { type: String, required: true }, // e.g., 'hobby', 'topic', 'skill'
    level: { type: String, enum: ['casual', 'moderate', 'passionate', 'expert'], default: 'casual' },
    confidence: { type: Number, default: 1.0, min: 0, max: 1 },
    firstMentioned: { type: Date, default: Date.now },
    lastMentioned: { type: Date, default: Date.now },
    mentionCount: { type: Number, default: 1 },
  }],

  // Projects the user is working on
  projects: [{
    name: { type: String, required: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['planning', 'active', 'paused', 'completed', 'abandoned'], default: 'active' },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    startDate: { type: Date, default: Date.now },
    targetDate: { type: Date, default: null },
    completedDate: { type: Date, default: null },
    lastDiscussed: { type: Date, default: Date.now },
  }],

  // User goals
  goals: [{
    description: { type: String, required: true },
    category: { type: String, default: 'personal' }, // 'personal', 'professional', 'health', 'learning'
    status: { type: String, enum: ['active', 'achieved', 'abandoned'], default: 'active' },
    deadline: { type: Date, default: null },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    createdAt: { type: Date, default: Date.now },
    lastUpdated: { type: Date, default: Date.now },
  }],

  // Relationships/people mentioned
  relationships: [{
    name: { type: String, required: true },
    relationship: { type: String, default: null }, // e.g., 'spouse', 'colleague', 'friend'
    notes: { type: String, default: '' },
    firstMentioned: { type: Date, default: Date.now },
    lastMentioned: { type: Date, default: Date.now },
  }],

  // Important dates
  importantDates: [{
    date: { type: Date, required: true },
    description: { type: String, required: true },
    recurring: { type: Boolean, default: false },
    category: { type: String, default: 'personal' }, // 'birthday', 'anniversary', 'deadline'
  }],

  // Conversation patterns (for personalization)
  patterns: {
    preferredResponseLength: { type: String, enum: ['brief', 'moderate', 'detailed'], default: 'moderate' },
    humorStyle: { type: String, default: null },
    formalityLevel: { type: String, enum: ['casual', 'neutral', 'formal'], default: 'neutral' },
    emotionalTone: { type: String, default: 'warm' },
  },

  // Metadata
  version: { type: Number, default: 1 },
  lastInteractionAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

// Indexes for efficient queries
userMemorySchema.index({ userId: 1, 'interests.name': 1 })
userMemorySchema.index({ userId: 1, 'projects.status': 1 })
userMemorySchema.index({ userId: 1, 'goals.status': 1 })
// FIX 8: ADD INDEXES FOR PREFERENCE LOOKUPS
userMemorySchema.index({ userId: 1, 'preferences.category': 1, 'preferences.key': 1 })
userMemorySchema.index({ lastInteractionAt: -1 }) // For sorting recent memories

// Update timestamp on save
userMemorySchema.pre('save', function(next) {
  this.updatedAt = Date.now()
  next()
})

// Methods
userMemorySchema.methods.addOrUpdateInterest = async function(name, category, level = 'casual') {
  const existingIndex = this.interests.findIndex(i => i.name.toLowerCase() === name.toLowerCase())

  if (existingIndex >= 0) {
    this.interests[existingIndex].mentionCount += 1
    this.interests[existingIndex].lastMentioned = new Date()
    this.interests[existingIndex].level = level
  } else {
    this.interests.push({
      name,
      category,
      level,
      firstMentioned: new Date(),
      lastMentioned: new Date(),
    })
  }

  return this.save()
}

userMemorySchema.methods.updateProject = async function(projectName, updates) {
  const projectIndex = this.projects.findIndex(p => p.name.toLowerCase() === projectName.toLowerCase())

  if (projectIndex >= 0) {
    Object.assign(this.projects[projectIndex], updates, { lastDiscussed: new Date() })
  } else {
    this.projects.push({
      name: projectName,
      ...updates,
      lastDiscussed: new Date(),
    })
  }

  return this.save()
}

userMemorySchema.methods.setPreference = async function(category, key, value, confidence = 1.0, source = 'explicit') {
  // FIX 6: DEDUPLICATION - Find and update existing or create new
  const existingIndex = this.preferences.findIndex(
    p => p.category === category && p.key === key
  )

  const prefData = {
    category,
    key,
    value,
    confidence: Math.min(1.0, Math.max(0, confidence)),
    source,
    lastUpdated: new Date(),
  }

  if (existingIndex >= 0) {
    // Update existing - keep higher confidence, but new value always wins (latest preference)
    this.preferences[existingIndex] = {
      ...this.preferences[existingIndex],
      ...prefData,
      confidence: Math.max(this.preferences[existingIndex].confidence, confidence),
    }
    console.log(`[UserMemory] Updated preference: ${category}/${key} = ${value}`)
  } else {
    // Create new preference
    this.preferences.push(prefData)
    console.log(`[UserMemory] Created preference: ${category}/${key} = ${value}`)
  }

  // Keep max 100 preferences (by confidence + recency)
  if (this.preferences.length > 100) {
    this.preferences.sort((a, b) => {
      const confidenceDiff = b.confidence - a.confidence
      if (confidenceDiff !== 0) return confidenceDiff
      return new Date(b.lastUpdated) - new Date(a.lastUpdated)
    })
    this.preferences = this.preferences.slice(0, 100)
    console.log(`[UserMemory] Trimmed preferences to 100 (too many stored)`)
  }

  return this.save()
}

export default mongoose.model('UserMemory', userMemorySchema)
