import React, { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const OVERLAY_MAP = {
  thinking: 'thought',
  hesitation: 'sweat',
  love: 'hearts',
  excited: 'sparkles',
  sad: 'tears',
  confused: 'question',
  happy: 'happyLines',
  sleepy: 'sleeping',
  warning: 'warning',
  prescription_mode: 'prescription',
  listening: 'soundwaves',
}

const ThoughtBubble = memo(() => (
  <motion.g
    initial={{ opacity: 0, scale: 0.5, x: 20, y: 20 }}
    animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
    exit={{ opacity: 0, scale: 0.5, x: -10, y: -10 }}
    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
  >
    <motion.path
      d="M135 45 C135 35, 145 30, 155 30 C165 30, 175 40, 175 50 C185 50, 185 65, 175 70 C170 75, 160 75, 155 70 C145 75, 130 70, 135 55 C125 55, 125 45, 135 45 Z"
      fill="#FFFFFF" stroke="#333" strokeWidth="2"
    />
    <circle cx="128" cy="78" r="4" fill="#FFFFFF" stroke="#333" strokeWidth="1.5" />
    <circle cx="120" cy="85" r="2.5" fill="#FFFFFF" stroke="#333" strokeWidth="1.5" />
    <circle cx="145" cy="50" r="2.5" fill="#333" />
    <circle cx="155" cy="50" r="2.5" fill="#333" />
    <circle cx="165" cy="50" r="2.5" fill="#333" />
  </motion.g>
))

const SweatDrop = memo(() => (
  <motion.g
    initial={{ opacity: 0, y: -10, scale: 0.8 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: 5, scale: 0.8 }}
    transition={{ type: 'spring', stiffness: 300, damping: 15 }}
  >
    <motion.path
      d="M142 55 C142 55 134 70 134 77 A8 8 0 00150 77 C150 70 142 55 142 55 Z"
      fill="#69B8FF" stroke="#4DA6FF" strokeWidth="1" opacity={0.9}
      animate={{
        y: [0, 3, 0],
        opacity: [0.9, 0.7, 0.9],
      }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.path d="M138 73 Q138 67 142 63" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity={0.6} />
  </motion.g>
))

const HeartShape = ({ x = 0, y = 0, rot = 0, s = 1 }) => (
  <motion.g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M 0 0 C -2 -4 -7 -4 -9 -1 C -12 3 -7 8 0 14 C 7 8 12 3 9 -1 C 7 -4 2 -4 0 0 Z" fill="#FF3B30" />
  </motion.g>
)

const Hearts = memo(() => (
  <AnimatePresence>
    {/* Top Right Heart */}
    <motion.g key="h1"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: [0, -6, 0] }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', repeatType: 'mirror' }}
    >
      <HeartShape x={140} y={35} rot={15} s={1.8} />
    </motion.g>

    {/* Left cheek Heart */}
    <motion.g key="h2"
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: [0, -4, 0] }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut', delay: 0.2, repeatType: 'mirror' }}
    >
      <HeartShape x={22} y={115} rot={-20} s={1.5} />
    </motion.g>

    {/* Right cheek Heart */}
    <motion.g key="h3"
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: [0, -3, 0] }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: 0.4, repeatType: 'mirror' }}
    >
      <HeartShape x={148} y={115} rot={10} s={1.3} />
    </motion.g>
  </AnimatePresence>
))

const Sparkles = memo(() => (
  <>
    {[ {x: 40, y: 45, d: 0, r: 0}, {x: 135, y: 40, d: 0.15, r: 10}, {x: 160, y: 65, d: 0.3, r: -15} ].map((s, i) => (
      <motion.g
        key={i}
        initial={{ opacity: 0, scale: 0, rotate: -45 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        exit={{ opacity: 0, scale: 0, rotate: 45 }}
        transition={{ delay: s.d, type: 'spring', stiffness: 250, damping: 15 }}
      >
        <motion.path
          d={`M${s.x} ${s.y}l3-8 3 8 8 3-8 3-3 8-3-8-8-3z`}
          fill="#FFCC00"
          animate={{ rotate: [s.r, s.r + 15, s.r, s.r - 15, s.r], scale: [1, 1.15, 1, 1.15, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: s.d }}
        />
      </motion.g>
    ))}
  </>
))

const QuestionMark = memo(() => (
  <motion.g
    initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
    animate={{ opacity: 1, scale: 1, rotate: 0 }}
    exit={{ opacity: 0, scale: 0.5, rotate: 10 }}
    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
  >
    <motion.text
      x="125" y="45" fontSize="32" fontWeight="bold" fill="#8E44AD"
      fontFamily="sans-serif"
      animate={{ y: [0, -3, 0], rotate: [0, 5, 0, -5, 0] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    >
      ?
    </motion.text>
    <motion.path
      d="M115 20 C130 0, 150 10, 140 25 C130 40, 110 30, 110 15 C110 -5, 160 5, 160 30"
      fill="none" stroke="#8E44AD" strokeWidth="2.5" strokeLinecap="round" opacity="0.6"
      animate={{ strokeDasharray: ["0, 100", "100, 100"] }}
      transition={{ duration: 1.5, repeat: Infinity }}
    />
  </motion.g>
))

const HappyLines = memo(() => (
  <motion.g
    initial={{ opacity: 0, scale: 0.5 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.5 }}
    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
  >
    <motion.line x1="90" y1="20" x2="90" y2="5" stroke="#FF9800" strokeWidth="4" strokeLinecap="round" animate={{ y1: [20, 18, 20], y2: [5, 3, 5] }} transition={{ duration: 1, repeat: Infinity }} />
    <motion.line x1="110" y1="25" x2="125" y2="12" stroke="#FFC107" strokeWidth="4" strokeLinecap="round" animate={{ x1: [110, 112, 110], y1: [25, 23, 25], x2: [125, 127, 125], y2: [12, 10, 12] }} transition={{ duration: 1, repeat: Infinity, delay: 0.1 }} />
    <motion.line x1="70" y1="25" x2="55" y2="12" stroke="#FF9800" strokeWidth="4" strokeLinecap="round" animate={{ x1: [70, 68, 70], y1: [25, 23, 25], x2: [55, 53, 55], y2: [12, 10, 12] }} transition={{ duration: 1, repeat: Infinity, delay: 0.2 }} />
    {/* Keep a tiny bit of confetti for the festive feel as requested by the original code, or just rely on lines. Let's add a few simple confettis to match the "🎉" emoji requirement without completely changing it. */}
    <rect x="30" y="40" width="6" height="6" fill="#FF6B6B" rx="1" transform="rotate(45 30 40)" />
    <rect x="150" y="50" width="6" height="6" fill="#4ECDC4" rx="1" transform="rotate(-30 150 50)" />
    <rect x="130" y="20" width="6" height="6" fill="#A78BFA" rx="1" transform="rotate(15 130 20)" />
  </motion.g>
))

const Tears = memo(() => (
  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <motion.path
      d="M62 112 C62 112 59 122 59 125 A3 3 0 0065 125 C65 122 62 112 62 112 Z"
      fill="#69B8FF" opacity={0.8}
      animate={{ y: [0, 5, 0], opacity: [0.8, 0.4, 0.8] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.path
      d="M118 112 C118 112 115 122 115 125 A3 3 0 00121 125 C121 122 118 112 118 112 Z"
      fill="#69B8FF" opacity={0.8}
      animate={{ y: [0, 5, 0], opacity: [0.8, 0.4, 0.8] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
    />
  </motion.g>
))

const Sleeping = memo(() => (
  <motion.g
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
  >
    <motion.path d="M 40 35 A 15 15 0 1 0 60 15 A 18 18 0 0 1 40 35 Z" fill="#FFD700" opacity="0.9" />
    <motion.text x="135" y="45" fontSize="22" fill="#64B5F6" fontWeight="bold" fontFamily="sans-serif" animate={{ y: [0, -4, 0], opacity: [0.6, 1, 0.6] }} transition={{ duration: 3, repeat: Infinity }}>Z</motion.text>
    <motion.text x="155" y="30" fontSize="16" fill="#64B5F6" fontWeight="bold" fontFamily="sans-serif" animate={{ y: [0, -4, 0], opacity: [0.5, 0.9, 0.5] }} transition={{ duration: 3, repeat: Infinity, delay: 0.6 }}>Z</motion.text>
    <motion.text x="170" y="18" fontSize="12" fill="#64B5F6" fontWeight="bold" fontFamily="sans-serif" animate={{ y: [0, -3, 0], opacity: [0.4, 0.8, 0.4] }} transition={{ duration: 3, repeat: Infinity, delay: 1.2 }}>Z</motion.text>
  </motion.g>
))

const WarningIcon = memo(() => (
  <motion.g
    initial={{ opacity: 0, scale: 0.5, y: -10 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.5, y: -10 }}
    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
  >
    <motion.path
      d="M140 35L128 60h24L140 35z"
      fill="#F59E0B"
      stroke="#92400E"
      strokeWidth="2"
      animate={{ scale: [1, 1.05, 1] }}
      transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.text x="140" y="54" fontSize="14" fontWeight="bold" fill="#92400E" textAnchor="middle" fontFamily="sans-serif">!</motion.text>
  </motion.g>
))

const PrescriptionIcon = memo(() => (
  <motion.g
    initial={{ opacity: 0, scale: 0.5, x: 20 }}
    animate={{ opacity: 1, scale: 1, x: 0 }}
    exit={{ opacity: 0, scale: 0.5, x: -20 }}
    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
  >
    <motion.rect x="125" y="35" width="24" height="30" rx="3" fill="#E0E7FF" stroke="#6366F1" strokeWidth="2" animate={{ rotate: [0, 3, 0, -3, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} />
    <motion.path d="M132 42h10M132 48h10M132 54h6" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" />
  </motion.g>
))

const SoundWaves = memo(() => (
  <motion.g
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.3 }}
    style={{ filter: 'drop-shadow(0px 0px 4px rgba(124, 58, 237, 0.4))' }}
  >
    {[
      { d: 'M 162 84 A 12 12 0 0 1 162 108', w: 4, c: '#8B5CF6' },
      { d: 'M 168 76 A 20 20 0 0 1 168 116', w: 3.5, c: '#A78BFA' },
      { d: 'M 174 68 A 28 28 0 0 1 174 124', w: 3, c: '#C4B5FD' }
    ].map((wave, i) => (
      <motion.path
        key={i}
        d={wave.d}
        fill="none"
        stroke={wave.c}
        strokeWidth={wave.w}
        strokeLinecap="round"
        opacity={0}
        animate={{
          opacity: [0, 1, 0],
          scale: [0.95, 1.05, 0.95],
          x: [0, 2, 0]
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: i * 0.4,
        }}
        style={{ transformOrigin: '144px 96px' }}
      />
    ))}
  </motion.g>
))

const OverlayComponents = {
  thought: ThoughtBubble,
  sweat: SweatDrop,
  hearts: Hearts,
  sparkles: Sparkles,
  question: QuestionMark,
  happyLines: HappyLines,
  tears: Tears,
  sleeping: Sleeping,
  warning: WarningIcon,
  prescription: PrescriptionIcon,
  soundwaves: SoundWaves,
}

const AvatarEmotionOverlay = memo(({ emotion, isActive }) => {
  const overlayType = OVERLAY_MAP[emotion]

  if (!overlayType || !isActive) return null

  const OverlayComponent = OverlayComponents[overlayType]

  return (
    <AnimatePresence mode="wait">
      {isActive && overlayType && (
        <OverlayComponent key={overlayType} />
      )}
    </AnimatePresence>
  )
})

export default AvatarEmotionOverlay
