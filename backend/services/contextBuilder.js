import memoryService from './memoryService.js'

class ContextBuilder {
  constructor() {
    this.MAX_CONTEXT_TOKENS = 3000 // Conservative estimate
    this.TOKEN_ESTIMATE_PER_CHAR = 0.25 // Approximate
  }

  async buildContext(sessionId, options = {}) {
    const {
      includeWorkingMemory = true,
      includeSummary = true,
      includeTopics = true,
      includeEmotion = true,
      includeUserMemory = true,
      includeSystemPrompt = true,
    } = options

    const sessionContext = await memoryService.getSessionContext(sessionId)
    if (!sessionContext) {
      throw new Error('Session not found')
    }

    const context = {
      systemPrompt: null,
      userContext: null,
      conversationContext: null,
      workingMemory: null,
      emotionalContext: null,
      metadata: {
        totalTokens: 0,
        sections: [],
      },
    }

    // Build sections in priority order
    const sections = []

    // 1. System Prompt (always first if requested)
    if (includeSystemPrompt) {
      sections.push({
        name: 'system',
        content: this._buildSystemPrompt(sessionContext),
        priority: 1,
      })
    }

    // 2. User Memory (long-term context)
    if (includeUserMemory) {
      sections.push({
        name: 'userMemory',
        content: this._buildUserMemoryContext(sessionContext),
        priority: 2,
      })
    }

    // 3. Active Topics
    if (includeTopics) {
      sections.push({
        name: 'topics',
        content: this._buildTopicContext(sessionContext),
        priority: 3,
      })
    }

    // 4. Conversation Summary
    if (includeSummary) {
      sections.push({
        name: 'summary',
        content: this._buildSummaryContext(sessionContext),
        priority: 4,
      })
    }

    // 5. Emotional State
    if (includeEmotion) {
      sections.push({
        name: 'emotion',
        content: this._buildEmotionContext(sessionContext),
        priority: 5,
      })
    }

    // 6. Working Memory (recent messages)
    if (includeWorkingMemory) {
      sections.push({
        name: 'workingMemory',
        content: this._buildWorkingMemoryContext(sessionContext),
        priority: 6,
      })
    }

    // Build final context string
    let finalPrompt = ''
    let currentTokens = 0

    // Sort by priority and build
    sections.sort((a, b) => a.priority - b.priority)

    for (const section of sections) {
      if (!section.content) continue

      const sectionTokens = this._estimateTokens(section.content)

      // Check if adding this would exceed limit
      if (currentTokens + sectionTokens > this.MAX_CONTEXT_TOKENS) {
        // Skip lower priority sections
        if (section.priority > 4) continue

        // Try to truncate working memory
        if (section.name === 'workingMemory') {
          const truncated = this._truncateWorkingMemory(section.content, this.MAX_CONTEXT_TOKENS - currentTokens)
          if (truncated) {
            finalPrompt += truncated
            currentTokens += this._estimateTokens(truncated)
            context.metadata.sections.push({ name: section.name, tokens: this._estimateTokens(truncated), truncated: true })
          }
          continue
        }
      }

      finalPrompt += section.content
      currentTokens += sectionTokens
      context.metadata.sections.push({ name: section.name, tokens: sectionTokens, truncated: false })
    }

    context.metadata.totalTokens = currentTokens

    return {
      prompt: finalPrompt,
      sessionContext,
      metadata: context.metadata,
    }
  }

  _buildSystemPrompt(sessionContext) {
    const emotion = sessionContext.emotionalState.current
    const emotionModifiers = {
      happy: 'Be warm, encouraging, and share in their positive mood.',
      excited: 'Match their energy with enthusiasm. Be upbeat and engaging.',
      focused: 'Be concise and to the point. Respect their concentration.',
      confused: 'Be patient, clear, and offer step-by-step explanations.',
      frustrated: 'Be empathetic, supportive, and offer constructive help.',
      sad: 'Be gentle, supportive, and understanding.',
      angry: 'Stay calm, acknowledge their feelings, and be solution-oriented.',
      neutral: 'Be natural, friendly, and conversational.',
    }

    const emotionGuidance = emotionModifiers[emotion] || emotionModifiers.neutral

    return `You are VOAV (Virtual Online Avatar Voice), an AI companion with memory. ${emotionGuidance}

Core principles:
- Remember details the user shares and reference them naturally
- Maintain continuity across the conversation
- Be concise but warm (2-4 sentences typically)
- Ask clarifying questions when needed
- Adapt your tone to match the user's emotional state
- Reference previous topics and user interests when relevant

Current emotional context: ${emotion} (intensity: ${Math.round(sessionContext.emotionalState.intensity * 100)}%)

---

`
  }

  _buildUserMemoryContext(sessionContext) {
    const { userProfile, userPreferences, relevantInterests, activeProjects } = sessionContext

    if (!userProfile && !userPreferences?.length && !relevantInterests?.length && !activeProjects?.length) {
      return ''
    }

    let context = 'USER PROFILE:\n'

    // Basic profile
    if (userProfile) {
      const parts = []
      if (userProfile.preferredName || userProfile.name) {
        parts.push(`Name: ${userProfile.preferredName || userProfile.name}`)
      }
      if (userProfile.occupation) parts.push(`Occupation: ${userProfile.occupation}`)
      if (userProfile.location) parts.push(`Location: ${userProfile.location}`)
      if (userProfile.language && userProfile.language !== 'en') {
        parts.push(`Preferred language: ${userProfile.language}`)
      }

      if (parts.length > 0) {
        context += parts.join(' | ') + '\n'
      }
    }

    // Preferences
    if (userPreferences?.length > 0) {
      const prefs = userPreferences
        .map(p => `${p.key}: ${JSON.stringify(p.value)}`)
        .join(', ')
      context += `Preferences: ${prefs}\n`
    }

    // Interests
    if (relevantInterests?.length > 0) {
      const interests = relevantInterests
        .map(i => i.name)
        .join(', ')
      context += `Interests: ${interests}\n`
    }

    // Active projects
    if (activeProjects?.length > 0) {
      const projects = activeProjects
        .map(p => `${p.name}${p.progress > 0 ? ` (${p.progress}% complete)` : ''}`)
        .join(', ')
      context += `Active projects: ${projects}\n`
    }

    context += '\n---\n\n'
    return context
  }

  _buildTopicContext(sessionContext) {
    const { activeTopics } = sessionContext

    if (!activeTopics?.length) {
      return ''
    }

    const topics = activeTopics
      .map(t => t.name)
      .join(', ')

    return `ACTIVE TOPICS: ${topics}\n\n---\n\n`
  }

  _buildSummaryContext(sessionContext) {
    const { summary, previousSummaries, exchangeCount } = sessionContext

    if (!summary) {
      return ''
    }

    let context = ''

    // Include previous summaries for deeper context (last 2)
    if (previousSummaries?.length > 0) {
      context += 'PREVIOUS CONVERSATION:\n'
      previousSummaries.forEach((ps, idx) => {
        context += `[Earlier] ${ps.summary}\n`
      })
      context += '\n'
    }

    // Current summary
    context += `CONVERSATION SUMMARY:\n${summary}\n`

    if (exchangeCount > 0) {
      context += `(Exchanges since summary: ${exchangeCount})\n`
    }

    context += '\n---\n\n'
    return context
  }

  _buildEmotionContext(sessionContext) {
    const { emotionalState } = sessionContext

    let context = 'EMOTIONAL CONTEXT:\n'
    context += `Current mood: ${emotionalState.current}`

    if (emotionalState.intensity > 0.7) {
      context += ' (strong)'
    } else if (emotionalState.intensity < 0.3) {
      context += ' (mild)'
    }

    if (emotionalState.dominant && emotionalState.dominant !== emotionalState.current) {
      context += ` | Overall tone: ${emotionalState.dominant}`
    }

    context += '\n\n---\n\n'
    return context
  }

  _buildWorkingMemoryContext(sessionContext) {
    const { recentMessages } = sessionContext

    if (!recentMessages?.length) {
      return ''
    }

    let context = 'RECENT MESSAGES:\n\n'

    // Get last 15 messages (user + assistant)
    const messages = recentMessages.slice(-15)

    messages.forEach(msg => {
      const role = msg.role === 'user' ? 'User' : 'Assistant'
      // Truncate very long messages
      let content = msg.content
      if (content.length > 500) {
        content = content.substring(0, 500) + '...'
      }
      context += `${role}: ${content}\n\n`
    })

    return context
  }

  _truncateWorkingMemory(content, availableTokens) {
    // Simple truncation: keep most recent messages
    const lines = content.split('\n\n')
    let truncated = ''
    let tokens = 0

    // Start from the end (most recent)
    for (let i = lines.length - 1; i >= 0; i--) {
      const lineTokens = this._estimateTokens(lines[i] + '\n\n')
      if (tokens + lineTokens > availableTokens) {
        break
      }
      truncated = lines[i] + '\n\n' + truncated
      tokens += lineTokens
    }

    return truncated ? 'RECENT MESSAGES (truncated):\n\n' + truncated : ''
  }

  _estimateTokens(text) {
    // Rough estimate: 1 token ≈ 4 characters for English
    return Math.ceil(text.length * this.TOKEN_ESTIMATE_PER_CHAR)
  }

  // Build minimal context for quick responses
  async buildMinimalContext(sessionId) {
    return await this.buildContext(sessionId, {
      includeWorkingMemory: true,
      includeSummary: true,
      includeTopics: false,
      includeEmotion: true,
      includeUserMemory: false,
      includeSystemPrompt: true,
    })
  }

  // Build full context for complex queries
  async buildFullContext(sessionId) {
    return await this.buildContext(sessionId, {
      includeWorkingMemory: true,
      includeSummary: true,
      includeTopics: true,
      includeEmotion: true,
      includeUserMemory: true,
      includeSystemPrompt: true,
    })
  }
}

export default new ContextBuilder()
