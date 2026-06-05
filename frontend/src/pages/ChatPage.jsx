import React, { useReducer, useEffect, useCallback, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import avatarReducer, { initialState } from '../state/avatarReducer'
import useClaude from '../hooks/useClaude'
import useSpeech from '../hooks/useSpeech'
import useAvatarBlink from '../hooks/useAvatarBlink'
import useAvatarEmotion from '../hooks/useAvatarEmotion'
import useEmotion from '../hooks/useEmotion'
import detectSentiment, { getSentimentLabel } from '../utils/sentiment'
import { getShortReaction } from '../utils/speechBubbleReactions'
import { getEmotionAnimation } from '../utils/emotionAnimationConfig'
import { useAvatarStore } from '../store/avatarStore'
import { Avatar } from '../components/avatar'
import AvatarSVG from '../components/AvatarSVG'
import CatAvatar from '../components/CatAvatar'
import SpongeAvatar from '../components/SpongeAvatar'
import ChibiAvatar from '../components/ChibiAvatar'
import CustomizerPanel from '../components/CustomizerPanel'
import SpeechBubble from '../components/SpeechBubble'
import ChatHistory from '../components/ChatHistory'
import ChatInput from '../components/ChatInput'
import Sidebar from '../components/Sidebar'
import usePrescription from '../hooks/usePrescription'
import PrescriptionAnalysisLoader from '../components/prescription/PrescriptionAnalysisLoader'
import PrescriptionPreview from '../components/prescription/PrescriptionPreview'
import PrescriptionSummaryCard from '../components/prescription/PrescriptionSummaryCard'
import MedicineCard from '../components/prescription/MedicineCard'
import TreatmentTimeline from '../components/prescription/TreatmentTimeline'
import PrescriptionChatContext from '../components/prescription/PrescriptionChatContext'
import PrescriptionDetailsDrawer from '../components/prescription/PrescriptionDetailsDrawer'
import useConversations from '../hooks/useConversations'

const SYSTEM_PROMPT = "You are a friendly, expressive AI avatar assistant named Ava. Keep responses concise (2-4 sentences). Be warm, clear, and conversational. Show personality! Use varied vocabulary to express emotions naturally."

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3005'

export default function ChatPage() {
  const navigate = useNavigate()
  const { user, token, logout } = useAuth()
  const [state, dispatch] = useReducer(avatarReducer, initialState)
  const {
    conversations,
    activeId: currentChatId,
    activeConversation,
    createConversation,
    selectConversation,
    deleteConversation,
    renameConversation,
    addMessage
  } = useConversations()
  const [hasStarted, setHasStarted] = useState(false)
  const greetedRef = React.useRef(false)

  const { ask, isLoading, clearHistory, setHistory } = useClaude(SYSTEM_PROMPT, token)
  const { speak, stop, voices, selectedVoice, setVoice, isSupported } = useSpeech(dispatch, state.avatarType)
  useAvatarBlink(dispatch)
  
  // Emotion detection hook
  const { detectEmotion, emotionHistory, getStats: getEmotionStats } = useEmotion(token, API_URL)
  
  const { activePrescription, uploadState, uploadError, uploadPrescription, clearPrescription } = usePrescription()

  const lastAssistantMsg = state.messages.filter(m => m.role === 'assistant').slice(-1)[0]
  const { emotion } = useAvatarEmotion(lastAssistantMsg?.content || '', !!state.speaking)

  // Redirect if not authenticated
  useEffect(() => {
    if (!token && !user) {
      navigate('/login')
    }
  }, [token, user, navigate])

  // Load user avatar preferences
  useEffect(() => {
    if (user?.avatar) {
      dispatch({ type: 'LOAD_SAVED', payload: user.avatar })
    }
  }, [user])

  // Save appearance changes to backend
  useEffect(() => {
    const saveAvatar = async () => {
      if (!token) return

      const appearance = {
        skin: state.skin,
        hair: state.hair,
        eye: state.eye,
        lip: state.lip,
        acc: state.acc,
        hairStyle: state.hairStyle,
        theme: state.theme,
        avatarType: state.avatarType,
      }

      try {
        await fetch(`${API_URL}/api/auth/avatar`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(appearance),
        })
      } catch (error) {
        console.error('Failed to save avatar:', error)
      }
    }

    const timeoutId = setTimeout(saveAvatar, 500)
    return () => clearTimeout(timeoutId)
  }, [state.skin, state.hair, state.eye, state.lip, state.acc, state.hairStyle, state.theme, state.avatarType, token])

  // Sync voices
  useEffect(() => {
    dispatch({ type: 'SET_VOICES', payload: voices })
    dispatch({ type: 'SET_VOICE', payload: selectedVoice })
  }, [voices, selectedVoice])

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme)
  }, [state.theme])

  // Get avatar store actions and state
  const { setEmotion: setAvatarEmotion, setPrescriptionMode, setVisemeParams, setSpeaking: setAvatarSpeaking, isListening } = useAvatarStore()

  // Sync listening state to local avatar expression
  useEffect(() => {
    if (isListening) {
      dispatch({ type: 'SET_EXPR', payload: 'listening' })
      dispatch({ type: 'SET_BUBBLE', payload: '...' })
      dispatch({ type: 'SET_STATUS', payload: 'Listening...' })
    } else if (!isLoading && !state.speaking && state.expr === 'listening') {
      dispatch({ type: 'SET_EXPR', payload: 'neutral' })
      dispatch({ type: 'SET_BUBBLE', payload: '' })
      dispatch({ type: 'SET_STATUS', payload: 'Ready' })
    }
  }, [isListening, isLoading, state.speaking, state.expr])

  // Sync interpolated mouth params and speaking state from reducer to Zustand store for lip sync
  useEffect(() => {
    const isSpeaking = !!state.speaking
    setAvatarSpeaking(isSpeaking, state.interpMouthParams)
  }, [state.speaking, state.interpMouthParams, setAvatarSpeaking])

  // Handle prescription upload state changes
  useEffect(() => {
    if (uploadState === 'uploading') {
      setPrescriptionMode(true, null)
    } else if (uploadState === 'ready' && activePrescription) {
      const confidence = activePrescription.confidence || activePrescription.analysis?.confidence || 0.8
      setPrescriptionMode(true, confidence)
      // After prescription analysis, set emotion based on confidence
      setTimeout(() => {
        setPrescriptionMode(false, confidence)
        if (confidence < 0.7) {
          setAvatarEmotion('warning', 'prescription', 0.7)
        } else {
          setAvatarEmotion('happy', 'prescription', 0.8)
        }
      }, 2000)
    }
  }, [uploadState, activePrescription, setPrescriptionMode, setAvatarEmotion])

  const handleStart = useCallback(() => {
    setHasStarted(true)
    if (!isSupported || greetedRef.current) return
    greetedRef.current = true
    const GREETING = `Hi ${user?.name || 'there'}! I am Ava, your AI avatar assistant. How can I help you today?`
    dispatch({ type: 'SET_BUBBLE', payload: getShortReaction('happy') })
    dispatch({ type: 'SET_EXPR', payload: 'happy' })
    setAvatarEmotion('happy', 'ai', 0.7)
    speak(GREETING, {
      onEnd: () => {
        dispatch({ type: 'SET_EXPR', payload: 'neutral' })
        dispatch({ type: 'SET_STATUS', payload: 'Ready' })
        setAvatarEmotion('idle', 'ai', 0)
        setTimeout(() => {
          dispatch({ type: 'SET_BUBBLE', payload: getShortReaction('listening') })
        }, 2000)
      },
    })
  }, [isSupported, speak, user, setAvatarEmotion])

  const createNewChat = () => {
    createConversation()
    dispatch({ type: 'CLEAR_CHAT' })
    clearHistory()
  }

  const loadChat = (chatId) => {
    selectConversation(chatId)
  }

  const lastSyncedChatId = useRef(null);

  // Effect to sync conversation messages to avatar reducer when changing active chat
  useEffect(() => {
    if (activeConversation && lastSyncedChatId.current !== currentChatId) {
      const historicalMessages = activeConversation.messages.map(msg => ({
        ...msg,
        isHistorical: true
      }))
      dispatch({ type: 'SET_MESSAGES', payload: historicalMessages })
      setHistory(activeConversation.messages)
      lastSyncedChatId.current = currentChatId;
    }
  }, [activeConversation, currentChatId, setHistory]);

  const handleSend = useCallback(async (text) => {
    const userMsg = { role: 'user', content: text }
    dispatch({ type: 'ADD_MESSAGE', payload: userMsg })
    addMessage(userMsg)
    dispatch({ type: 'SET_LOADING', payload: true })
    dispatch({ type: 'SET_EXPR', payload: 'thinking' })
    dispatch({ type: 'SET_STATUS', payload: 'Thinking...' })
    dispatch({ type: 'SET_BUBBLE', payload: '...' })
    dispatch({ type: 'SET_ERROR', payload: null })
    setAvatarEmotion('thinking', 'ai', 0.8)

    try {
      // Detect emotion from user message (parallel execution)
      const userEmotionPromise = detectEmotion(text)
      
      const prescriptionContextStr = activePrescription ? JSON.stringify(activePrescription) : ''
      const data = await ask(text, currentChatId, prescriptionContextStr)
      const reply = data.reply
      const sentiment = data.emotion || detectSentiment(reply)
      
      // Get user emotion result
      const userEmotion = await userEmotionPromise
      console.log(`[ChatPage] User emotion: ${userEmotion.emotion} (${(userEmotion.confidence * 100).toFixed(0)}%)`)

      // Detect emotion from AI response
      const aiEmotion = await detectEmotion(reply)
      console.log(`[ChatPage] AI emotion: ${aiEmotion.emotion} (${(aiEmotion.confidence * 100).toFixed(0)}%)`)

      // Store emotion metadata with messages
      const messageWithEmotion = {
        role: 'assistant',
        content: reply,
        emotion: sentiment,
      }

      dispatch({ type: 'ADD_MESSAGE', payload: messageWithEmotion })
      addMessage(messageWithEmotion)
      
      // Generate short emotional reaction for speech bubble
      const shortReaction = getShortReaction(aiEmotion.emotion)
      dispatch({ type: 'SET_BUBBLE', payload: shortReaction })
      
      dispatch({ type: 'SET_STATUS', payload: `${getSentimentLabel(reply)} (${data.provider || 'AI'})` })
      dispatch({ type: 'SET_LOADING', payload: false })
      dispatch({ type: 'SET_EXPR', payload: aiEmotion.emotion })
      
      // Set avatar emotion with detected emotion and confidence
      setAvatarEmotion(aiEmotion.emotion, 'ai', 0.7, aiEmotion.confidence)

      if (isSupported) {
        speak(reply, {
          emotion: sentiment,
          onStart: () => {
            dispatch({ type: 'SET_SPEAKING', payload: 0.5 })
            setAvatarEmotion('speaking', 'ai', 0.6)
          },
          onEnd: () => {
            dispatch({ type: 'SET_SPEAKING', payload: 0 })
            dispatch({ type: 'SET_ANIMATED_PARAMS', payload: { interpMouthParams: null } })
            dispatch({ type: 'SET_EXPR', payload: 'neutral' })
            dispatch({ type: 'SET_STATUS', payload: 'Ready' })
            setAvatarEmotion('idle', 'ai', 0)
          },
        })
      }
    } catch (error) {
      console.error('Error sending message:', error)
      dispatch({ type: 'SET_EXPR', payload: 'sad' })
      dispatch({ type: 'SET_LOADING', payload: false })
      setAvatarEmotion('sad', 'ai', 0.8)

      let errorMessage = 'Oops, something went wrong. Please try again.'
      let statusMessage = 'Error'

      if (error.message?.includes('Rate limit') || error.message?.includes('quota') || error.message?.includes('Quota')) {
        errorMessage = "API quota exceeded. Please check your API key billing or add a new key in backend/.env"
        statusMessage = 'Quota exceeded'
      } else if (error.message?.includes('All AI providers failed')) {
        errorMessage = `All AI providers failed: ${error.message}`
        statusMessage = 'All providers failed'
      } else if (error.message?.includes('Connection') || error.name === 'TypeError') {
        errorMessage = 'Connection issue. Please check your internet and try again.'
        statusMessage = 'Connection error'
      } else {
        errorMessage = `Error: ${error.message}`
      }

      // Show short reaction for error, full message in status bar
      dispatch({ type: 'SET_BUBBLE', payload: getShortReaction('sad') })
      dispatch({ type: 'SET_STATUS', payload: statusMessage })
      dispatch({ type: 'SET_ERROR', payload: true })

      setTimeout(() => {
        dispatch({ type: 'SET_EXPR', payload: 'neutral' })
        dispatch({ type: 'SET_STATUS', payload: 'Ready' })
        dispatch({ type: 'SET_ERROR', payload: null })
        setAvatarEmotion('idle', 'ai', 0)
      }, 2000)
    }
  }, [ask, speak, isSupported, currentChatId, activePrescription, setAvatarEmotion])

  const avatarProps = {
    skin: state.skin,
    skinShade: state.skinShade,
    hair: state.hair,
    eye: state.eye,
    lip: state.lip,
    acc: state.acc,
    hairStyle: state.hairStyle,
    expr: state.expr,
    blinking: state.blinking,
    speaking: state.speaking,
  }

  return (
    <div className="chat-page">
      <Sidebar
        currentChatId={currentChatId}
        conversations={conversations}
        onChatSelect={loadChat}
        onNewChat={createNewChat}
        onDeleteChat={deleteConversation}
        onRenameChat={renameConversation}
      />

      <main className="chat-main">
        {/* Welcome overlay */}
        {!hasStarted && (
          <div className="welcome-overlay" onClick={handleStart}>
            <div className="welcome-content">
              <div className="welcome-avatar">
                {state.avatarType === 'cat' ? (
                  <CatAvatar speaking={false} expr="neutral" blinking={state.blinking} />
                ) : state.avatarType === 'spongebob' ? (
                  <SpongeAvatar speaking={false} />
                ) : state.avatarType === 'chibi' ? (
                  <ChibiAvatar speaking={false} expr="neutral" blinking={false} />
                ) : (
                  <AvatarSVG {...avatarProps} />
                )}
              </div>
              <h1>Welcome back, {user?.name || 'friend'}! 👋</h1>
              <p>Meet Ava, your AI avatar assistant</p>
              <div className="welcome-btn">
                ▶ Click anywhere to start
              </div>
            </div>
          </div>
        )}

        {state.isCustomizing ? (
          <CustomizerView
            state={state}
            dispatch={dispatch}
            avatarProps={avatarProps}
            speak={speak}
            stop={stop}
          />
        ) : (
          <ChatView
            state={state}
            dispatch={dispatch}
            avatarProps={avatarProps}
            onSend={handleSend}
            isLoading={isLoading}
            activePrescription={activePrescription}
            uploadState={uploadState}
            clearPrescription={clearPrescription}
            uploadPrescription={uploadPrescription}
            heldEmotion={emotion}
          />
        )}
      </main>

      <style>{`
        :root {
          --ink: #1a1a1a;
          --paper: #faf8f5;
          --sketch-font: 'Inter', sans-serif;
          --body-font: 'Inter', sans-serif;
          --rough-border: 1px solid #eaeaea;
        }

        .chat-page {
          display: flex;
          height: 100vh;
          overflow: hidden;
          background: #faf8f5;
          font-family: 'Inter', sans-serif;
        }

        .chat-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          position: relative;
          background: #faf8f5;
        }

        .welcome-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: #faf8f5;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          animation: fadeIn 0.5s ease-out;
          padding: 20px;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .welcome-content {
          text-align: center;
          color: #1a1a1a;
          max-width: 480px;
          width: 100%;
          padding: 48px 32px;
          background: white;
          border: 1px solid #ebebeb;
          border-radius: 24px;
          box-shadow: 0 8px 40px rgba(0,0,0,0.06);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0;
        }

        .welcome-avatar {
          transform: scale(2.5);
          margin-bottom: 32px;
          display: flex;
          justify-content: center;
          align-items: center;
          height: auto;
        }

        .welcome-content h1 {
          font-family: 'Inter', sans-serif;
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }

        .welcome-content p {
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          color: #666;
          margin-bottom: 28px;
        }

        .welcome-btn {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 12px 28px;
          background: #1a1a1a;
          color: #fff;
          border-radius: 9999px;
          font-family: 'Inter', sans-serif;
          font-weight: 500;
          font-size: 15px;
          transition: all 0.2s;
        }

        .welcome-overlay:hover .welcome-btn {
          background: #333;
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
        }

        @media (max-width: 640px) {
          .welcome-content {
            max-width: 90vw;
            padding: 36px 24px;
            border-radius: 20px;
          }

          .welcome-avatar {
            transform: scale(2.0);
            margin-bottom: 24px;
          }

          .welcome-content h1 {
            font-size: 24px;
            margin-bottom: 6px;
          }

          .welcome-content p {
            font-size: 13px;
            margin-bottom: 20px;
          }

          .welcome-btn {
            padding: 10px 24px;
            font-size: 14px;
          }
        }

        @media (max-width: 480px) {
          .welcome-content {
            max-width: 95vw;
            padding: 28px 20px;
          }

          .welcome-avatar {
            transform: scale(1.8);
            margin-bottom: 16px;
          }

          .welcome-content h1 {
            font-size: 20px;
            margin-bottom: 4px;
          }

          .welcome-content p {
            font-size: 12px;
            margin-bottom: 16px;
          }

          .welcome-btn {
            padding: 9px 20px;
            font-size: 13px;
          }
        }
      `}</style>
    </div>
  )
}

// Character intro lines & voice settings for the selection screen
const CHARACTER_INTROS = {
  cat:       { text: "Meow! Hi there! I'm your cat companion, purr-fectly ready to chat!",  avatarType: 'cat' },
  spongebob: { text: "Hi hi hi! I'm SpongeBob SquarePants! Are you ready, kids?",            avatarType: 'spongebob' },
  chibi:     { text: "Hiii! I'm Chibi! So nice to meet you! Tee-hee!",                       avatarType: 'chibi' },
  human:     { text: "Hello there! I'm your human avatar, ready to assist you!",             avatarType: 'human' },
}

function CustomizerView({ state, dispatch, avatarProps, speak, stop }) {
  // Skip intro on the very first render (only play when user actively slides)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    // Stop any current speech, then speak the character intro
    if (stop) stop()
    const intro = CHARACTER_INTROS[state.avatarType]
    if (intro && speak) {
      // Small delay so the slide animation plays first
      const timer = setTimeout(() => {
        speak(intro.text, { avatarType: intro.avatarType })
      }, 400)
      return () => clearTimeout(timer)
    }
  }, [state.avatarType]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="customizer-view">
      <div className="customizer-content">
        {/* Avatar Stage */}
        <div className="avatar-stage">
          <div className="stage-glow-bg" />

          {/* Single avatar — outer div scales, inner div animates (no conflict) */}
          <div className={`char-scale char-scale--${state.avatarType}`}>
            <div key={state.avatarType} className="avatar-slide-in">
              {state.avatarType === 'cat' ? (
                <CatAvatar 
                  speaking={state.speaking} 
                  expr={state.expr} 
                  blinking={state.blinking} 
                  furColor={state.catFur} 
                  eyeColor={state.catEyes} 
                />
              ) : state.avatarType === 'spongebob' ? (
                <SpongeAvatar 
                  speaking={state.speaking} 
                  expr={state.expr} 
                  bodyColor={state.spongeBody} 
                  pantsColor={state.spongePants} 
                />
              ) : state.avatarType === 'chibi' ? (
                <ChibiAvatar 
                  speaking={state.speaking} 
                  expr={state.expr} 
                  blinking={state.blinking} 
                  skinColor={state.chibiSkin} 
                  hairColor={state.chibiHair} 
                  eyeColor={state.chibiEyes} 
                />
              ) : (
                <AvatarSVG {...avatarProps} />
              )}
            </div>
          </div>

          <div className="avatar-pedestal" />
          <p className="avatar-label">{state.avatarType.toUpperCase()}</p>
          <p className="avatar-hint">Use arrows to switch characters</p>

          <button 
            className="nav-arrow left" 
            onClick={() => {
              const types = ['human', 'cat', 'spongebob', 'chibi']
              const idx = types.indexOf(state.avatarType)
              dispatch({ type: 'SET_AVATAR_TYPE', payload: types[(idx - 1 + types.length) % types.length] })
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>

          <button 
            className="nav-arrow right" 
            onClick={() => {
              const types = ['human', 'cat', 'spongebob', 'chibi']
              const idx = types.indexOf(state.avatarType)
              dispatch({ type: 'SET_AVATAR_TYPE', payload: types[(idx + 1) % types.length] })
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>

        {/* Customizer Panel */}
        <CustomizerPanel state={state} dispatch={dispatch} />

        {/* Done Button */}
        <button
          onClick={() => dispatch({ type: 'TOGGLE_CUSTOMIZE', payload: false })}
          className="done-btn"
        >
          ✓ Done
        </button>
      </div>

      <style>{`
        .customizer-view {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px;
          gap: 60px;
          background: var(--bg-primary);
          background-image:
            radial-gradient(circle at 30% 40%, rgba(59, 130, 246, 0.12) 0%, transparent 40%),
            radial-gradient(circle at 70% 60%, rgba(59, 130, 246, 0.08) 0%, transparent 40%);
          overflow: auto;
        }

        .customizer-content {
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: center;
          gap: 60px;
          width: 100%;
          max-width: 1200px;
        }

        .avatar-stage {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
          height: 100%;
          min-height: 500px;
          padding-bottom: 80px;
          overflow: visible;
        }

        .stage-glow-bg {
          position: absolute;
          width: 350px;
          height: 350px;
          background: radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 70%);
          border-radius: 50%;
          pointer-events: none;
          z-index: 0;
        }

        /* Avatar slides in from right on forward, from left on backward */
        .avatar-slide-in {
          position: relative;
          z-index: 5;
          animation: slideInRight 0.45s cubic-bezier(0.25, 1, 0.5, 1) both;
        }

        /* Per-character scaling */
        .char-scale--human     { transform: scale(2.0); }
        .char-scale--cat       { transform: scale(1.5); }
        .char-scale--spongebob { transform: scale(1.4) translateY(-15px); }
        .char-scale--chibi     { transform: scale(1.8); }

        @keyframes slideInRight {
          0%   { opacity: 0; transform: translateX(80px) scale(0.85); }
          100% { opacity: 1; transform: translateX(0)   scale(1); }
        }

        /* Per-character scaling (repeated for specificity after keyframe) */
        .customizer-panel {
          position: fixed;
          inset: 0;
          display: flex;
          background: #faf8f5;
          z-index: 1000;
          padding: 24px;
          gap: 24px;
          overflow: hidden;
          animation: slideIn 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .customizer-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .nav-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: white;
          border: 2px solid #1a1a1a;
          color: #1a1a1a;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 100;
          transition: all 0.2s ease;
          box-shadow: 4px 4px 0px rgba(0,0,0,0.05);
        }

        .nav-arrow:hover {
          background: #1a1a1a;
          color: #fffcf5;
          transform: translateY(-50%) scale(1.1) rotate(5deg);
        }

        .nav-arrow.left  { left: 32px; }
        .nav-arrow.right { right: 32px; }

        .carousel-window {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .carousel-track {
          display: flex;
          width: 400%;
          height: 100%;
          transition: transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
          align-items: center;
        }

        .carousel-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
          transition: all 0.6s ease;
          opacity: 0.1;
          transform: scale(0.6);
        }

        .carousel-item.active {
          opacity: 1;
          transform: scale(1);
        }

        .avatar-container {
          position: relative;
          z-index: 5;
          width: 200px;
          height: 240px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .carousel-item:nth-child(1) .avatar-container { transform: scale(2.2); }
        .carousel-item:nth-child(2) .avatar-container { transform: scale(2.2); }
        .carousel-item:nth-child(3) .avatar-container { transform: scale(1.6) translateY(-20px); }
        .carousel-item:nth-child(4) .avatar-container { transform: scale(2.2); }

        .pedestal-glow {
          position: absolute;
          width: 300px;
          height: 80px;
          background: radial-gradient(ellipse, rgba(0,0,0,0.05) 0%, transparent 70%);
          z-index: 0;
          bottom: 25%;
          left: 50%;
          transform: translate(-50%, 0);
          opacity: 1;
        }

        .avatar-label {
          position: absolute;
          bottom: 12%;
          font-family: var(--sketch-font);
          font-size: 28px;
          font-weight: bold;
          letter-spacing: 0.1em;
          color: #1a1a1a;
          margin: 0;
          z-index: 10;
        }

        .avatar-hint {
          position: absolute;
          bottom: 7%;
          font-family: var(--body-font);
          font-size: 16px;
          color: #1a1a1a;
          opacity: 0.4;
          margin: 0;
          z-index: 10;
        }

        .done-btn {
          position: absolute;
          top: 32px;
          right: 32px;
          padding: 12px 32px;
          border-radius: 100px;
          background: #1a1a1a;
          color: #fffcf5;
          border: none;
          font-family: var(--sketch-font);
          font-weight: bold;
          font-size: 20px;
          cursor: pointer;
          box-shadow: 8px 8px 0px rgba(0,0,0,0.1);
          z-index: 1100;
          transition: all 0.2s ease;
        }

        .done-btn:hover {
          transform: translateY(-2px) rotate(-1deg);
          box-shadow: 10px 10px 0px rgba(0,0,0,0.15);
        }
      `}</style>
    </div>
  )
}

function ChatView({
  state,
  dispatch,
  avatarProps,
  onSend,
  isLoading,
  activePrescription,
  uploadState,
  clearPrescription,
  uploadPrescription,
  heldEmotion,
}) {
  const activeEmotion = heldEmotion || state.expr
  const [isPrescriptionOpen, setIsPrescriptionOpen] = useState(false)
  const avatarStore = useAvatarStore()

  useEffect(() => {
    if (!activePrescription) {
      setIsPrescriptionOpen(false)
      return
    }

    const desktopMatch = window.matchMedia('(min-width: 1024px)')
    setIsPrescriptionOpen(desktopMatch.matches)
  }, [activePrescription])

  const handleOpenDetails = () => setIsPrescriptionOpen(true)
  const handleCloseDetails = () => setIsPrescriptionOpen(false)
  const handleClearPrescription = () => {
    clearPrescription()
    setIsPrescriptionOpen(false)
  }

  return (
    <div className="chat-view">
      <div className="chat-layout">
        <div className="chat-panel">
          {/* Avatar Header */}
          <div className="avatar-header">
            <div
              className={`avatar-wrapper${activeEmotion && activeEmotion !== 'neutral' ? ` avatar--${activeEmotion}` : ''}`}
              onClick={() => dispatch({ type: 'TOGGLE_CUSTOMIZE', payload: true })}
            >
              {state.avatarType === 'human' ? (
                // Use the new Avatar Emotion System for human avatars
                <Avatar
                  skin={state.skin}
                  skinShade={state.skinShade}
                  hair={state.hair}
                  eye={state.eye}
                  lip={state.lip}
                  acc={state.acc}
                  hairStyle={state.hairStyle}
                  width={360}
                  height={400}
                />
              ) : state.avatarType === 'cat' ? (
                <CatAvatar speaking={state.speaking} expr={state.expr} blinking={state.blinking} />
              ) : state.avatarType === 'spongebob' ? (
                <SpongeAvatar speaking={state.speaking} expr={state.expr} />
              ) : state.avatarType === 'chibi' ? (
                <ChibiAvatar speaking={state.speaking} expr={state.expr} blinking={state.blinking} />
              ) : (
                <AvatarSVG {...avatarProps} />
              )}
              <div className="avatar-edit-badge"></div>
            </div>
            <SpeechBubble text={state.bubble} isLoading={isLoading} />
          </div>

          {/* Chat Area */}
          <div className="chat-area">
            <div className="chat-body">
              <PrescriptionChatContext 
                prescription={activePrescription} 
                onOpenDetails={handleOpenDetails}
                onClear={handleClearPrescription}
              />

              <ChatHistory messages={state.messages} />

              <PrescriptionAnalysisLoader isVisible={uploadState === 'uploading'} />
            </div>

            <ChatInput 
              onSend={onSend} 
              isLoading={isLoading} 
              isSpeaking={!!state.speaking} 
              onUploadPrescription={uploadPrescription}
            />
          </div>

          {/* Status Bar */}
          <div className="status-bar">
            <p className="status-text" style={{ color: state.error ? '#ff4444' : 'var(--text-muted)' }}>
              {state.status}
            </p>
            <p className="version">VOAV v1.0</p>
          </div>
        </div>

        {activePrescription && (
          <PrescriptionDetailsDrawer
            prescription={activePrescription}
            isOpen={isPrescriptionOpen}
            onClose={handleCloseDetails}
            onClear={handleClearPrescription}
          />
        )}
      </div>

      <style>{`
        .chat-view {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: #faf8f5;
          min-height: 0;
        }

        .chat-layout {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
          position: relative;
        }

        .chat-panel {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }

        .avatar-header {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 20px 0 8px;
          flex-shrink: 0;
        }

        .avatar-wrapper {
          position: relative;
          cursor: pointer;
          transition: transform 0.2s;
          transform: scale(0.73);
          z-index: 10;
          margin-bottom: -110px;
          margin-top: -60px;
        }

        .avatar-wrapper:hover {
          transform: scale(0.84);
        }

        .avatar-edit-badge {
          position: absolute;
          top: 4px;
          right: 4px;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #1a1a1a;
          border: 3px solid #faf8f5;
        }

        .chat-area {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 0;
          overflow: hidden;
          max-width: 860px;
          margin: 0 auto;
          width: 100%;
        }

        .chat-body {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 0;
          overflow: hidden;
        }

        .chat-history-wrapper {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 0;
          overflow: hidden;
        }

        .status-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 3px 16px 6px;
          flex-shrink: 0;
        }

        .status-text {
          font-family: 'Inter', sans-serif;
          font-size: 11px;
          margin: 0;
          color: #aaa;
        }

        .version {
          font-family: 'Inter', sans-serif;
          font-size: 10px;
          margin: 0;
          color: #ccc;
        }

        @media (min-width: 1024px) {
          .chat-layout {
            flex-direction: row;
            align-items: stretch;
          }
          .chat-panel {
            flex: 1;
            min-width: 0;
          }
        }

        @media (max-width: 768px) {
          .avatar-wrapper { transform: scale(0.4); }
          .status-bar { display: none; }
        }

        .avatar-wrapper.avatar--thinking {
          animation: speaking-bob 1.2s ease-in-out infinite;
        }

        .avatar-wrapper.avatar--excited {
          animation: speaking-bob 0.4s ease-in-out infinite;
        }

        @keyframes speaking-bob {
          0%, 100% { transform: scale(0.73) translateY(0); }
          50% { transform: scale(0.73) translateY(-8px); }
        }
      `}</style>
    </div>
  )
}
