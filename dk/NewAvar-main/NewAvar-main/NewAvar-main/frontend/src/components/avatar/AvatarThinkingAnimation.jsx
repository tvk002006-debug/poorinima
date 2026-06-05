import React, { memo } from 'react'
import { motion } from 'framer-motion'

const AvatarThinkingAnimation = memo(() => {
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ marginTop: '-30px' }}>
      {/* Thought cloud */}
      <motion.div
        className="absolute -top-2 right-0 transform translate-x-1/4"
        initial={{ opacity: 0, scale: 0.5, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.5, y: -10 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      >
        <svg width="80" height="50" viewBox="0 0 80 50">
          {/* Main cloud */}
          <motion.ellipse
            cx="55"
            cy="25"
            rx="22"
            ry="14"
            fill="white"
            stroke="#94a3b8"
            strokeWidth="2"
            opacity={0.9}
            animate={{
              scale: [1, 1.02, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          {/* Small bubbles */}
          <motion.circle
            cx="30"
            cy="35"
            r="6"
            fill="white"
            stroke="#94a3b8"
            strokeWidth="1.5"
            opacity={0.85}
            animate={{
              scale: [1, 1.1, 1],
              y: [0, -2, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.2,
            }}
          />
          <motion.circle
            cx="18"
            cy="42"
            r="4"
            fill="white"
            stroke="#94a3b8"
            strokeWidth="1.5"
            opacity={0.8}
            animate={{
              scale: [1, 1.15, 1],
              y: [0, -3, 0],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.4,
            }}
          />
          {/* Processing dots */}
          <motion.text
            x="55"
            y="30"
            textAnchor="middle"
            fontSize="14"
            fill="#64748b"
            fontFamily="sans-serif"
            animate={{
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            ...
          </motion.text>
        </svg>
      </motion.div>

      {/* Eye movement indicator */}
      <motion.div
        className="absolute top-1/3 left-1/2 transform -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="w-1 h-1 bg-slate-400 rounded-full"
          animate={{
            x: [-5, 5, -5],
            y: [-2, 2, -2],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </motion.div>

      {/* Processing spinner */}
      <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2">
        <motion.svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="30 70"
          />
        </motion.svg>
      </div>

      {/* Thinking text */}
      <motion.div
        className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-xs font-medium text-slate-500"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.span
          animate={{
            opacity: [0.5, 1, 0.5],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          Thinking...
        </motion.span>
      </motion.div>
    </div>
  )
})

AvatarThinkingAnimation.displayName = 'AvatarThinkingAnimation'

export default AvatarThinkingAnimation
