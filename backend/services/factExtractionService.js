import { Groq } from 'groq-sdk'
import memoryService from './memoryService.js'

class FactExtractionService {
  constructor() {
    this.groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    })

    // Patterns for quick extraction without LLM
    this.patterns = {
      // Name patterns
      name: [
        /(?:my name is|call me|i'?m) ([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/i,
        /(?:you can call me) ([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/i,
      ],

      // Age patterns
      age: [
        /(?:i am|i'm) (\d{1,3}) (?:years? old|y\.?o\.?)/i,
        /(?:i'm) (\d{1,3})/i,
      ],

      // Location patterns
      location: [
        /(?:i live in|i'm from|i'm in) ([A-Za-z\s,]+)/i,
        /(?:i'm located in) ([A-Za-z\s,]+)/i,
      ],

      // Job/occupation patterns
      job: [
        /(?:i work as|i'm a|i'm an|my job is|i'm working as) ([a-z\s]+)/i,
        /(?:i do) ([a-z\s]+) (?:for work|as a job|professionally)/i,
      ],

      // Like/interest patterns
      like: [
        /(?:i like|i love|i enjoy|i'm into|i'm passionate about) ([a-z\s]+)/i,
        /(?:my favorite|my favourite) ([a-z\s]+) (?:is|are)/i,
      ],

      // Dislike patterns
      dislike: [
        /(?:i don't like|i hate|i dislike|i can't stand) ([a-z\s]+)/i,
      ],

      // Preference patterns
      prefer: [
        /(?:i prefer|i'd rather|i would rather) ([a-z\s]+)/i,
        /(?:i like) ([a-z\s]+) (?:better|more)/i,
      ],

      // Goal patterns
      goal: [
        /(?:my goal is|i want to|i'm trying to|i aim to|i hope to) ([a-z\s]+)/i,
        /(?:i'm working on|i'm planning to) ([a-z\s]+)/i,
      ],

      // Project patterns
      project: [
        /(?:i'm working on|i'm building|i'm creating|i'm developing) (?:a |an |the )?([a-z\s]+)/i,
        /(?:my project is|i have a project) (?:called |named )?([a-z\s]+)/i,
      ],
    }

    // Categories for interests
    this.interestCategories = {
      technology: ['coding', 'programming', 'ai', 'tech', 'computers', 'software', 'hardware'],
      sports: ['sports', 'football', 'soccer', 'basketball', 'tennis', 'running', 'gym', 'fitness'],
      arts: ['art', 'music', 'drawing', 'painting', 'dancing', 'singing', 'writing'],
      entertainment: ['movies', 'tv', 'shows', 'netflix', 'gaming', 'games', 'reading', 'books'],
      lifestyle: ['cooking', 'travel', 'photography', 'nature', 'hiking', 'camping'],
      learning: ['learning', 'studying', 'education', 'research', 'science', 'history'],
    }
  }

  async extractFacts(userId, message, role = 'user', options = { autoUpdateMemory: true }) {
    if (role !== 'user') {
      return { facts: [], updatedMemory: false }
    }

    const facts = []
    const extractedData = {
      profile: {},
      interests: [],
      preferences: [],
      projects: [],
      goals: [],
    }

    // Quick pattern-based extraction
    this._extractWithPatterns(message, extractedData, facts)

    // LLM-based extraction for complex facts
    try {
      const llmFacts = await this._extractWithLLM(message)
      facts.push(...llmFacts)

      // Parse LLM facts into structured data
      this._parseLLMFacts(llmFacts, extractedData)
    } catch (error) {
      console.warn('LLM fact extraction failed:', error.message)
    }

    // Update memory if we found facts and auto-update is enabled
    let updatedMemory = false
    if (facts.length > 0 && options.autoUpdateMemory) {
      await this._updateMemory(userId, extractedData)
      updatedMemory = true
    }

    return { facts, updatedMemory }
  }

  _extractWithPatterns(message, extractedData, facts) {
    // Name extraction
    for (const pattern of this.patterns.name) {
      const match = message.match(pattern)
      if (match) {
        extractedData.profile.preferredName = match[1].trim()
        facts.push({ type: 'profile', key: 'name', value: match[1].trim(), confidence: 0.9 })
        break
      }
    }

    // Age extraction
    for (const pattern of this.patterns.age) {
      const match = message.match(pattern)
      if (match) {
        const age = parseInt(match[1])
        if (age > 0 && age < 150) {
          extractedData.profile.age = age
          facts.push({ type: 'profile', key: 'age', value: age, confidence: 0.95 })
        }
        break
      }
    }

    // Location extraction
    for (const pattern of this.patterns.location) {
      const match = message.match(pattern)
      if (match) {
        extractedData.profile.location = match[1].trim()
        facts.push({ type: 'profile', key: 'location', value: match[1].trim(), confidence: 0.85 })
        break
      }
    }

    // Job extraction
    for (const pattern of this.patterns.job) {
      const match = message.match(pattern)
      if (match) {
        extractedData.profile.occupation = match[1].trim()
        facts.push({ type: 'profile', key: 'occupation', value: match[1].trim(), confidence: 0.8 })
        break
      }
    }

    // Interest extraction
    for (const pattern of this.patterns.like) {
      const match = message.match(pattern)
      if (match) {
        const interest = match[1].trim()
        const category = this._categorizeInterest(interest)
        extractedData.interests.push({ name: interest, category, level: 'moderate' })
        facts.push({ type: 'interest', key: 'likes', value: interest, category, confidence: 0.85 })
      }
    }

    // Dislike extraction
    for (const pattern of this.patterns.dislike) {
      const match = message.match(pattern)
      if (match) {
        const dislike = match[1].trim()
        extractedData.preferences.push({
          category: 'likes',
          key: 'dislikes',
          value: dislike,
          confidence: 0.85,
        })
        facts.push({ type: 'preference', key: 'dislikes', value: dislike, confidence: 0.85 })
      }
    }

    // Goal extraction
    for (const pattern of this.patterns.goal) {
      const match = message.match(pattern)
      if (match) {
        const goal = match[1].trim()
        extractedData.goals.push({ description: goal })
        facts.push({ type: 'goal', key: 'goal', value: goal, confidence: 0.75 })
      }
    }

    // Project extraction
    for (const pattern of this.patterns.project) {
      const match = message.match(pattern)
      if (match) {
        const project = match[1].trim()
        extractedData.projects.push({ name: project, status: 'active' })
        facts.push({ type: 'project', key: 'project', value: project, confidence: 0.75 })
      }
    }
  }

  async _extractWithLLM(message) {
    const prompt = `Extract factual information from this user message. Return ONLY a JSON array of facts found.

Message: "${message}"

Extract these types of facts if present:
- profile: name, age, location, occupation, bio
- interest: hobbies, likes, passions (with category: technology, sports, arts, entertainment, lifestyle, learning)
- preference: likes/dislikes, communication style
- goal: personal or professional goals
- project: current projects being worked on

Format: [{"type": "interest", "key": "likes", "value": "photography", "category": "arts", "confidence": 0.9}]

Only include facts with confidence > 0.6. Return [] if no clear facts found.`

    try {
      const response = await this.groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 500,
      })

      const content = response.choices[0]?.message?.content
      if (!content) return []

      // Extract JSON from response
      const jsonMatch = content.match(/\[.*\]/s)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }

      return []
    } catch (error) {
      console.error('LLM extraction error:', error)
      return []
    }
  }

  _parseLLMFacts(facts, extractedData) {
    for (const fact of facts) {
      if (fact.confidence < 0.6) continue

      switch (fact.type) {
        case 'profile':
          if (fact.key === 'name') extractedData.profile.preferredName = fact.value
          else if (fact.key === 'age') extractedData.profile.age = fact.value
          else if (fact.key === 'location') extractedData.profile.location = fact.value
          else if (fact.key === 'occupation') extractedData.profile.occupation = fact.value
          else if (fact.key === 'bio') extractedData.profile.bio = fact.value
          break

        case 'interest':
          if (!extractedData.interests.find(i => i.name === fact.value)) {
            extractedData.interests.push({
              name: fact.value,
              category: fact.category || this._categorizeInterest(fact.value),
              level: 'moderate',
            })
          }
          break

        case 'preference':
          extractedData.preferences.push({
            category: fact.category || 'general',
            key: fact.key,
            value: fact.value,
            confidence: fact.confidence,
          })
          break

        case 'goal':
          if (!extractedData.goals.find(g => g.description === fact.value)) {
            extractedData.goals.push({ description: fact.value })
          }
          break

        case 'project':
          if (!extractedData.projects.find(p => p.name === fact.value)) {
            extractedData.projects.push({ name: fact.value, status: 'active' })
          }
          break
      }
    }
  }

  _categorizeInterest(interest) {
    const lowerInterest = interest.toLowerCase()
    for (const [category, keywords] of Object.entries(this.interestCategories)) {
      if (keywords.some(k => lowerInterest.includes(k))) {
        return category
      }
    }
    return 'other'
  }

  async _updateMemory(userId, data) {
    try {
      // Update profile
      if (Object.keys(data.profile).length > 0) {
        await memoryService.updateUserProfile(userId, data.profile)
      }

      // Update interests
      for (const interest of data.interests) {
        await memoryService.addInterest(userId, interest.name, interest.category, interest.level)
      }

      // Update preferences
      for (const pref of data.preferences) {
        await memoryService.setPreference(userId, pref.category, pref.key, pref.value, pref.confidence, 'inferred')
      }

      // Update projects
      for (const project of data.projects) {
        await memoryService.updateProject(userId, project.name, project)
      }

      // Update goals
      for (const goal of data.goals) {
        await memoryService.addGoal(userId, goal)
      }
    } catch (error) {
      console.error('Error updating memory:', error)
    }
  }

  // Batch extraction for summarization
  async extractFromConversation(messages) {
    const userMessages = messages.filter(m => m.role === 'user').map(m => m.content).join('\n')

    if (!userMessages.trim()) {
      return []
    }

    const prompt = `Extract key facts about the user from these messages:

${userMessages}

Return a JSON array of important facts discovered about the user. Format: [{"type": "type", "key": "key", "value": "value", "confidence": 0.8}]`

    try {
      const response = await this.groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        max_tokens: 1000,
      })

      const content = response.choices[0]?.message?.content
      if (!content) return []

      const jsonMatch = content.match(/\[.*\]/s)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }

      return []
    } catch (error) {
      console.error('Batch extraction error:', error)
      return []
    }
  }
}

export default new FactExtractionService()
