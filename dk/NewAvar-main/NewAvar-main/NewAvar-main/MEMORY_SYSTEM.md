# VOAV Conversational Memory System

A production-ready memory architecture enabling natural 5-15+ minute conversations where the AI remembers user preferences, ongoing topics, projects, and previous messages.

## Architecture Overview

### Memory Layers

1. **Working Memory** - Last 30 messages (15 user + 15 assistant exchanges)
2. **Summary Memory** - Condensed conversation summary updated every 10 exchanges
3. **Long-Term Memory** - Durable user facts stored in MongoDB
4. **Topic Memory** - Active conversation topics tracked and updated automatically
5. **Emotion Memory** - Conversation mood tracking for avatar emotion

### MongoDB Collections

#### users_memory
```javascript
{
  userId: ObjectId,
  profile: { name, preferredName, age, location, occupation, bio, language, timezone },
  preferences: [{ category, key, value, confidence, lastUpdated, source }],
  interests: [{ name, category, level, confidence, firstMentioned, lastMentioned, mentionCount }],
  projects: [{ name, description, status, progress, priority, startDate, targetDate, lastDiscussed }],
  goals: [{ description, category, status, deadline, progress, createdAt, lastUpdated }],
  relationships: [{ name, relationship, notes, firstMentioned, lastMentioned }],
  importantDates: [{ date, description, recurring, category }],
  patterns: { preferredResponseLength, humorStyle, formalityLevel, emotionalTone },
  version: Number,
  lastInteractionAt: Date
}
```

#### chat_sessions
```javascript
{
  userId: ObjectId,
  sessionId: String,
  title: String,
  status: 'active' | 'paused' | 'ended' | 'archived',
  messages: [{ role, content, emotion, emotionIntensity, timestamp, isVoice, voiceDuration, extractedFacts }],
  summary: {
    current: String,
    previousSummaries: [{ summary, messageRange, generatedAt }],
    lastSummaryAt: Date,
    exchangeCount: Number
  },
  activeTopics: [{ name, relevance, firstIntroduced, lastMentioned, mentionCount }],
  emotionalState: {
    current: String,
    intensity: Number,
    history: [{ emotion, intensity, timestamp }],
    dominantEmotion: String,
    emotionShifts: Number
  },
  startedAt: Date,
  lastActivityAt: Date,
  expiresAt: Date (auto-expire after 30 min inactivity)
}
```

## Backend Services

### 1. Memory Service (`services/memoryService.js`)
- CRUD operations for user memory and chat sessions
- Caching layer for performance
- Automatic cleanup of expired sessions

### 2. Context Builder (`services/contextBuilder.js`)
- Assembles context before each Groq request
- Priority-based section ordering
- Token budget management (~3000 tokens)
- Sections: System Prompt → User Memory → Topics → Summary → Emotion → Recent Messages

### 3. Fact Extraction Service (`services/factExtractionService.js`)
- Pattern-based extraction for common facts (name, age, location, job, likes, goals, projects)
- LLM-based extraction for complex facts
- Automatic memory updates

### 4. Summary Generator (`services/summaryGenerator.js`)
- Generates conversation summaries every 10 exchanges
- Topic extraction and tracking
- Emotion detection and state tracking
- Emotion guidance for avatar

### 5. Session Manager (`services/sessionManager.js`)
- Session lifecycle management
- 30-minute inactivity timeout
- Automatic session cleanup
- Memory context integration

### 6. Groq Service (`services/groqService.js`)
- Memory-aware chat responses
- Session management integration
- Emotion detection and guidance
- Streaming and non-streaming support

## Frontend Hooks

### useMemory
```javascript
const {
  sessionId,
  memoryContext,
  memorySummary,
  isLoading,
  refreshContext,
  refreshMemorySummary,
  getEmotionGuidance,
  getSessions,
  endSession,
  touchActivity
} = useMemory(token)
```

### useClaude (Updated)
```javascript
const {
  ask,
  askStream,
  history,
  isLoading,
  clearHistory,
  sessionId,
  emotionData,
  getEmotionGuidance,
  endSession
} = useClaude(systemPrompt, token, { useMemory: true, fullContext: true })
```

### useAvatarEmotion (Updated)
```javascript
const {
  emotion,
  isMemoryOverride,
  triggerEmotion,
  triggerMemoryEmotion,
  clearEmotion,
  clearMemoryOverride
} = useAvatarEmotion(messageContent, isSpeaking, { memoryEmotion: emotionFromMemory })
```

## API Endpoints

### Context & Memory
- `GET /api/chat/context?sessionId=` - Get current session context
- `GET /api/chat/memory` - Get user's memory summary
- `GET /api/chat/sessions?limit=` - Get user's chat sessions
- `GET /api/chat/emotion?sessionId=` - Get emotion guidance for avatar

### Chat with Memory
- `POST /api/chat` - Send message (with automatic memory integration)
- `POST /api/chat/stream` - Streaming message
- `POST /api/chat/session/end` - End session
- `GET /api/chat/session/:sessionId/stats` - Get session statistics

## Features

### Automatic Fact Extraction
- Name: "My name is John" / "Call me Sarah"
- Age: "I'm 25 years old"
- Location: "I live in New York"
- Job: "I work as a developer"
- Likes: "I like photography"
- Goals: "My goal is to learn Spanish"
- Projects: "I'm working on a new app"

### Emotion Detection
- Analyzes each user message for emotional tone
- Maps to avatar emotions: happy, excited, focused, confused, frustrated, sad, angry, surprised, calm, neutral
- Emotion intensity calculation
- Dominant emotion tracking over session

### Topic Tracking
- Automatically extracts main topics from conversation
- Relevance scoring
- Mention counting
- Top 10 active topics maintained per session

### Session Management
- 30-minute inactivity timeout
- Automatic cleanup of expired sessions
- Session persistence across page reloads
- Session history available

### Token Optimization
- Context builder limits to ~3000 tokens
- Priority-based section inclusion
- Working memory: last 15 exchanges
- Summary condensation every 10 exchanges
- Long-term memory: key facts only

## Usage Example

```javascript
// In ChatPage.jsx
import useClaude from '../hooks/useClaude'
import useAvatarEmotion from '../hooks/useAvatarEmotion'

function ChatPage() {
  const { token, user } = useAuth()
  const { ask, emotionData, sessionId } = useClaude(SYSTEM_PROMPT, token)
  const { emotion, triggerMemoryEmotion } = useAvatarEmotion('', false, {
    memoryEmotion: emotionData.emotion
  })

  const handleSend = async (text) => {
    // Send message with automatic memory integration
    const result = await ask(text)

    // Avatar emotion automatically updates based on:
    // 1. Memory system emotion detection
    // 2. AI response emotion tags
    // 3. Local sentiment analysis

    console.log('Session:', result.sessionId)
    console.log('Emotion:', result.emotion)
  }
}
```

## Environment Variables

```bash
# Required
GROQ_API_KEY=your_groq_api_key
MONGODB_URI=your_mongodb_atlas_uri

# Optional
SESSION_TIMEOUT=1800000  # 30 minutes in ms
MAX_CONTEXT_TOKENS=3000
SUMMARY_INTERVAL=10
```

## Installation

1. Install dependencies:
```bash
cd backend
npm install mongoose uuid
```

2. The memory system auto-initializes on server start

3. No migration needed - new collections created automatically

## Performance Considerations

- 5-minute memory cache TTL
- Automatic session cleanup
- Indexed MongoDB queries
- Context truncation when token limit reached
- Lazy loading of memory summary

## Scalability

- Stateless session management (database-backed)
- Horizontal scaling ready
- MongoDB Atlas for production
- Optional Redis for distributed caching
