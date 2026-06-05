import express from 'express'
import { getDb, ObjectId } from '../config/database.js'
import { authenticate } from '../middleware/auth.js'
import groqService from '../services/groqService.js'
import emotionService from '../services/emotionService.js'
import sessionManager from '../services/sessionManager.js'
import { HEALTHCARE_SYSTEM_PROMPT } from '../services/healthcarePrompt.js'

const router = express.Router()
const chats = () => getDb().collection('chats')

const getUserObjectId = (userId) => {
  if (userId === 'guest') return null
  return ObjectId.isValid(userId) ? new ObjectId(userId) : null
}

const getChatObjectId = (chatId) => ObjectId.isValid(chatId) ? new ObjectId(chatId) : null

// Default system prompt (fallback)
const DEFAULT_SYSTEM = HEALTHCARE_SYSTEM_PROMPT;

/**
 * Get available healthcare personas
 */
router.get('/personas', async (req, res) => {
  try {
    const personas = groqService.getAvailablePersonas()
    res.json({ personas })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

/**
 * Detect emotion from a message
 */
router.post('/detect-emotion', authenticate, async (req, res) => {
  try {
    const { message, useCache = true } = req.body

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'message is required' })
    }

    const result = await emotionService.detectEmotion(message, { useCache })

    res.json({
      emotion: result.emotion,
      confidence: result.confidence,
      fromCache: result.fromCache || false,
      timestamp: new Date()
    })
  } catch (error) {
    console.error('[Emotion Route Error]', error.message)
    res.status(500).json({
      error: 'Emotion detection failed',
      emotion: 'neutral',
      confidence: 0.5,
      fallback: true
    })
  }
})

/**
 * Batch detect emotions from multiple messages
 */
router.post('/detect-emotions-batch', authenticate, async (req, res) => {
  try {
    const { messages = [], useCache = true } = req.body

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required' })
    }

    const results = await emotionService.detectEmotionsBatch(messages, { useCache })

    res.json({ emotions: results })
  } catch (error) {
    console.error('[Emotion Batch Route Error]', error.message)
    res.status(500).json({
      error: 'Batch emotion detection failed',
      emotions: messages.map(() => ({ emotion: 'neutral', confidence: 0.5 }))
    })
  }
})

/**
 * Get memory context for current session
 */
router.get('/context', authenticate, async (req, res) => {
  try {
    const userId = getUserObjectId(req.user.userId)
    const { sessionId } = req.query

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' })
    }

    const context = await sessionManager.getContext(sessionId || null, { fullContext: true })

    res.json({
      sessionId: context.sessionId,
      recentMessages: context.sessionContext?.recentMessages || [],
      summary: context.sessionContext?.summary || '',
      activeTopics: context.sessionContext?.activeTopics || [],
      emotionalState: context.sessionContext?.emotionalState || { current: 'neutral' },
      memorySummary: context.sessionContext?.userProfile || {},
    })
  } catch (error) {
    console.error('[Context Route Error]', error.message)
    res.status(500).json({ error: error.message })
  }
})

/**
 * Get user's memory summary
 */
router.get('/memory', authenticate, async (req, res) => {
  try {
    const userId = getUserObjectId(req.user.userId)

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' })
    }

    const memorySummary = await groqService.getMemorySummary(userId)

    res.json({
      memory: memorySummary || {
        profile: {},
        topInterests: [],
        activeProjects: [],
        activeGoals: [],
        keyPreferences: [],
      },
    })
  } catch (error) {
    console.error('[Memory Route Error]', error.message)
    res.status(500).json({ error: error.message })
  }
})

/**
 * Get user's chat sessions
 */
router.get('/sessions', authenticate, async (req, res) => {
  try {
    const userId = getUserObjectId(req.user.userId)
    const { limit = 10 } = req.query

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' })
    }

    const sessions = await groqService.getUserSessions(userId, parseInt(limit))

    res.json({ sessions })
  } catch (error) {
    console.error('[Sessions Route Error]', error.message)
    res.status(500).json({ error: error.message })
  }
})

/**
 * Get emotion guidance for avatar
 */
router.get('/emotion', authenticate, async (req, res) => {
  try {
    const { sessionId } = req.query

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' })
    }

    const guidance = await groqService.getEmotionGuidance(sessionId)

    res.json({
      emotion: guidance.emotion,
      intensity: guidance.intensity,
      sessionEmotion: guidance.sessionEmotion,
    })
  } catch (error) {
    console.error('[Emotion Route Error]', error.message)
    res.status(500).json({ error: error.message })
  }
})

// Chat endpoint with memory integration
router.post('/chat', authenticate, async (req, res, next) => {
  try {
    const {
      messages,
      system,
      chatId,
      persona,
      sessionId,
      temperature = 0.3,
      maxTokens = 150,
      useMemory = true,
      prescriptionContext = '',
    } = req.body

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required' })
    }

    // Validate persona if provided
    if (persona && !groqService.isValidPersona(persona)) {
      return res.status(400).json({
        error: 'Invalid persona',
        validPersonas: groqService.getAvailablePersonas().map(p => p.id)
      })
    }

    const userId = getUserObjectId(req.user.userId)

    // Generate response using Groq with memory
    const result = await groqService.generateChatResponse(messages, {
      userId: userId?.toString(),
      sessionId: sessionId,
      system: system || DEFAULT_SYSTEM,
      persona: persona,
      temperature: temperature,
      maxTokens: maxTokens,
      stream: false,
      useMemory: useMemory && !!userId,
      fullContext: true,
      prescriptionContext: prescriptionContext,
    })

    // Save message to database if chatId provided
    if (chatId) {
      const chatObjectId = getChatObjectId(chatId)

      if (userId && chatObjectId) {
        const chat = await chats().findOne({ _id: chatObjectId, userId })
        if (chat) {
          await chats().updateOne(
            { _id: chatObjectId, userId },
            {
              $push: {
                messages: {
                  $each: [
                    { role: 'user', content: messages[messages.length - 1].content, timestamp: new Date() },
                    { role: 'assistant', content: result.reply, emotion: result.emotion, timestamp: new Date() },
                  ],
                },
              },
              $set: { updatedAt: new Date() },
            }
          )
        }
      }
    }

    return res.json({
      reply: result.reply,
      emotion: result.emotion,
      provider: result.provider,
      persona: result.persona,
      sessionId: result.sessionId,
      usage: result.usage,
    })
  } catch (error) {
    console.error('[Chat Route Error]', error.message)

    if (error.message?.includes('Groq') || error.message?.includes('API key')) {
      return res.status(503).json({
        error: 'AI service unavailable. Please check your Groq API configuration.',
      })
    }

    next(error)
  }
})

/**
 * Streaming chat endpoint for real-time avatar responses
 * Returns Server-Sent Events (SSE) stream
 */
router.post('/chat/stream', authenticate, async (req, res, next) => {
  try {
    const {
      messages,
      system,
      chatId,
      persona,
      sessionId,
      temperature = 0.3,
      maxTokens = 150,
      useMemory = true,
      prescriptionContext = '',
    } = req.body

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required' })
    }

    // Validate persona
    if (persona && !groqService.isValidPersona(persona)) {
      return res.status(400).json({
        error: 'Invalid persona',
        validPersonas: groqService.getAvailablePersonas().map(p => p.id)
      })
    }

    const userId = getUserObjectId(req.user.userId)

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    let fullText = ''
    let emotion = 'neutral'
    let currentSessionId = sessionId

    // Stream the response with memory
    const result = await groqService.generateChatResponseStream(messages, {
      userId: userId?.toString(),
      sessionId: sessionId,
      system: system || DEFAULT_SYSTEM,
      persona: persona,
      temperature: temperature,
      maxTokens: maxTokens,
      stream: true,
      useMemory: useMemory && !!userId,
      fullContext: true,
      prescriptionContext: prescriptionContext,
      onChunk: (chunk, accumulated) => {
        fullText = accumulated
        res.write(`data: ${JSON.stringify({ chunk, accumulated })}

`)
      }
    })

    currentSessionId = result.sessionId
    emotion = result.emotion || 'neutral'
    const cleanText = result.reply

    // Send final message with metadata
    res.write(`data: ${JSON.stringify({
      done: true,
      reply: cleanText,
      emotion: emotion,
      provider: 'groq',
      persona: persona,
      sessionId: currentSessionId,
    })}

`)

    // Save to database if chatId provided
    if (chatId) {
      const chatObjectId = getChatObjectId(chatId)

      if (userId && chatObjectId) {
        const chat = await chats().findOne({ _id: chatObjectId, userId })
        if (chat) {
          await chats().updateOne(
            { _id: chatObjectId, userId },
            {
              $push: {
                messages: {
                  $each: [
                    { role: 'user', content: messages[messages.length - 1].content, timestamp: new Date() },
                    { role: 'assistant', content: cleanText, emotion: emotion, timestamp: new Date() },
                  ],
                },
              },
              $set: { updatedAt: new Date() },
            }
          )
        }
      }
    }

    res.end()
  } catch (error) {
    console.error('[Chat Stream Error]', error.message)
    res.write(`data: ${JSON.stringify({ error: error.message })}

`)
    res.end()
  }
})

/**
 * End a session
 */
router.post('/session/end', authenticate, async (req, res) => {
  try {
    const { sessionId } = req.body

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' })
    }

    const session = await groqService.endSession(sessionId)

    res.json({
      success: true,
      session: {
        sessionId: session?.sessionId,
        status: session?.status,
      },
    })
  } catch (error) {
    console.error('[End Session Error]', error.message)
    res.status(500).json({ error: error.message })
  }
})

/**
 * Get session stats
 */
router.get('/session/:sessionId/stats', authenticate, async (req, res) => {
  try {
    const { sessionId } = req.params

    const stats = await groqService.getSessionInfo(sessionId)

    if (!stats) {
      return res.status(404).json({ error: 'Session not found' })
    }

    res.json({ stats })
  } catch (error) {
    console.error('[Session Stats Error]', error.message)
    res.status(500).json({ error: error.message })
  }
})

export default router
