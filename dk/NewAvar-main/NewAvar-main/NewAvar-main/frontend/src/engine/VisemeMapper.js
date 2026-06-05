const DIGRAPHS = ['th', 'sh', 'ch', 'ng', 'ph', 'wh', 'ee', 'oo', 'ah', 'ay', 'oy', 'au', 'aw', 'ou', 'ow', 'ea', 'ai', 'ie', 'ei', 'oi', 'er', 'ir', 'ur', 'ar', 'or']

const GRAPHEME_VISEME = {
  'b': 'M', 'p': 'M', 'm': 'M',
  'f': 'F', 'v': 'F',
  't': 'L', 'd': 'L', 'n': 'L', 'l': 'L',
  'k': 'A', 'g': 'A', 'c': 'A', 'q': 'A', 'x': 'L',
  's': 'E', 'z': 'E',
  'r': 'O', 'w': 'O', 'y': 'REST',
  'h': 'REST',
  'a': 'A', 'e': 'E', 'i': 'E', 'o': 'O', 'u': 'U',
  'th': 'E', 'sh': 'E', 'ch': 'E', 'ph': 'F', 'wh': 'O',
  'ng': 'A', 'ee': 'E', 'oo': 'O', 'ah': 'A', 'ay': 'A',
  'oy': 'O', 'au': 'O', 'aw': 'O', 'ou': 'O', 'ow': 'O',
  'ea': 'E', 'ai': 'A', 'ie': 'E', 'ei': 'A', 'oi': 'O',
  'er': 'E', 'ir': 'E', 'ur': 'E', 'ar': 'A', 'or': 'O',
}

const VISEME_PARAMS = {
  REST: { openAmount: 0.0, width: 1.0, height: 0.0, roundness: 0.0 },
  A: { openAmount: 0.85, width: 1.1, height: 0.9, roundness: 0.0 },
  E: { openAmount: 0.4, width: 0.8, height: 0.5, roundness: 0.0 },
  O: { openAmount: 0.5, width: 0.6, height: 0.7, roundness: 1.0 },
  U: { openAmount: 0.3, width: 0.5, height: 0.4, roundness: 0.8 },
  M: { openAmount: 0.0, width: 1.0, height: 0.0, roundness: 0.0 },
  F: { openAmount: 0.15, width: 0.9, height: 0.2, roundness: 0.0 },
  L: { openAmount: 0.35, width: 0.85, height: 0.4, roundness: 0.0 },
}

function mapTextToVisemes(text) {
  const normalized = text.toLowerCase().replace(/[^a-z\s]/g, '').trim()
  const words = normalized.split(/\s+/).filter(Boolean)
  const visemes = []

  for (const word of words) {
    const wordVisemes = []
    let i = 0
    while (i < word.length) {
      let matched = false
      for (const digraph of DIGRAPHS) {
        if (i + digraph.length <= word.length && word.substring(i, i + digraph.length) === digraph) {
          wordVisemes.push(GRAPHEME_VISEME[digraph] || 'REST')
          i += digraph.length
          matched = true
          break
        }
      }
      if (!matched) {
        wordVisemes.push(GRAPHEME_VISEME[word[i]] || 'REST')
        i++
      }
    }
    visemes.push(wordVisemes)
  }

  return visemes
}

function coalesceVisemes(visemes) {
  if (visemes.length <= 1) return visemes
  const result = [visemes[0]]
  for (let i = 1; i < visemes.length; i++) {
    if (visemes[i] !== result[result.length - 1]) {
      result.push(visemes[i])
    }
  }
  return result
}

export function buildVisemeTimeline(text) {
  const wordVisemes = mapTextToVisemes(text)
  const timeline = []
  let currentMs = 0

  for (let w = 0; w < wordVisemes.length; w++) {
    const coalesced = coalesceVisemes(wordVisemes[w])
    const wordPause = w > 0 ? 50 : 0

    for (const viseme of coalesced) {
      const duration = Math.max(50, 55 + Math.random() * 20)
      timeline.push({ viseme, startMs: currentMs + wordPause, durationMs: duration })
      currentMs += duration
    }

    if (wordPause > 0) {
      timeline.push({ viseme: 'REST', startMs: currentMs - wordPause, durationMs: wordPause })
    }
  }

  timeline.push({ viseme: 'REST', startMs: currentMs, durationMs: 100 })
  return { timeline, totalDuration: currentMs + 100 }
}

export function getVisemeAtTime(timeline, timeMs) {
  if (!timeline || timeline.length === 0) return { viseme: 'REST', progress: 0 }

  let current = timeline[0]
  for (let i = timeline.length - 1; i >= 0; i--) {
    if (timeMs >= timeline[i].startMs) {
      current = timeline[i]
      break
    }
  }

  const elapsed = timeMs - current.startMs
  const progress = Math.min(elapsed / current.durationMs, 1)
  return { viseme: current.viseme, progress, frame: current }
}

export function getVisemeParams(viseme) {
  return VISEME_PARAMS[viseme] || VISEME_PARAMS.REST
}

export { VISEME_PARAMS }
