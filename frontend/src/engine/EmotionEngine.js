const WEIGHTED_BANKS = {
  happy: {
    'great': 0.5, 'glad': 0.6, 'happy': 1.0, 'love': 0.8,
    'wonderful': 1.0, 'amazing': 1.0, 'excellent': 1.0,
    'good': 0.5, 'absolutely': 0.7, 'perfect': 1.0, 'fantastic': 1.0,
    'enjoy': 0.6, 'fun': 0.6, 'exciting': 0.8, 'sure': 0.4,
    'yes': 0.4, 'awesome': 1.0, 'brilliant': 1.0, 'delightful': 1.0,
    'nice': 0.5, 'cool': 0.5, 'beautiful': 0.7, 'pleased': 0.7,
    'cheers': 0.6, 'congratulations': 1.0, 'congrats': 1.0,
    'win': 1.0, 'won': 1.0, 'selected': 0.8, 'proud': 0.9,
    'smile': 0.6, 'laughing': 0.7, 'haha': 0.6, 'yay': 1.0,
    'celebrate': 1.0, 'thank': 0.6, 'grateful': 0.8,
  },
  sad: {
    'sorry': 0.8, 'unfortunate': 0.9, 'sad': 1.0, 'regret': 0.8,
    'cannot': 0.5, 'fail': 0.7, 'difficult': 0.5, 'hard': 0.4,
    'problem': 0.5, 'issue': 0.4, 'error': 0.5, 'bad': 0.6,
    'unfortunately': 0.8, 'apolog': 0.7, 'miss': 0.7, 'hurt': 0.9,
    'upset': 0.8, 'disappointed': 0.9, 'lonely': 1.0, 'cry': 1.0,
    'painful': 1.2, 'worst': 1.0, 'lost': 0.8, 'death': 1.5,
    'died': 1.5, 'passed away': 1.5, 'grief': 1.5, 'mourning': 1.5,
    'broken': 1.0, 'heartbroken': 1.5, 'tears': 1.2, 'suffering': 1.3,
    'cancer': 1.5, 'disease': 1.2, 'ill': 0.9, 'sick': 0.8,
    'hospital': 1.0, 'fever': 0.7, 'depressed': 1.2, 'anxious': 0.8,
    'pity': 0.7, 'sympathy': 0.7, 'condolences': 1.3,
    'diabetes': 1.2, 'eye disease': 1.3,
  },
  surprised: {
    'wow': 1.0, 'really': 0.6, 'oh': 0.5, 'seriously': 0.9,
    'incredible': 1.2, 'unbelievable': 1.2, 'surprising': 1.0,
    'unexpected': 1.0, 'whoa': 1.0, 'shocking': 1.2,
    'no way': 1.2, 'omg': 1.2, 'gosh': 0.8,
    'astonishing': 1.2, 'never expected': 1.3, 'crazy': 0.8,
    'mind blown': 1.5, 'imagine that': 0.8,
  },
  thinking: {
    'think': 0.7, 'consider': 0.8, 'analyze': 0.9, 'perhaps': 0.6,
    'maybe': 0.5, 'let me': 0.7, 'wondering': 0.7, 'complex': 0.6,
    'interesting': 0.6, 'curious': 0.7, 'ponder': 0.8,
    'reflect': 0.7, 'evaluate': 0.8, 'assess': 0.8, 'hmm': 0.7,
    'well': 0.4, 'actually': 0.5, 'imagine': 0.6, 'suppose': 0.6,
    'theory': 0.5, 'depends': 0.5, 'opinion': 0.5, 'perspective': 0.5,
  },
  angry: {
    'angry': 1.0, 'furious': 1.5, 'annoyed': 0.9, 'frustrated': 1.0,
    'mad': 0.9, 'irritated': 0.9, 'unacceptable': 1.2,
    'ridiculous': 1.0, 'stupid': 1.0, 'hate': 1.3, 'terrible': 1.0,
    'awful': 1.0, 'outrageous': 1.3, 'disgusting': 1.2,
    'pathetic': 1.0, 'infuriating': 1.5, 'rage': 1.5,
    'scream': 1.2, 'yelling': 1.0, 'shout': 1.0,
    'worse': 0.8, 'horrible': 1.2, 'unfair': 1.0,
  },
  excited: {
    'excited': 1.2, 'thrilled': 1.3, 'pumped': 1.3, 'yay': 1.2,
    'lets go': 1.2, 'incredible': 1.1, 'super': 0.8,
    'mega': 0.9, 'ultimate': 1.0, 'best ever': 1.5,
    'favorite': 0.8, 'dream come true': 1.8,
    'cannot wait': 1.2, 'woohoo': 1.3, 'amazing': 1.1,
  },
  love: {
    'love': 1.0, 'adore': 1.2, 'cherish': 1.3, 'heart': 0.7,
    'sweet': 0.7, 'darling': 1.0, 'precious': 1.0,
    'dear': 0.7, 'cute': 0.6, 'lovely': 0.8, 'warm': 0.5,
    'care': 0.6, 'affection': 0.8, 'hug': 0.7,
    'kiss': 0.8, 'beautiful': 0.7, 'gorgeous': 0.8,
    'wonderful you': 1.3, 'best friend': 1.0,
  },
  shy: {
    'shy': 1.0, 'blush': 1.0, 'embarrassed': 1.0, 'nervous': 0.8,
    'timid': 1.0, 'hesitant': 0.7, 'awkward': 0.8,
    'um': 0.4, 'uh': 0.4, 'maybe not': 0.6, 'not sure': 0.5,
    'giggle': 0.7, 'quietly': 0.6, 'whisper': 0.6,
    'hide': 0.8, 'scared': 0.8, 'afraid': 0.9,
  },
  hesitation: {
    'not sure': 0.7, 'maybe': 0.5, 'it depends': 0.7, 'unclear': 0.8,
    'perhaps': 0.6, 'possibly': 0.6, 'might': 0.5,
    'could be': 0.6, 'uncertain': 0.8, 'hard to say': 0.7,
    'tough to say': 0.7, 'on the fence': 0.8,
  },
  confused: {
    'confused': 1.0, "don't understand": 1.2, 'what do you mean': 1.0,
    'puzzled': 1.0, 'lost': 0.8, 'does not make sense': 1.2,
    "doesn't make sense": 1.2, 'baffled': 1.2, 'befuddled': 1.0,
    'unclear': 0.7, 'not following': 0.9, 'explain': 0.5,
  },
  fear: {
    'scared': 1.2, 'afraid': 1.2, 'terrified': 1.8, 'fear': 1.2,
    'panic': 1.5, 'dread': 1.5, 'frightened': 1.3, 'horror': 1.5,
    'nightmare': 1.3, 'worry': 0.7, 'worried': 0.7,
    'anxiety': 1.0, 'threat': 1.2, 'danger': 1.2, 'risk': 0.7,
    'creepy': 0.9, 'eerie': 0.9, 'spooky': 0.8,
  },
  worried: {
    'worried': 1.0, 'worry': 1.0, 'concerned': 0.9, 'concern': 0.8,
    'anxious': 1.0, 'stress': 0.9, 'stressed': 1.0,
    'nervous': 0.8, 'uneasy': 0.9, 'troubled': 1.0,
    'bothered': 0.7, 'help': 0.6, 'what if': 0.7,
    'overwhelmed': 1.1, 'pressure': 0.8, 'burden': 0.9,
  },
  frustrated: {
    'frustrated': 1.2, 'frustration': 1.3, 'annoying': 0.8,
    'aggravating': 1.0, 'difficult': 0.6, 'struggle': 0.9,
    'impossible': 1.2, 'cannot figure': 1.1, 'stuck': 1.0,
    'blocked': 0.9, 'obstacle': 0.8, 'barrier': 0.7,
    'give up': 1.1, 'pointless': 1.1, 'hopeless': 1.3,
  },
}

const TIE_PRIORITY = [
  'angry', 'excited', 'love', 'fear', 'frustrated',
  'confused', 'hesitation', 'worried', 'shy', 'happy',
  'surprised', 'thinking', 'sad',
]

const EMOJIS = {
  happy: '😊', sad: '😢', surprised: '😲', thinking: '🤔',
  angry: '😠', excited: '🤩', love: '🥰', shy: '🙈',
  hesitation: '🤷', confused: '😕', fear: '😨', worried: '😟',
  frustrated: '😤', neutral: '😐',
}

const PHRASES = [
  "don't understand", "what do you mean", "does not make sense",
  "doesn't make sense", "not following", "let me", "it depends",
  "hard to say", "tough to say", "on the fence", "cannot wait",
  "dream come true", "best ever", "best friend", "passed away",
  "cannot figure", "what if",
]

function normalizeText(text) {
  return String(text).toLowerCase().replace(/[\p{P}$+<=>^`|~]/gu, ' ').replace(/\s+/g, ' ').trim()
}

function countExclamations(text) {
  return (text.match(/!/g) || []).length
}

function hasUppercaseWords(text) {
  const words = text.split(/\s+/)
  return words.filter(w => w.length > 2 && w === w.toUpperCase()).length
}

function hasRepeatedWords(text) {
  const words = text.split(/\s+/)
  for (let i = 1; i < words.length; i++) {
    if (words[i] === words[i - 1]) return true
  }
  return false
}

function matchesPhrases(normalized, bank) {
  let score = 0
  for (const [phrase, weight] of Object.entries(bank)) {
    if (phrase.includes(' ')) {
      const count = (normalized.match(new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length
      score += count * weight
    }
  }
  return score
}

function matchesWords(normalized, bank) {
  const words = normalized.split(/\s+/)
  let score = 0
  for (const word of words) {
    if (bank[word] !== undefined) {
      score += bank[word]
    }
  }
  return score
}

export function detectEmotion(text) {
  if (!text || typeof text !== 'string') return { emotion: 'neutral', intensity: 0, scores: {} }
  const normalized = normalizeText(text)

  const exclamationMod = Math.min(1 + countExclamations(text) * 0.15, 1.6)
  const capsMod = hasUppercaseWords(text) > 2 ? 1.2 : 1.0
  const repeatMod = hasRepeatedWords(text) ? 1.15 : 1.0
  const questionMod = normalized.endsWith('?') ? 1 : 1

  const scores = {}
  for (const emotion of Object.keys(WEIGHTED_BANKS)) {
    const phraseScore = matchesPhrases(normalized, WEIGHTED_BANKS[emotion])
    const wordScore = matchesWords(normalized, WEIGHTED_BANKS[emotion])
    const raw = (phraseScore + wordScore) * exclamationMod * capsMod * repeatMod * questionMod
    scores[emotion] = Math.min(raw / 4.0, 1.0)
  }

  const sorted = Object.entries(scores).sort((a, b) => {
    if (Math.abs(b[1] - a[1]) > 0.01) return b[1] - a[1]
    return TIE_PRIORITY.indexOf(a[0]) - TIE_PRIORITY.indexOf(b[0])
  })

  const [winner, intensity] = sorted[0]
  if (intensity < 0.05) return { emotion: 'neutral', intensity: 0, scores }

  return { emotion: winner, intensity: Math.round(intensity * 100) / 100, scores }
}

const EMPATHETIC_MERGE = {
  sad: { happy: 'empathetic', excited: 'empathetic', love: 'empathetic', neutral: 'empathetic' },
  angry: { happy: 'calm', excited: 'calm', love: 'calm', thinking: 'calm', neutral: 'calm' },
  fear: { happy: 'reassuring', excited: 'reassuring', neutral: 'reassuring', thinking: 'reassuring' },
  worried: { happy: 'reassuring', excited: 'reassuring', neutral: 'reassuring' },
  frustrated: { thinking: 'patient', happy: 'calm', neutral: 'calm' },
}

export function mergeEmotion(userEmo, responseEmo, responseIntensity) {
  if (!userEmo || !userEmo.emotion || userEmo.emotion === 'neutral') {
    return { emotion: responseEmo || 'neutral', intensity: responseIntensity || 0.5 }
  }
  if (!responseEmo || responseEmo === 'neutral') {
    return { emotion: userEmo.emotion === 'happy' ? 'happy' : 'empathetic', intensity: userEmo.intensity * 0.6 }
  }

  const merges = EMPATHETIC_MERGE[userEmo.emotion]
  if (merges && merges[responseEmo]) {
    return { emotion: merges[responseEmo], intensity: Math.max(userEmo.intensity * 0.5, (responseIntensity || 0.5) * 0.7) }
  }
  return { emotion: responseEmo, intensity: responseIntensity || 0.5 }
}

const LISTENING_EXPRESSIONS = {
  happy: { emotion: 'attentive', overrides: { browAngle: -2, cheekOpacity: 0.2, eyeScaleY: 1.0, mouthY: -1 } },
  excited: { emotion: 'engaged', overrides: { browAngle: -5, cheekOpacity: 0.2, eyeScaleY: 1.05, mouthY: -1 } },
  love: { emotion: 'warm', overrides: { browAngle: -3, cheekOpacity: 0.35, eyeScaleY: 0.9, mouthY: -1 } },
  sad: { emotion: 'empathetic', overrides: { browAngle: 8, cheekOpacity: 0.15, eyeScaleY: 0.95, mouthY: 2 } },
  angry: { emotion: 'calm', overrides: { browAngle: -3, cheekOpacity: 0, eyeScaleY: 0.95, mouthY: 0 } },
  fear: { emotion: 'reassuring', overrides: { browAngle: -4, cheekOpacity: 0.15, eyeScaleY: 0.95, mouthY: -1 } },
  worried: { emotion: 'attentive', overrides: { browAngle: 4, cheekOpacity: 0.1, eyeScaleY: 0.92, mouthY: 1 } },
  confused: { emotion: 'curious', overrides: { browAngle: -5, cheekOpacity: 0, eyeScaleY: 1.1, mouthY: -1 } },
  frustrated: { emotion: 'patient', overrides: { browAngle: 2, cheekOpacity: 0, eyeScaleY: 0.9, mouthY: 1 } },
  surprised: { emotion: 'curious', overrides: { browAngle: -6, cheekOpacity: 0, eyeScaleY: 1.15, mouthY: -2 } },
  shy: { emotion: 'encouraging', overrides: { browAngle: -2, cheekOpacity: 0.15, mouthY: -1 } },
  hesitation: { emotion: 'patient', overrides: { browAngle: 2, cheekOpacity: 0, eyeScaleY: 0.9, mouthY: 0 } },
  thinking: { emotion: 'attentive', overrides: { browAngle: 5, cheekOpacity: 0, eyeScaleY: 0.85, mouthY: 1 } },
  neutral: { emotion: 'attentive', overrides: { browAngle: -2, cheekOpacity: 0, eyeScaleY: 1.02, mouthY: 0 } },
  love: { emotion: 'warm', overrides: { browAngle: -3, cheekOpacity: 0.35, eyeScaleY: 0.9, mouthY: -1 } },
}

export function getListeningExpression(userEmo) {
  if (!userEmo || !userEmo.emotion || userEmo.emotion === 'neutral') {
    return LISTENING_EXPRESSIONS.neutral
  }
  return LISTENING_EXPRESSIONS[userEmo.emotion] || LISTENING_EXPRESSIONS.neutral
}

export function detectSentiment(text) {
  const result = detectEmotion(text)
  return result.emotion
}

export function getSentimentEmoji(sentiment) {
  return EMOJIS[sentiment] ?? EMOJIS.neutral
}

export function getSentimentLabel(text) {
  const result = detectEmotion(text)
  return `${result.emotion} ${getSentimentEmoji(result.emotion)}`
}
