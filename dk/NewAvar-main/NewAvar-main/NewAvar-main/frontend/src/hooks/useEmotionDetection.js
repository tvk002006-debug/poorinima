import { useCallback, useMemo } from 'react'

const EMOTION_KEYWORDS = {
  happy: {
    keywords: [
      'great', 'glad', 'happy', 'love', 'wonderful', 'amazing', 'excellent',
      'good', 'perfect', 'fantastic', 'enjoy', 'fun', 'exciting', 'awesome',
      'brilliant', 'delightful', 'nice', 'cool', 'beautiful', 'pleased',
      'cheers', 'congratulations', 'congrats', 'win', 'won', 'selected',
      'proud', 'smile', 'laughing', 'haha', 'yay', 'celebrate', 'thank',
      'grateful', 'welcome', 'delighted', 'joy', 'bliss', 'cheerful'
    ],
    phrases: [
      "that's great", "how wonderful", "i'm glad", "you're welcome",
      "my pleasure", "well done", "good job", "happy to help",
      "love that", "makes me happy", "so happy"
    ],
    weight: 1.0,
  },
  excited: {
    keywords: [
      'excited', 'thrilled', 'pumped', 'yay', 'incredible', 'super',
      'mega', 'ultimate', 'favorite', 'woohoo', 'amazing', 'wow',
      'unbelievable', 'astonishing', 'mind blown', 'crazy', 'epic',
      'awesome', 'rad', 'stoked', 'hyped', 'ecstatic'
    ],
    phrases: [
      "let's go", "can't wait", "dream come true", "best ever",
      "so excited", "how exciting", "that's incredible", "no way",
      "oh my gosh", "this is amazing"
    ],
    weight: 1.2,
  },
  love: {
    keywords: [
      'love', 'adore', 'cherish', 'heart', 'sweet', 'darling', 'precious',
      'dear', 'cute', 'lovely', 'warm', 'care', 'affection', 'hug',
      'kiss', 'beautiful', 'gorgeous', 'wonderful', 'treasure', 'fond',
      'devoted', 'intimate', 'tender'
    ],
    phrases: [
      "love you", "thank you", "my pleasure", "you're so kind",
      "that means a lot", "i care", "you're precious", "so sweet",
      "how lovely", "you're wonderful"
    ],
    weight: 1.0,
  },
  sad: {
    keywords: [
      'sorry', 'unfortunate', 'sad', 'regret', 'cannot', 'fail',
      'difficult', 'hard', 'problem', 'issue', 'error', 'bad',
      'unfortunately', 'apologize', 'miss', 'hurt', 'upset',
      'disappointed', 'lonely', 'cry', 'painful', 'worst', 'lost',
      'broken', 'heartbroken', 'tears', 'suffering', 'depressed',
      'anxious', 'pity', 'sympathy', 'condolences', 'grief', 'mourning',
      'ill', 'sick', 'hospital', 'fever', 'disease', 'cancer'
    ],
    phrases: [
      "i'm sorry", "that's unfortunate", "i apologize", "i feel for you",
      "my condolences", "how sad", "that's heartbreaking", "poor thing",
      "so sorry to hear", "that's terrible", "i understand your pain",
      "my heart goes out", "i'm here for you"
    ],
    weight: 1.0,
  },
  confused: {
    keywords: [
      'confused', 'puzzled', 'lost', 'baffled', 'unclear', 'explain',
      'what', 'how', 'why', 'where', 'when', 'uncertain', 'doubt',
      'strange', 'weird', 'odd', 'perplexed', 'mystified', 'bewildered'
    ],
    phrases: [
      "i don't understand", "what do you mean", "doesn't make sense",
      "i'm confused", "can you explain", "i'm lost", "not following",
      "wait what", "huh", "come again"
    ],
    weight: 0.8,
  },
  hesitation: {
    keywords: [
      'maybe', 'perhaps', 'possibly', 'might', 'could', 'uncertain',
      'unsure', 'doubt', 'skeptical', 'wonder', 'consider', 'think',
      'guess', 'suppose', 'probably', 'likely', 'seems', 'appears'
    ],
    phrases: [
      "i'm not sure", "it depends", "let me think", "not certain",
      "hard to say", "tough to say", "on the fence", "we'll see",
      "i suppose", "i think so", "maybe", "i'm wondering"
    ],
    weight: 0.7,
  },
  warning: {
    keywords: [
      'warning', 'caution', 'alert', 'danger', 'risk', 'unsafe',
      'careful', 'beware', 'attention', 'important', 'serious',
      'critical', 'severe', 'urgent', 'dangerous', 'hazard', 'protect',
      'avoid', 'stop', 'prevent', 'error', 'failed', 'unable',
      'cannot', 'not found', 'invalid', 'incorrect'
    ],
    phrases: [
      "please be careful", "warning", "that's dangerous", "i must warn you",
      "take caution", "be aware", "important notice", "pay attention",
      "could be risky", "i'm concerned about", "i'm sorry, but",
      "i couldn't identify", "i cannot read"
    ],
    weight: 1.3,
  },
  sleepy: {
    keywords: [
      'tired', 'sleepy', 'exhausted', 'sleep', 'rest', 'nap',
      'yawn', 'bed', 'dream', 'night', 'relax', 'calm', 'peaceful',
      'quiet', 'gentle', 'soothing', 'tranquil', 'serene'
    ],
    phrases: [
      "i'm tired", "time to sleep", "good night", "sweet dreams",
      "rest well", "take a break", "you should rest", "i'm sleepy",
      "need a nap", "feeling drowsy"
    ],
    weight: 0.8,
  },
}

const PRESCRIPTION_INDICATORS = [
  'prescription', 'medicine', 'medication', 'pill', 'tablet', 'capsule',
  'dosage', 'doctor', 'pharmacy', 'drug', 'treatment', 'diagnosis'
]

export function useEmotionDetection() {
  const normalizeText = useCallback((text) => {
    return String(text || '')
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }, [])

  const countOccurrences = useCallback((text, items) => {
    const normalized = normalizeText(text)
    let count = 0
    items.forEach((item) => {
      const regex = new RegExp(`\\b${item}\\b`, 'gi')
      const matches = normalized.match(regex)
      if (matches) count += matches.length
    })
    return count
  }, [normalizeText])

  const detectEmotion = useCallback((text) => {
    const normalized = normalizeText(text)
    const scores = {}

    Object.entries(EMOTION_KEYWORDS).forEach(([emotion, data]) => {
      let score = 0

      const keywordMatches = countOccurrences(text, data.keywords)
      score += keywordMatches * data.weight * 0.5

      data.phrases.forEach((phrase) => {
        if (normalized.includes(phrase.toLowerCase())) {
          score += data.weight * 1.5
        }
      })

      const exclamationCount = (text.match(/!/g) || []).length
      if (exclamationCount > 1 && ['excited', 'happy', 'love'].includes(emotion)) {
        score += exclamationCount * 0.2
      }

      const questionCount = (text.match(/\?/g) || []).length
      if (questionCount > 0 && emotion === 'confused') {
        score += questionCount * 0.3
      }

      scores[emotion] = score
    })

    let maxScore = 0
    let detectedEmotion = 'idle'

    Object.entries(scores).forEach(([emotion, score]) => {
      if (score > maxScore && score > 0.5) {
        maxScore = score
        detectedEmotion = emotion
      }
    })

    return detectedEmotion
  }, [countOccurrences, normalizeText])

  const detectPrescriptionContext = useCallback((text) => {
    const normalized = normalizeText(text)
    return PRESCRIPTION_INDICATORS.some((indicator) =>
      normalized.includes(indicator.toLowerCase())
    )
  }, [normalizeText])

  const getEmotionIntensity = useCallback((text, emotion) => {
    let intensity = 0.5
    const normalized = normalizeText(text)

    const exclamationCount = (text.match(/!/g) || []).length
    if (exclamationCount > 0) {
      intensity = Math.min(0.5 + exclamationCount * 0.1, 1.0)
    }

    const uppercaseCount = (text.match(/[A-Z]/g) || []).length
    const uppercaseRatio = uppercaseCount / text.length
    if (uppercaseRatio > 0.3) {
      intensity = Math.min(intensity + 0.2, 1.0)
    }

    if (normalized.includes('very') || normalized.includes('extremely') || normalized.includes('so much')) {
      intensity = Math.min(intensity + 0.2, 1.0)
    }

    return intensity
  }, [normalizeText])

  const getEmotionForMessage = useCallback((message) => {
    if (message.emotion && message.emotion !== 'neutral') {
      return message.emotion
    }

    return detectEmotion(message.content)
  }, [detectEmotion])

  return useMemo(() => ({
    detectEmotion,
    detectPrescriptionContext,
    getEmotionIntensity,
    getEmotionForMessage,
    normalizeText,
  }), [detectEmotion, detectPrescriptionContext, getEmotionIntensity, getEmotionForMessage, normalizeText])
}

export default useEmotionDetection
