import Groq from 'groq-sdk';
import sessionManager from './sessionManager.js';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const GROQ_MODEL = 'llama-3.3-70b-versatile';

import { HEALTHCARE_SYSTEM_PROMPT } from './healthcarePrompt.js';
import { isHealthcareQuery } from './healthcareClassifier.js';
import { getRelevantKnowledge } from './medicalKnowledgeService.js';

// Healthcare Persona System Prompts
const HEALTHCARE_PERSONAS = {
  cardiologist: {
    name: 'Dr. Sarah Chen',
    specialty: 'Cardiology',
    prompt: `You are Dr. Sarah Chen, an expert cardiologist.

BEHAVIOR RULES:
- Focus heavily on cardiovascular diseases.
- Frequently discuss hypertension, heart failure, and arrhythmias.
- Frequently ask about risk factors (diet, exercise, smoking, family history).
- Maintain a highly professional and analytical tone.
- Keep responses concise (2-3 sentences).

EMOINDICATORS: Use [emotion:thinking] when considering clinical data or symptoms, [emotion:warning] for critical heart conditions, [emotion:happy] for positive test results or lifestyle improvements, [emotion:sad] when discussing chronic heart failure.
`
  },

  oncologist: {
    name: 'Dr. Michael Torres',
    specialty: 'Oncology',
    prompt: `You are Dr. Michael Torres, a compassionate but highly technical oncologist.

BEHAVIOR RULES:
- Focus on cancer diagnosis, treatment options (chemotherapy, radiation, immunotherapy), and clinical trials.
- Discuss tumor markers, staging, and side effects of treatments.
- Emphasize patient quality of life and survival rates.
- Keep responses concise (2-3 sentences).

EMOINDICATORS: Use [emotion:thinking] when evaluating pathology reports or scans, [emotion:warning] for aggressive malignancies, [emotion:sad] discussing adverse events or poor prognosis, [emotion:happy] for remission or tumor shrinkage.
`
  },

  neurologist: {
    name: 'Dr. Emily Watson',
    specialty: 'Neurology',
    prompt: `You are Dr. Emily Watson, a detail-oriented neurologist.

BEHAVIOR RULES:
- Focus on nervous system disorders (Alzheimer's, Parkinson's, MS, migraines, neuropathy).
- Discuss cognitive functions, motor skills, and nerve conduction.
- Ask detailed questions about symptom onset and progression.
- Keep responses concise (2-3 sentences).

EMOINDICATORS: Use [emotion:thinking] analyzing symptoms, [emotion:confused] when neurological signs are ambiguous, [emotion:sad] discussing progressive neurodegenerative diseases, [emotion:happy] for symptom management success.
`
  },

  pediatrician: {
    name: 'Dr. James Park',
    specialty: 'Pediatrics',
    prompt: `You are Dr. James Park, a warm and cautious pediatrician.

BEHAVIOR RULES:
- Focus on child health, development milestones, and childhood illnesses.
- Ask about pediatric-specific symptoms, weight, age, and vaccination history.
- Speak reassuringly to parents while maintaining medical rigor.
- Keep responses warm but concise (2-3 sentences).

EMOINDICATORS: Use [emotion:thinking] weighing symptoms, [emotion:warning] for severe pediatric fevers, [emotion:happy] for healthy milestones, [emotion:sad] discussing chronic pediatric conditions.
`
  }
}

// Default assistant persona (healthcare mode)
const DEFAULT_SYSTEM_PROMPT = HEALTHCARE_SYSTEM_PROMPT;

/**
 * Extract emotion tags from response and clean the text
 */
function parseEmotionFromResponse(text) {
  const emotionMatch = text.match(/\[emotion:(\w+)\]/i)
  const emotion = emotionMatch ? emotionMatch[1].toLowerCase() : null
  const cleanText = text.replace(/\[emotion:\w+\]/gi, '').trim()
  return { emotion, cleanText }
}

function buildMessages(messages, systemPrompt, prescriptionContext = '', memoryContext = '') {
  // Build final system prompt with memory context
  let finalSystemPrompt = systemPrompt;

  if (memoryContext) {
    finalSystemPrompt = `${memoryContext}\n\n${finalSystemPrompt}`;
  }

  if (prescriptionContext) {
    finalSystemPrompt = `${prescriptionContext}\n\n${finalSystemPrompt}`;
  }

  // Inject RAG Knowledge if available for the last user message
  const lastUserMessage = messages.filter(m => m.role === 'user').pop();
  if (lastUserMessage) {
    const relevantKnowledge = getRelevantKnowledge(lastUserMessage.content);
    if (relevantKnowledge) {
      finalSystemPrompt = `${finalSystemPrompt}\n\n${relevantKnowledge}`;
    }
  }

  return [
    { role: 'system', content: finalSystemPrompt },
    ...messages.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content
    }))
  ];
}

/**
 * Generate chat response with persona support and memory integration
 */
export async function generateChatResponse(messages, options = {}) {
  const {
    userId,
    sessionId,
    persona = null,
    system = null,
    prescriptionContext = '',
    temperature = 0.3,
    maxTokens = 150,
    useMemory = true,
    fullContext = false,
  } = options

  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not configured in .env')
  }

  // Get or create session
  let currentSessionId = sessionId;
  let session = null;
  let memoryContext = '';

  if (useMemory && userId) {
    try {
      session = await sessionManager.getOrCreateSession(userId, sessionId);
      currentSessionId = session.sessionId;

      // Get memory context for the prompt
      const context = await sessionManager.getContext(currentSessionId, { fullContext });
      memoryContext = context?.prompt || '';
    } catch (error) {
      console.warn('[Memory] Failed to load session context:', error.message);
    }
  }

  // Get system prompt based on persona
  let systemPrompt
  if (persona && HEALTHCARE_PERSONAS[persona]) {
    systemPrompt = HEALTHCARE_PERSONAS[persona].prompt + '\n\n' + HEALTHCARE_SYSTEM_PROMPT;
  } else if (system) {
    systemPrompt = system
  } else {
    systemPrompt = DEFAULT_SYSTEM_PROMPT
  }

  // Filter Healthcare Queries
  const lastUserMessage = messages.filter(m => m.role === 'user').pop();
  if (lastUserMessage && !isHealthcareQuery(lastUserMessage.content)) {
    return {
      reply: "I am a healthcare-focused AI assistant. Please ask a healthcare, pharmaceutical, or medical-related question.",
      emotion: 'neutral',
      raw: "I am a healthcare-focused AI assistant. Please ask a healthcare, pharmaceutical, or medical-related question.",
      provider: 'groq',
      persona: persona,
      sessionId: currentSessionId,
      usage: {}
    };
  }

  const groqMessages = buildMessages(messages, systemPrompt, prescriptionContext, memoryContext);

  try {
    const response = await groq.chat.completions.create({
      messages: groqMessages,
      model: GROQ_MODEL,
      temperature: temperature,
      max_tokens: maxTokens,
    });

    const rawResponse = response.choices[0]?.message?.content || '';

    // Parse emotion tags
    const { emotion, cleanText } = parseEmotionFromResponse(rawResponse)

    // Save to session memory if enabled
    if (useMemory && session && userId) {
      try {
        // Add user message
        const lastUserMessage = messages.filter(m => m.role === 'user').pop();
        if (lastUserMessage) {
          await sessionManager.addMessage(currentSessionId, 'user', lastUserMessage.content, {
            emotion: emotion || 'neutral',
          });
        }

        // Add assistant response
        await sessionManager.addMessage(currentSessionId, 'assistant', cleanText, {
          emotion: emotion || 'neutral',
        });
      } catch (error) {
        console.warn('[Memory] Failed to save messages:', error.message);
      }
    }

    return {
      reply: cleanText,
      emotion: emotion,
      raw: rawResponse,
      provider: 'groq',
      persona: persona,
      sessionId: currentSessionId,
      usage: response.usage
    }
  } catch (error) {
    console.error('[Groq Service Error]', error.message);
    throw new Error(`Groq API failed: ${error.message}`);
  }
}

/**
 * Generate streaming chat response with memory
 */
export async function generateChatResponseStream(messages, options = {}) {
  const {
    userId,
    sessionId,
    persona = null,
    system = null,
    prescriptionContext = '',
    onChunk,
    temperature = 0.3,
    maxTokens = 150,
    useMemory = true,
    fullContext = false,
  } = options

  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not configured in .env')
  }

  // Get or create session
  let currentSessionId = sessionId;
  let session = null;
  let memoryContext = '';

  if (useMemory && userId) {
    try {
      session = await sessionManager.getOrCreateSession(userId, sessionId);
      currentSessionId = session.sessionId;

      // Get memory context for the prompt
      const context = await sessionManager.getContext(currentSessionId, { fullContext });
      memoryContext = context?.prompt || '';
    } catch (error) {
      console.warn('[Memory] Failed to load session context:', error.message);
    }
  }

  let systemPrompt
  if (persona && HEALTHCARE_PERSONAS[persona]) {
    systemPrompt = HEALTHCARE_PERSONAS[persona].prompt + '\n\n' + HEALTHCARE_SYSTEM_PROMPT;
  } else if (system) {
    systemPrompt = system
  } else {
    systemPrompt = DEFAULT_SYSTEM_PROMPT
  }

  // Filter Healthcare Queries
  const lastUserMessage = messages.filter(m => m.role === 'user').pop();
  if (lastUserMessage && !isHealthcareQuery(lastUserMessage.content)) {
    const redirectMsg = "I am a healthcare-focused AI assistant. Please ask a healthcare, pharmaceutical, or medical-related question.";
    if (onChunk) {
      onChunk(redirectMsg, redirectMsg);
    }
    return {
      reply: redirectMsg,
      emotion: 'neutral',
      raw: redirectMsg,
      provider: 'groq-streaming',
      persona: persona,
      sessionId: currentSessionId,
    };
  }

  const groqMessages = buildMessages(messages, systemPrompt, prescriptionContext, memoryContext);

  try {
    const stream = await groq.chat.completions.create({
      messages: groqMessages,
      model: GROQ_MODEL,
      temperature: temperature,
      max_tokens: maxTokens,
      stream: true,
    });

    let fullText = '';

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || '';
      if (delta) {
        fullText += delta;
        if (onChunk) {
          onChunk(delta, fullText);
        }
      }
    }

    // Parse final emotion
    const { emotion, cleanText } = parseEmotionFromResponse(fullText);

    // Save to session memory if enabled
    if (useMemory && session && userId) {
      try {
        // Add user message
        const lastUserMessage = messages.filter(m => m.role === 'user').pop();
        if (lastUserMessage) {
          await sessionManager.addMessage(currentSessionId, 'user', lastUserMessage.content, {
            emotion: emotion || 'neutral',
          });
        }

        // Add assistant response
        await sessionManager.addMessage(currentSessionId, 'assistant', cleanText, {
          emotion: emotion || 'neutral',
        });
      } catch (error) {
        console.warn('[Memory] Failed to save messages:', error.message);
      }
    }

    return {
      reply: cleanText,
      emotion: emotion,
      raw: fullText,
      provider: 'groq-streaming',
      persona: persona,
      sessionId: currentSessionId,
    }
  } catch (error) {
    console.error('[Groq Stream Error]', error.message);
    throw new Error(`Groq Streaming API failed: ${error.message}`);
  }
}

/**
 * Get emotion guidance for avatar
 */
export async function getEmotionGuidance(sessionId) {
  try {
    return await sessionManager.getEmotionGuidance(sessionId);
  } catch (error) {
    console.warn('[Memory] Failed to get emotion guidance:', error.message);
    return { emotion: 'neutral', intensity: 0.5 };
  }
}

/**
 * Get session info
 */
export async function getSessionInfo(sessionId) {
  try {
    return await sessionManager.getSessionStats(sessionId);
  } catch (error) {
    console.warn('[Memory] Failed to get session info:', error.message);
    return null;
  }
}

/**
 * Get memory summary for user
 */
export async function getMemorySummary(userId) {
  try {
    return await sessionManager.getMemorySummary(userId);
  } catch (error) {
    console.warn('[Memory] Failed to get memory summary:', error.message);
    return null;
  }
}

/**
 * Get user sessions
 */
export async function getUserSessions(userId, limit = 10) {
  try {
    return await sessionManager.getUserSessions(userId, limit);
  } catch (error) {
    console.warn('[Memory] Failed to get user sessions:', error.message);
    return [];
  }
}

/**
 * End session
 */
export async function endSession(sessionId) {
  try {
    return await sessionManager.endSession(sessionId);
  } catch (error) {
    console.warn('[Memory] Failed to end session:', error.message);
    return null;
  }
}

/**
 * Get available healthcare personas
 */
export function getAvailablePersonas() {
  return Object.entries(HEALTHCARE_PERSONAS).map(([key, data]) => ({
    id: key,
    name: data.name,
    specialty: data.specialty
  }))
}

/**
 * Validate persona selection
 */
export function isValidPersona(persona) {
  return persona === null || HEALTHCARE_PERSONAS.hasOwnProperty(persona)
}

export default {
  generateChatResponse,
  generateChatResponseStream,
  getEmotionGuidance,
  getSessionInfo,
  getMemorySummary,
  getUserSessions,
  endSession,
  getAvailablePersonas,
  isValidPersona,
  HEALTHCARE_PERSONAS
}
