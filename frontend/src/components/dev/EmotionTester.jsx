import React, { useState } from 'react'
import { useAvatarStore } from '../../store/avatarStore'

const EMOTIONS = [
  { id: 'idle',             label: 'Idle',         emoji: '😐' },
  { id: 'thinking',        label: 'Thinking',     emoji: '💭' },
  { id: 'hesitation',      label: 'Hesitation',   emoji: '💧' },
  { id: 'love',            label: 'Love',         emoji: '❤️' },
  { id: 'excited',         label: 'Excited',      emoji: '✨' },
  { id: 'confused',        label: 'Confused',     emoji: '❓' },
  { id: 'happy',           label: 'Happy',        emoji: '😄' },
  { id: 'sad',             label: 'Sad',          emoji: '😢' },
  { id: 'sleepy',          label: 'Sleepy',       emoji: '💤' },
  { id: 'listening',       label: 'Listening',    emoji: '👂' },
  { id: 'speaking',        label: 'Speaking',     emoji: '🗣️' },
  { id: 'warning',         label: 'Warning',      emoji: '⚠️' },
]

export default function EmotionTester() {
  const [open, setOpen] = useState(false)
  const { emotion: currentEmotion, setEmotion } = useAvatarStore()

  const trigger = (id) => {
    setEmotion(id, 'manual', 0.9)
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: 9999,
      fontFamily: 'sans-serif',
    }}>
      {/* Toggle button */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          border: 'none',
          cursor: 'pointer',
          fontSize: '22px',
          boxShadow: '0 4px 20px rgba(99,102,241,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginLeft: 'auto',
          transition: 'transform 0.2s',
          transform: open ? 'rotate(45deg)' : 'rotate(0deg)',
        }}
        title="Emotion Tester"
      >
        🎭
      </button>

      {/* Panel */}
      {open && (
        <div style={{
          position: 'absolute',
          bottom: '64px',
          right: 0,
          background: 'rgba(15,15,25,0.95)',
          backdropFilter: 'blur(12px)',
          borderRadius: '16px',
          padding: '14px',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
          minWidth: '200px',
        }}>
          <div style={{ color: '#a78bfa', fontSize: '11px', fontWeight: 700, letterSpacing: '1px', marginBottom: '10px', textTransform: 'uppercase' }}>
            🎭 Emotion Tester
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            {EMOTIONS.map(({ id, label, emoji }) => (
              <button
                key={id}
                onClick={() => trigger(id)}
                style={{
                  padding: '6px 8px',
                  borderRadius: '8px',
                  border: currentEmotion === id
                    ? '1.5px solid #8b5cf6'
                    : '1.5px solid rgba(255,255,255,0.08)',
                  background: currentEmotion === id
                    ? 'rgba(139,92,246,0.25)'
                    : 'rgba(255,255,255,0.04)',
                  color: currentEmotion === id ? '#c4b5fd' : '#d1d5db',
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,0.2)'}
                onMouseLeave={e => e.currentTarget.style.background = currentEmotion === id ? 'rgba(139,92,246,0.25)' : 'rgba(255,255,255,0.04)'}
              >
                <span>{emoji}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div style={{ marginTop: '10px', padding: '6px 8px', borderRadius: '8px', background: 'rgba(255,255,255,0.04)', color: '#6b7280', fontSize: '11px', textAlign: 'center' }}>
            Current: <span style={{ color: '#a78bfa', fontWeight: 600 }}>{currentEmotion || 'idle'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
