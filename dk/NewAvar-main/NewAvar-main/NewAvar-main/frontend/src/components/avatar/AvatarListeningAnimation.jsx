import React, { memo } from 'react'
import { motion } from 'framer-motion'

const AvatarListeningAnimation = memo(() => {
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ marginTop: '-20px' }}>
      {/* Pulsing ear indicators */}
      <motion.div
        className="absolute top-1/4 left-0 w-8 h-8"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{
          opacity: [0.4, 0.8, 0.4],
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 0.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <motion.circle
            cx="16"
            cy="16"
            r="6"
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2"
            animate={{
              r: [6, 10, 6],
              opacity: [0.8, 0.4, 0.8],
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.path
            d="M12 8 Q16 4 20 8"
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2"
            strokeLinecap="round"
            animate={{
              d: [
                'M12 8 Q16 4 20 8',
                'M12 6 Q16 2 20 6',
                'M12 8 Q16 4 20 8',
              ],
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </svg>
      </motion.div>

      <motion.div
        className="absolute top-1/4 right-0 w-8 h-8"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{
          opacity: [0.4, 0.8, 0.4],
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 0.8,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 0.1,
        }}
      >
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <motion.circle
            cx="16"
            cy="16"
            r="6"
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2"
            animate={{
              r: [6, 10, 6],
              opacity: [0.8, 0.4, 0.8],
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.path
            d="M12 8 Q16 4 20 8"
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2"
            strokeLinecap="round"
            animate={{
              d: [
                'M12 8 Q16 4 20 8',
                'M12 6 Q16 2 20 6',
                'M12 8 Q16 4 20 8',
              ],
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </svg>
      </motion.div>

      {/* Sound wave bars */}
      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 flex items-end gap-1 h-8">
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="w-1 bg-gradient-to-t from-blue-400 to-blue-200 rounded-full"
            animate={{
              height: [8, 24 + Math.random() * 8, 8],
              opacity: [0.5, 0.9, 0.5],
            }}
            transition={{
              duration: 0.5 + i * 0.1,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.05,
            }}
            style={{ minHeight: '4px' }}
          />
        ))}
      </div>

      {/* Listening text indicator */}
      <motion.div
        className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-xs font-medium text-blue-500"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
      >
        <motion.span
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          Listening...
        </motion.span>
      </motion.div>
    </div>
  )
})

AvatarListeningAnimation.displayName = 'AvatarListeningAnimation'

export default AvatarListeningAnimation
