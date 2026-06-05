import React, { useState, useEffect } from 'react'
import useSpeechRecognition from '../hooks/useSpeechRecognition'
import { useAvatarStore } from '../store/avatarStore'
import PrescriptionUploadButton from './prescription/PrescriptionUploadButton'

export default function ChatInput({ onSend, onTextChange, isLoading, isSpeaking, onUploadPrescription }) {
  const [value, setValue] = useState('')
  const { isListening, transcript, isSupported, toggle, setTranscript } = useSpeechRecognition()
  const { setListening } = useAvatarStore()

  const handleSend = (textToSend = value) => {
    if (textToSend.trim() === '' || isLoading || isSpeaking) return
    onSend(textToSend.trim())
    setValue('')
    setTranscript('')
  }

  const handleTextChange = (newValue) => {
    setValue(newValue)
    if (onTextChange) onTextChange(newValue)
  }

  const handleMicClick = () => {
    if (isListening) {
      setListening(false)
      toggle()
    } else {
      setTranscript('')
      setValue('')
      setListening(true)
      toggle()
    }
  }

  const wasListeningRef = React.useRef(false)
  useEffect(() => {
    if (wasListeningRef.current && !isListening && transcript.trim() !== '') {
      handleSend(transcript)
    }
    wasListeningRef.current = isListening
  }, [isListening, transcript])

  // Sync speech recognition listening state to global avatar store
  useEffect(() => {
    setListening(isListening)
  }, [isListening, setListening])

  useEffect(() => {
    const handleSuggestedPrompt = (e) => {
      handleSend(e.detail)
    }
    window.addEventListener('send-prompt', handleSuggestedPrompt)
    return () => window.removeEventListener('send-prompt', handleSuggestedPrompt)
  }, [isLoading, isSpeaking])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !isLoading && !isSpeaking) {
      handleSend()
    }
  }

  const disabled = isLoading || isSpeaking

  return (
    <div className="ci-wrap">
      <div className="ci-bar">
        {/* Attachment */}
        <div className="ci-icon-btn ci-icon-btn--purple">
          <PrescriptionUploadButton
            onUpload={onUploadPrescription}
            disabled={disabled}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: disabled ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}
          />
        </div>

        {/* Input */}
        <input
          type="text"
          className="ci-input"
          placeholder={isListening ? 'Listening...' : 'Sketch a message...'}
          value={isListening ? transcript || value : value}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading || isListening}
        />

        {/* Microphone */}
        {isSupported && (
          <button
            onClick={handleMicClick}
            disabled={disabled}
            title={isListening ? 'Click to stop' : 'Click to speak'}
            className={`ci-icon-btn ci-icon-btn--outline ${isListening ? 'ci-mic-active' : ''}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          </button>
        )}

        {/* Send */}
        <button
          onClick={() => handleSend()}
          className="ci-send-btn"
          disabled={disabled || value.trim() === ''}
        >
          {isLoading ? (
            <span className="ci-dots">
              <span /><span /><span />
            </span>
          ) : 'Send'}
        </button>
      </div>

      <style>{`
        .ci-wrap {
          flex-shrink: 0;
          padding: 16px 20px 20px;
          background: #faf8f5;
        }

        .ci-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #ffffff;
          border: 1.5px solid #e4deff;
          border-radius: 9999px;
          padding: 8px 8px 8px 12px;
          max-width: 800px;
          margin: 0 auto;
          box-shadow: 0 2px 16px rgba(98, 54, 255, 0.06);
        }

        .ci-icon-btn {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 50%;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s;
        }

        .ci-icon-btn--purple {
          background: #f0ebff;
          color: #6236ff;
        }

        .ci-icon-btn--purple:hover {
          background: #e4d9ff;
        }

        .ci-icon-btn--outline {
          background: #fff;
          border: 1.5px solid #e8e8e8 !important;
          color: #444;
        }

        .ci-icon-btn--outline:hover {
          border-color: #c4b5fd !important;
          color: #6236ff;
        }

        .ci-mic-active {
          color: #ef4444 !important;
          border-color: #fca5a5 !important;
          animation: ci-pulse 1.2s infinite;
        }

        @keyframes ci-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.3); }
          50% { box-shadow: 0 0 0 6px rgba(239,68,68,0); }
        }

        .ci-input {
          flex: 1;
          height: 40px;
          border: none;
          background: transparent;
          color: #1a1a1a;
          font-family: 'Inter', sans-serif;
          font-size: 15px;
          outline: none;
        }

        .ci-input::placeholder {
          color: #aaa;
        }

        .ci-send-btn {
          height: 42px;
          padding: 0 24px;
          border: none;
          border-radius: 9999px;
          background: #6236ff;
          color: #fff;
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 72px;
        }

        .ci-send-btn:hover:not(:disabled) {
          background: #5028d6;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(98, 54, 255, 0.3);
        }

        .ci-send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .ci-dots {
          display: flex;
          align-items: center;
          gap: 3px;
        }

        .ci-dots span {
          display: block;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: white;
          animation: ci-bounce 1.2s infinite ease-in-out;
        }

        .ci-dots span:nth-child(2) { animation-delay: 0.2s; }
        .ci-dots span:nth-child(3) { animation-delay: 0.4s; }

        @keyframes ci-bounce {
          0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
          40% { transform: scale(1.2); opacity: 1; }
        }

        @media (max-width: 768px) {
          .ci-wrap { padding: 12px; }
          .ci-input { font-size: 16px; }
          .ci-send-btn { padding: 0 16px; min-width: 60px; }
        }
      `}</style>
    </div>
  )
}
