import groqService from './groqService.js'

/**
 * EmotionService - Detects emotions using Groq
 * Features:
 * - Lightweight emotion classification
 * - Smart message caching
 * - Confidence scoring
 * - Fallback to neutral
 */

export const VALID_EMOTIONS = [
  'happy', 'excited', 'love', 'sad', 'confused',
  'frustrated', 'thinking', 'warning', 'neutral', 'prescription_mode'
]

const emotionCache = new Map() // In-memory cache for repeated messages

/**
 * Parse Groq JSON response safely
 */
function parseGroqResponse(text) {
  try {
    // Extract JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return {
        emotion: validateEmotion(parsed.emotion || 'neutral'),
        confidence: Math.min(1, Math.max(0, parsed.confidence || 0.5))
      }
    }
    return { emotion: 'neutral', confidence: 0.5 }
  } catch (error) {
    console.error('[EmotionService] Parse error:', error.message)
    return { emotion: 'neutral', confidence: 0.5 }
  }
}

/**
 * Validate emotion is in allowed list
 */
const LOW_CONFIDENCE_THRESHOLD = 0.6

function validateEmotion(emotion) {
  const normalized = (emotion || 'neutral').toLowerCase().trim()
  return VALID_EMOTIONS.includes(normalized) ? normalized : 'neutral'
}

function applyConfidenceFallback(result) {
  if (result.confidence < LOW_CONFIDENCE_THRESHOLD) {
    console.warn(`[EmotionService] Low confidence (${result.confidence}). Falling back to neutral.`)
    return {
      ...result,
      emotion: 'neutral'
    }
  }
  return result
}

/**
 * Generate cache key from message
 */
function getCacheKey(message) {
  return `emotion_${Buffer.from(message).toString('base64').substring(0, 32)}`
}

/**
 * Detect emotion from a message
 * @param {string} message - The message to analyze
 * @param {Object} options - Detection options
 * @returns {Promise<{emotion, confidence}>}
 */
export async function detectEmotion(message, options = {}) {
  const {
    useCache = true,
    maxCacheAge = 5 * 60 * 1000, // 5 minutes
  } = options

  if (!message || typeof message !== 'string') {
    return { emotion: 'neutral', confidence: 0.5 }
  }

  // Check cache
  if (useCache) {
    const cacheKey = getCacheKey(message)
    const cached = emotionCache.get(cacheKey)
    
    if (cached && Date.now() - cached.timestamp < maxCacheAge) {
      console.log(`[EmotionService] Cache hit for message (${cached.emotion})`)
      return {
        emotion: cached.emotion,
        confidence: cached.confidence,
        fromCache: true
      }
    }
  }

  try {
    // Create emotion detection prompt
    const prompt = `Analyze the emotional tone of this message. Return ONLY valid JSON with no additional text.

Valid emotions: happy, excited, love, sad, confused, frustrated, thinking, warning, neutral, prescription_mode

Message: "${message.substring(0, 500)}"

Return JSON format:
{
  "emotion": "one of the valid emotions",
  "confidence": 0.0 to 1.0
}`

    // Call Groq for emotion detection
    const response = await groqService.generateResponse(
      prompt,
      {
        maxTokens: 100,
        temperature: 0.1, // Low temperature for consistent classification
        format: 'json'
      }
    )

    // Parse and validate response
    const parsedResult = parseGroqResponse(response)
    const result = applyConfidenceFallback(parsedResult)

    // Cache the result
    if (useCache) {
      const cacheKey = getCacheKey(message)
      emotionCache.set(cacheKey, {
        ...result,
        timestamp: Date.now()
      })
    }

    console.log(`[EmotionService] Detected emotion: ${result.emotion} (confidence: ${result.confidence})`)
    return result

  } catch (error) {
    console.error('[EmotionService] Detection error:', error.message)
    return { emotion: 'neutral', confidence: 0.5, error: error.message }
  }
}

/**
 * Detect emotion from multiple messages (batch)
 * @param {string[]} messages - Array of messages
 * @param {Object} options - Options
 * @returns {Promise<Array>}
 */
export async function detectEmotionsBatch(messages, options = {}) {
  if (!Array.isArray(messages)) {
    return []
  }

  // Process in parallel with concurrency limit
  const results = await Promise.allSettled(
    messages.map(msg => detectEmotion(msg, options))
  )

  return results.map((result, index) => ({
    message: messages[index],
    ...(result.status === 'fulfilled' ? result.value : { emotion: 'neutral', confidence: 0.5 })
  }))
}

/**
 * Clear emotion cache
 */
export function clearEmotionCache() {
  emotionCache.clear()
  console.log('[EmotionService] Emotion cache cleared')
}

/**
 * Get cache stats
 */
export function getCacheStats() {
  return {
    size: emotionCache.size,
    maxSize: 1000,
    cacheKeys: Array.from(emotionCache.keys()).slice(0, 10) // First 10 keys
  }
}

/**
 * Get emotion strength (how intense is it)
 * @param {string} emotion
 * @param {number} confidence
 * @returns {number} 0-1 strength value
 */
export function getEmotionStrength(emotion, confidence) {
  const emotionIntensities = {
    'excited': 0.9,
    'love': 0.85,
    'happy': 0.7,
    'warning': 0.8,
    'sad': 0.8,
    'confused': 0.6,
    'frustrated': 0.75,
    'thinking': 0.5,
    'neutral': 0.3,
    'prescription_mode': 0.7
  }

  const baseIntensity = emotionIntensities[emotion] || 0.5
  return baseIntensity * confidence
}

/**
 * Check if emotion is positive
 */
export function isPositiveEmotion(emotion) {
  const positiveEmotions = ['happy', 'excited', 'love']
  return positiveEmotions.includes(emotion)
}

/**
 * Check if emotion is negative
 */
export function isNegativeEmotion(emotion) {
  const negativeEmotions = ['sad', 'confused', 'frustrated', 'warning']
  return negativeEmotions.includes(emotion)
}

export default {
  detectEmotion,
  detectEmotionsBatch,
  clearEmotionCache,
  getCacheStats,
  getEmotionStrength,
  isPositiveEmotion,
  isNegativeEmotion,
  VALID_EMOTIONS
}
