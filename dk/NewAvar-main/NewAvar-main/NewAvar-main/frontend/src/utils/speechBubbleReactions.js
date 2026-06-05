/**
 * Generate short emotional reactions for the speech bubble
 * Based on emotion detected by the backend
 */

const EMOTION_REACTIONS = {
  // Positive emotions
  happy: ['Nice! 😊', 'Oh, lovely!', 'How nice! ✨', 'Delightful!', 'Aww, sweet!'],
  excited: ['Oh wow! 🤩', 'Amazing!', 'So cool!', 'Yay!', 'Brilliant!'],
  love: ['Aww! 💕', 'So sweet!', 'Beautiful!', 'Lovely!', 'Adorable!'],
  
  // Neutral/Processing
  neutral: ['Mmm...', 'Interesting...', 'I see...', 'Okay...', 'Then...'],
  thinking: ['Thinking...', 'Let me see...', 'Hmm...', 'One sec...', 'Processing...'],
  listening: ['I hear you...', 'Go on...', 'Tell me more...', 'Okay, go...', 'Yeah...'],
  
  // Uncertain
  confused: ['Wait, what?', 'Eh?', 'Huh? 🤔', 'Come again?', 'Say what?'],
  hesitation: ['Um... maybe?', 'I think...', 'Well...', 'Sort of...', 'Perhaps...'],
  warning: ['Be careful!', 'Watch out!', 'Careful now...', 'Whoa!', 'Hold on!'],
  
  // Negative
  sad: ['Aww... 😔', 'So sad...', 'Oh no...', 'Poor thing...', 'I feel you...'],
  angry: ['Whoa!', 'Seriously?!', 'Not cool!', 'Come on!', 'Yikes!'],
  worried: ['Oh dear...', 'That worries me...', 'Hmm, concerned...', 'Yikes...', 'Uh oh...'],
  
  // Speaking/Response
  speaking: ['Right...', 'So...', 'Basically...', 'Look...', 'Here we go...'],
  
  // Default
  idle: ['Hi there!', 'Howdy!', 'Hey! 👋', 'Yo!', 'What\'s up?'],
}

/**
 * Get a short reaction based on emotion
 * @param {string} emotion - The emotion from backend
 * @param {number} seed - Optional seed for consistent randomization
 * @returns {string} A short emotional reaction
 */
export function getShortReaction(emotion = 'neutral', seed = 0) {
  const reactions = EMOTION_REACTIONS[emotion] || EMOTION_REACTIONS.neutral
  
  // Use seed to pick consistent reaction (if provided), otherwise random
  const index = seed > 0 ? seed % reactions.length : Math.floor(Math.random() * reactions.length)
  return reactions[index]
}

/**
 * Generate reaction based on response length
 * Shorter responses get shorter reactions, longer ones get processing indicators
 * @param {string} fullResponse - The full response text
 * @param {string} emotion - The detected emotion
 * @returns {string} A contextual short reaction
 */
export function generateContextualReaction(fullResponse, emotion = 'neutral') {
  const wordCount = fullResponse?.split(' ').length || 0
  
  // Very short response -> minimal reaction
  if (wordCount < 10) {
    return getShortReaction('listening')
  }
  
  // Medium response -> emotion-based reaction
  if (wordCount < 30) {
    return getShortReaction(emotion)
  }
  
  // Long response -> indicate processing/speaking
  return getShortReaction('speaking')
}

/**
 * Get all available reactions for an emotion
 * @param {string} emotion - The emotion
 * @returns {string[]} Array of possible reactions
 */
export function getReactionsForEmotion(emotion = 'neutral') {
  return EMOTION_REACTIONS[emotion] || EMOTION_REACTIONS.neutral
}

export default {
  getShortReaction,
  generateContextualReaction,
  getReactionsForEmotion,
}
