import React, { memo, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const EXPRESSION_PATHS = {
  idle: {
    mouth: 'M72 126 Q90 134 108 126',
    browL: 'M55 70 Q67 64 75 68',
    browR: 'M105 68 Q113 64 125 70',
    cheekOpacity: 0.1,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: 0,
  },
  listening: {
    mouth: 'M84 130 Q90 134 96 130 Q90 126 84 130',
    browL: 'M55 64 Q67 60 75 64',
    browR: 'M105 60 Q113 54 125 60',
    cheekOpacity: 0.1,
    tearOpacity: 0,
    eyeDriftX: 8,
    eyeDriftY: 0,
  },
  thinking: {
    mouth: 'M72 128 Q90 130 108 126',
    browL: 'M55 68 Q67 62 75 70',
    browR: 'M105 64 Q113 66 125 68',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: -1,
  },
  speaking: {
    mouth: 'M70 124 Q90 140 110 124',
    browL: 'M55 68 Q67 62 75 66',
    browR: 'M105 66 Q113 62 125 68',
    cheekOpacity: 0.2,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: 0,
  },
  happy: {
    mouth: 'M68 120 Q90 142 112 120',
    browL: 'M55 68 Q67 62 75 66',
    browR: 'M105 66 Q113 62 125 68',
    cheekOpacity: 0.45,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: -1,
    eyeShape: 'closedHappy',
  },
  excited: {
    mouth: 'M72 118 Q90 144 108 118',
    browL: 'M52 62 Q64 54 74 58',
    browR: 'M106 58 Q116 54 128 62',
    cheekOpacity: 0.5,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: -2,
  },
  love: {
    mouth: 'M70 122 Q90 140 110 122',
    browL: 'M55 66 Q67 60 75 64',
    browR: 'M105 64 Q113 60 125 66',
    cheekOpacity: 0.6,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: -1,
  },
  confused: {
    mouth: 'M74 131 Q90 128 106 131',
    browL: 'M55 66 Q67 58 75 62',
    browR: 'M105 66 Q113 70 125 70',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeDriftX: -1,
    eyeDriftY: 0,
  },
  hesitation: {
    mouth: 'M76 130 Q90 132 104 130',
    browL: 'M55 66 Q67 60 75 64',
    browR: 'M105 68 Q113 68 125 70',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: 0,
  },
  sad: {
    mouth: 'M72 132 Q90 124 108 132',
    browL: 'M55 68 Q67 72 75 70',
    browR: 'M105 70 Q113 72 125 68',
    cheekOpacity: 0,
    tearOpacity: 0.75,
    eyeDriftX: 0,
    eyeDriftY: 1,
  },
  sleepy: {
    mouth: 'M74 130 Q90 132 106 130',
    browL: 'M55 72 Q67 74 75 74',
    browR: 'M105 74 Q113 74 125 72',
    cheekOpacity: 0.1,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: 1,
    eyeShape: 'closedSleepy',
  },
  warning: {
    mouth: 'M74 130 Q90 126 106 130',
    browL: 'M55 66 Q67 62 75 66',
    browR: 'M105 66 Q113 62 125 66',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: -1,
  },
  prescription_mode: {
    mouth: 'M70 126 Q90 138 110 126',
    browL: 'M53 66 Q67 58 77 64',
    browR: 'M103 64 Q113 58 127 66',
    cheekOpacity: 0.2,
    tearOpacity: 0,
    eyeDriftX: 0,
    eyeDriftY: 0,
  },
}

const HAIR_PATHS = {
  long: (hairColor) => (
    <>
      <ellipse cx="90" cy="65" rx="60" ry="55" fill={hairColor} />
      <ellipse cx="50" cy="95" rx="18" ry="35" fill={hairColor} />
      <ellipse cx="130" cy="95" rx="18" ry="35" fill={hairColor} />
    </>
  ),
  short: (hairColor) => (
    <>
      <ellipse cx="90" cy="60" rx="58" ry="45" fill={hairColor} />
      <rect x="35" y="70" width="20" height="25" rx="10" fill={hairColor} />
      <rect x="125" y="70" width="20" height="25" rx="10" fill={hairColor} />
    </>
  ),
  bob: (hairColor) => (
    <>
      <ellipse cx="90" cy="62" rx="58" ry="48" fill={hairColor} />
      <ellipse cx="40" cy="95" rx="15" ry="25" fill={hairColor} />
      <ellipse cx="140" cy="95" rx="15" ry="25" fill={hairColor} />
    </>
  ),
  spiky: (hairColor) => (
    <>
      <path
        d="M35 80 L50 35 L70 70 L90 25 L110 70 L130 35 L145 80"
        fill={hairColor}
        stroke={hairColor}
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="90" cy="70" rx="55" ry="40" fill={hairColor} />
    </>
  ),
  curly: (hairColor) => (
    <>
      <ellipse cx="90" cy="65" rx="62" ry="52" fill={hairColor} />
      <circle cx="38" cy="85" r="12" fill={hairColor} />
      <circle cx="142" cy="85" r="12" fill={hairColor} />
      <circle cx="45" cy="105" r="10" fill={hairColor} />
      <circle cx="135" cy="105" r="10" fill={hairColor} />
    </>
  ),
}

const AvatarFace = memo(({
  emotion,
  skin,
  skinShade,
  eye,
  lip,
  hair,
  hairStyle,
  isBlinking,
  isSpeaking,
  breathingOffset,
  headSwayX,
  headTilt,
  eyeScaleY,
  visemeParams,
}) => {
  const validatedEmotion = emotion && EXPRESSION_PATHS[emotion] ? emotion : 'idle'
  const expression = EXPRESSION_PATHS[validatedEmotion] || EXPRESSION_PATHS.idle
  const hairNode = useMemo(() => HAIR_PATHS[hairStyle]?.(hair) || HAIR_PATHS.long(hair), [hair, hairStyle])

  const shadowColor = useMemo(() => {
    const hex = skin.replace('#', '')
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - 40)
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - 40)
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - 40)
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
  }, [skin])

  const lipColor = lip || '#C0704A'

  const mouthParams = useMemo(() => {
    if (visemeParams && isSpeaking) {
      const mouthHeight = Math.max(0, visemeParams.openAmount * 25)
      const mouthWidth = 28 * visemeParams.width
      return {
        open: visemeParams.openAmount > 0.1,
        height: mouthHeight,
        width: mouthWidth,
      }
    }
    return null
  }, [visemeParams, isSpeaking])

  return (
    <motion.g
      animate={{
        x: headSwayX,
        rotate: headTilt,
      }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      style={{ transformOrigin: '90px 95px' }}
    >
      {/* Shadow */}
      <ellipse cx="90" cy="168" rx="50" ry="12" fill={shadowColor} opacity={0.25} />

      {/* Neck */}
      <rect x="74" y="106" width="32" height="40" rx="12" fill={skinShade} />

      {/* Hair */}
      {hairNode}

      {/* Face with breathing animation */}
      <motion.g
        animate={{
          scaleY: 1 + breathingOffset,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{ transformOrigin: '90px 95px' }}
      >
        <ellipse cx="90" cy="95" rx="54" ry={66} fill={skin} />
        <ellipse cx="36" cy="96" rx="14" ry="20" fill={skinShade} />
        <ellipse cx="144" cy="96" rx="14" ry="20" fill={skinShade} />

        {/* Eyebrows */}
        <motion.path
          d={expression.browL}
          fill="none"
          stroke="#2C1A0E"
          strokeWidth="4"
          strokeLinecap="round"
          animate={{
            y: emotion === 'excited' ? [0, -2, 0] : 0,
          }}
          transition={{ duration: 0.5, repeat: emotion === 'excited' ? Infinity : 0 }}
        />
        <motion.path
          d={expression.browR}
          fill="none"
          stroke="#2C1A0E"
          strokeWidth="4"
          strokeLinecap="round"
          animate={{
            y: emotion === 'excited' ? [0, -2, 0] : 0,
          }}
          transition={{ duration: 0.5, repeat: emotion === 'excited' ? Infinity : 0, delay: 0.1 }}
        />

        {/* Eyes */}
        {/* Eyes */}
        <g>
          {expression.eyeShape === 'closedSleepy' ? (
            <>
              <path d="M52 98 Q62 106 72 98" fill="none" stroke="#2C1A0E" strokeWidth="4" strokeLinecap="round" />
              <path d="M108 98 Q118 106 128 98" fill="none" stroke="#2C1A0E" strokeWidth="4" strokeLinecap="round" />
            </>
          ) : expression.eyeShape === 'closedHappy' ? (
            <>
              <path d="M52 98 Q62 88 72 98" fill="none" stroke="#2C1A0E" strokeWidth="4" strokeLinecap="round" />
              <path d="M108 98 Q118 88 128 98" fill="none" stroke="#2C1A0E" strokeWidth="4" strokeLinecap="round" />
            </>
          ) : expression.eyeShape === 'stars' ? (
            <>
              <path d="M62 86 L65 94 L73 98 L65 102 L62 110 L59 102 L51 98 L59 94 Z" fill="#FBBF24" stroke="#F59E0B" strokeWidth="2" />
              <path d="M118 86 L121 94 L129 98 L121 102 L118 110 L115 102 L107 98 L115 94 Z" fill="#FBBF24" stroke="#F59E0B" strokeWidth="2" />
            </>
          ) : (
            <>
              <ellipse cx="62" cy="98" rx="12" ry={9 * eyeScaleY} fill="#fff" />
              <ellipse cx="118" cy="98" rx="12" ry={9 * eyeScaleY} fill="#fff" />

              {/* Eye drift animation */}
              <motion.g
                animate={{
                  x: expression.eyeDriftX,
                  y: expression.eyeDriftY,
                }}
                transition={{ type: 'spring', stiffness: 150, damping: 15 }}
              >
                <ellipse cx="62" cy="98" rx="8" ry={8 * eyeScaleY} fill={eye} />
                <ellipse cx="118" cy="98" rx="8" ry={8 * eyeScaleY} fill={eye} />
                <ellipse cx="62" cy="98" rx="4" ry="4" fill="#1a1a1a" />
                <ellipse cx="118" cy="98" rx="4" ry="4" fill="#1a1a1a" />
                <circle cx="59" cy="95" r="2.5" fill="#fff" opacity={0.9} />
                <circle cx="115" cy="95" r="2.5" fill="#fff" opacity={0.9} />
              </motion.g>
            </>
          )}
        </g>

        {/* Blink animation */}
        <AnimatePresence>
          {isBlinking && (
            <motion.g
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
            >
              <rect x="50" y="92" width="24" height="6" rx="3" fill={skin} />
              <rect x="106" y="92" width="24" height="6" rx="3" fill={skin} />
            </motion.g>
          )}
        </AnimatePresence>

        {/* Cheeks */}
        <ellipse cx="54" cy="118" rx="8" ry="5" fill="#F28C8C" opacity={expression.cheekOpacity} />
        <ellipse cx="126" cy="118" rx="8" ry="5" fill="#F28C8C" opacity={expression.cheekOpacity} />

        {/* Nose */}
        <ellipse cx="90" cy="110" rx="6" ry="10" fill={skinShade} opacity={0.6} />

        {/* Mouth */}
        {mouthParams && mouthParams.open ? (
          <>
            {/* Inner mouth */}
            <ellipse
              cx="90"
              cy={130 + (mouthParams.height * 0.4)}
              rx={mouthParams.width / 2 - 2}
              ry={mouthParams.height * 0.8}
              fill="#1a0a0a"
            />
            {/* Teeth */}
            {mouthParams.height > 4 && (
              <rect
                x={90 - mouthParams.width / 2 + 2}
                y={129}
                width={mouthParams.width - 4}
                height={Math.min(6, mouthParams.height * 0.4)}
                rx={1}
                fill="#f5f5f5"
              />
            )}
            {/* Tongue */}
            {mouthParams.height > 8 && (
              <ellipse
                cx="90"
                cy={132 + (mouthParams.height * 0.5)}
                rx="8"
                ry="4"
                fill="#c45555"
                opacity={0.9}
              />
            )}
            {/* Upper lip */}
            <path
              d={`M ${90 - mouthParams.width / 2} 130 Q 90 ${126 - mouthParams.height * 0.1} ${90 + mouthParams.width / 2} 130`}
              fill="none"
              stroke={lipColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Lower lip */}
            <path
              d={`M ${90 - mouthParams.width / 2} ${130 + mouthParams.height} Q 90 ${136 + mouthParams.height * 1.2} ${90 + mouthParams.width / 2} ${130 + mouthParams.height}`}
              fill="none"
              stroke={lipColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        ) : (
          <motion.path
            d={expression.mouth}
            fill="none"
            stroke={lipColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            animate={{
              d: expression.mouth,
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          />
        )}

        {/* Tears for sad emotion */}
        <AnimatePresence>
          {expression.tearOpacity > 0 && (
            <motion.g
              initial={{ opacity: 0 }}
              animate={{ opacity: expression.tearOpacity }}
              exit={{ opacity: 0 }}
            >
              <ellipse cx="62" cy="108" rx="4" ry="6" fill="#69B8FF" />
              <ellipse cx="118" cy="108" rx="4" ry="6" fill="#69B8FF" />
            </motion.g>
          )}
        </AnimatePresence>
      </motion.g>
    </motion.g>
  )
})

export default AvatarFace
