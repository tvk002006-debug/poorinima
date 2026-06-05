import { Groq } from 'groq-sdk'
import memoryService from './memoryService.js'

class SummaryGenerator {
  constructor() {
    this.groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    })

    this.SUMMARY_INTERVAL = 10 // Generate summary every 10 exchanges
    this.MAX_MESSAGES_FOR_SUMMARY = 20 // Use last 20 messages for summary
  }

  async shouldGenerateSummary(sessionId) {
    const session = await memoryService.getSession(sessionId)
    if (!session) return false

    return session.summary.exchangeCount >= this.SUMMARY_INTERVAL
  }

  async generateSummary(sessionId) {
    const session = await memoryService.getSession(sessionId)
    if (!session) {
      throw new Error('Session not found')
    }

    // Get messages since last summary
    const messages = this._getMessagesForSummary(session)

    if (messages.length < 4) {
      return null // Not enough messages to summarize
    }

    try {
      const summary = await this._createSummary(messages, session.summary.current)

      // Update session with new summary
      await memoryService.updateSessionSummary(sessionId, summary)

      // Extract key topics from the summary
      await this._extractAndUpdateTopics(sessionId, messages, summary)

      return summary
    } catch (error) {
      console.error('Summary generation error:', error)
      return null
    }
  }

  _getMessagesForSummary(session) {
    const { exchangeCount } = session.summary

    // Get messages since last summary
    const startIndex = Math.max(0, session.messages.length - (exchangeCount * 2))
    return session.messages.slice(startIndex)
  }

  async _createSummary(messages, previousSummary = '') {
    // Format messages for the prompt
    const conversationText = messages.map(m => {
      const role = m.role === 'user' ? 'User' : 'Assistant'
      return `${role}: ${m.content}`
    }).join('\n\n')

    const prompt = `Create a concise summary of this conversation segment. Focus on key topics discussed, user intentions, important facts shared, and any decisions or conclusions reached.

${previousSummary ? `Previous context: ${previousSummary}\n\n` : ''}Conversation:
${conversationText}

Create a 2-3 sentence summary that captures the essence of this exchange. Be specific about topics and user goals.`

    const response = await this.groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 200,
    })

    return response.choices[0]?.message?.content?.trim() || ''
  }

  async _extractAndUpdateTopics(sessionId, messages, summary) {
    // Extract topics from messages and summary
    const prompt = `Extract the main topics discussed in this conversation. Return as a JSON array of topic names.

Summary: ${summary}

Messages:
${messages.slice(-10).map(m => `${m.role}: ${m.content.substring(0, 200)}`).join('\n')}

Return format: ["topic1", "topic2", "topic3"]`

    try {
      const response = await this.groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        max_tokens: 150,
      })

      const content = response.choices[0]?.message?.content
      if (!content) return

      const jsonMatch = content.match(/\[.*\]/)
      if (jsonMatch) {
        const topics = JSON.parse(jsonMatch[0])

        // Update session with extracted topics
        for (const topic of topics) {
          if (topic && typeof topic === 'string') {
            await memoryService.updateSessionTopic(sessionId, topic, 0.7)
          }
        }
      }
    } catch (error) {
      console.warn('Topic extraction error:', error)
    }
  }

  // Update emotional state based on recent messages
  async updateEmotionalState(sessionId, message, role = 'user', isVoice = false) {
    if (role !== 'user') return

    // FIX 7: DETECT EMOTION FOR VOICE MESSAGES TOO
    const prompt = isVoice
      ? `Analyze the emotional tone of this transcribed voice message. Consider speech patterns, emphasis markers (*), and content emotion. Return ONLY one of: happy, excited, focused, confused, frustrated, sad, angry, surprised, calm, neutral.

Voice transcription: "${message}"

Emotion:`
      : `Analyze the emotional tone of this message. Return ONLY one of: happy, excited, focused, confused, frustrated, sad, angry, surprised, calm, neutral.

Message: "${message}"

Emotion:`

    try {
      const response = await this.groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 20,
      })

      const emotion = response.choices[0]?.message?.content?.trim().toLowerCase()
      const validEmotions = ['happy', 'excited', 'focused', 'confused', 'frustrated', 'sad', 'angry', 'surprised', 'calm', 'neutral']

      if (validEmotions.includes(emotion)) {
        // Calculate intensity based on message content
        const intensity = this._calculateEmotionIntensity(message, emotion, isVoice)
        await memoryService.updateSessionEmotion(sessionId, emotion, intensity)
        
        if (isVoice) {
          console.log(`[VoiceEmotion] Detected: ${emotion} (intensity: ${intensity.toFixed(2)})`)
        }
      }
    } catch (error) {
      console.warn('Emotion detection error:', error)
    }
  }

  _calculateEmotionIntensity(message, emotion, isVoice = false) {
    const lowerMsg = message.toLowerCase()
    let intensity = 0.5 // Default

    // Intensifiers
    const intensifiers = ['very', 'extremely', 'incredibly', 'absolutely', 'totally', 'so', 'really', 'super']
    const hasIntensifier = intensifiers.some(i => lowerMsg.includes(i))

    // Punctuation
    const exclamationCount = (message.match(/!/g) || []).length
    const questionCount = (message.match(/\?/g) || []).length
    
    // FIX 7: VOICE-SPECIFIC MARKERS
    if (isVoice) {
      // Voice markers like *emphatic* or *pause* indicate emotion
      const emphasisMarkers = (message.match(/\*\w+\*/g) || []).length
      intensity += emphasisMarkers * 0.1
    }

    // Calculate base intensity
    if (hasIntensifier) intensity += 0.2
    intensity += Math.min(exclamationCount * 0.1, 0.3)

    // Adjust based on emotion type
    switch (emotion) {
      case 'happy':
      case 'excited':
        if (lowerMsg.includes('love') || lowerMsg.includes('amazing') || lowerMsg.includes('awesome')) {
          intensity += 0.2
        }
        break
      case 'frustrated':
      case 'angry':
        if (lowerMsg.includes('hate') || lowerMsg.includes('terrible') || lowerMsg.includes('awful')) {
          intensity += 0.2
        }
        break
      case 'confused':
        if (lowerMsg.includes('dont understand') || lowerMsg.includes('lost')) {
          intensity += 0.15
        }
        break
    }

    // Cap at 1.0
    return Math.min(intensity, 1.0)
  }

  // Get emotion guidance for avatar
  async getEmotionGuidance(sessionId) {
    const session = await memoryService.getSession(sessionId)
    if (!session) return { emotion: 'neutral', intensity: 0.5 }

    const { emotionalState } = session

    // Map session emotions to avatar emotions
    const emotionMapping = {
      happy: 'happy',
      excited: 'excited',
      focused: 'thinking',
      confused: 'confused',
      frustrated: 'sad',
      sad: 'sad',
      angry: 'sad',
      surprised: 'surprised',
      calm: 'calm',
      neutral: 'idle',
    }

    return {
      emotion: emotionMapping[emotionalState.current] || 'idle',
      intensity: emotionalState.intensity,
      sessionEmotion: emotionalState.current,
    }
  }
}

export default new SummaryGenerator()
