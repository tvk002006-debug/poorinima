import React from 'react'

const SPARKLE_POSITIONS = [
  { x: -20, y: -30, dx: -18, dy: -25 },
  { x: 22, y: -25, dx: 20, dy: -20 },
  { x: -28, y: -10, dx: -22, dy: -15 },
  { x: 25, y: -35, dx: 15, dy: -28 },
]

const CONFETTI_ROTATIONS = ['90deg', '-45deg', '180deg', '-120deg']

function HeartSVG() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
}

function SparkleSVG() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.09 6.26L20.18 11l-6.09 2.74L12 20l-2.09-6.26L3.82 11l6.09-2.74L12 2z" />
    </svg>
  )
}

function TearSVG() {
  return (
    <svg width="8" height="12" viewBox="0 0 12 18" fill="currentColor">
      <path d="M6 0C6 0 0 8 0 12a6 6 0 0012 0C12 8 6 0 6 0z" opacity="0.7" />
    </svg>
  )
}

function QuestionSVG() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
      <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function SweatSVG() {
  return (
    <svg width="10" height="14" viewBox="0 0 12 18" fill="currentColor">
      <path d="M6 2C6 2 2 10 2 13a4 4 0 008 0C10 10 6 2 6 2z" opacity="0.6" />
    </svg>
  )
}

function ThoughtBubbleSVG() {
  return (
    <svg width="30" height="20" viewBox="0 0 50 30" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5">
      <ellipse cx="25" cy="12" rx="22" ry="11" fill="currentColor" opacity="0.08" />
      <circle cx="10" cy="26" r="3" fill="currentColor" opacity="0.15" />
      <circle cx="5" cy="28" r="1.5" fill="currentColor" opacity="0.1" />
      <text x="18" y="16" fontSize="12" fill="currentColor" fontWeight="bold" opacity="0.5">...</text>
    </svg>
  )
}

function ZzzSVG({ index = 0 }) {
  const size = 10 + index * 4
  return (
    <text
      x={index * 12}
      y={-index * 8}
      fontSize={size}
      fontWeight="bold"
      fill="currentColor"
      opacity={0.3 + index * 0.15}
      fontStyle="italic"
    >
      Z
    </text>
  )
}

function ConfettiSVG({ color }) {
  return (
    <rect width="6" height="10" rx="1" fill={color || 'currentColor'} transform="rotate(15 3 5)" />
  )
}

const CONFETTI_COLORS = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA', '#F97316']

const PARTICLE_CONFIGS = {
  hearts: {
    count: 3,
    positions: [
      { x: -15, y: -35 },
      { x: 10, y: -40 },
      { x: 20, y: -30 },
    ],
    Element: HeartSVG,
  },
  sparkles: {
    count: 4,
    positions: SPARKLE_POSITIONS,
    Element: SparkleSVG,
    useCSSVars: true,
  },
  tears: {
    count: 2,
    positions: [
      { x: -8, y: 5 },
      { x: 8, y: 5 },
    ],
    Element: TearSVG,
  },
  question: {
    count: 1,
    positions: [{ x: 25, y: -40 }],
    Element: QuestionSVG,
  },
  sweat: {
    count: 1,
    positions: [{ x: 30, y: -15 }],
    Element: SweatSVG,
  },
  thought: {
    count: 2,
    positions: [
      { x: 15, y: -35 },
      { x: 25, y: -45 },
    ],
    Element: ThoughtBubbleSVG,
  },
  zzz: {
    count: 3,
    positions: [
      { x: 20, y: -20 },
      { x: 25, y: -30 },
      { x: 30, y: -35 },
    ],
    Element: ZzzSVG,
  },
  confetti: {
    count: 5,
    positions: [
      { x: -20, y: -20 },
      { x: 15, y: -30 },
      { x: -10, y: -35 },
      { x: 25, y: -15 },
      { x: 5, y: -40 },
    ],
    Element: ConfettiSVG,
  },
}

export default function ParticleOverlay({ type, active }) {
  if (!active || !type) return null

  const config = PARTICLE_CONFIGS[type]
  if (!config) return null

  return (
    <div
      className="emotion-particle-container"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      {Array.from({ length: config.count }, (_, i) => {
        const pos = config.positions[i]
        const { Element } = config

        const style = {
          position: 'absolute',
          left: '50%',
          top: '20%',
          transform: `translate(${pos.x}px, ${pos.y}px)`,
          color: 'currentColor',
        }

        if (config.useCSSVars && pos.dx !== undefined) {
          style['--sparkle-dx'] = `${pos.dx}px`
          style['--sparkle-dy'] = `${pos.dy}px`
        }

        if (type === 'confetti') {
          style['--confetti-rot'] = CONFETTI_ROTATIONS[i] || '90deg'
        }

        return (
          <div
            key={`${type}-${i}`}
            className={`emotion-particle emotion-particle--${type}`}
            style={style}
          >
            {type === 'zzz' ? (
              <Element index={i} />
            ) : type === 'confetti' ? (
              <Element color={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} />
            ) : (
              <Element />
            )}
          </div>
        )
      })}
    </div>
  )
}

export { PARTICLE_CONFIGS }
