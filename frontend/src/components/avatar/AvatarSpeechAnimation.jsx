import React, { memo } from 'react'
import { motion } from 'framer-motion'

const AvatarSpeechAnimation = memo(() => {
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ marginTop: '-10px' }}>
      {/* Sound wave bars - larger for speaking */}
      <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 flex items-end gap-1.5 h-12">
        {[...Array(7)].map((_, i) => (
          <motion.div
            key={i}
            className="w-1.5 bg-gradient-to-t from-emerald-400 to-emerald-200 rounded-full"
            animate={{
              height: [12, 32 + Math.sin(i * 0.8) * 12, 8 + Math.cos(i * 1.2) * 8, 12],
              opacity: [0.6, 0.95, 0.5, 0.6],
            }}
            transition={{
              duration: 0.4 + i * 0.05,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.03,
            }}
            style={{ minHeight: '6px' }}
          />
        ))}
      </div>

      {/* Head bob indicator */}
      <motion.div
        className="absolute top-0 left-1/2 transform -translate-x-1/2 w-full h-full"
        style={{ zIndex: -1 }}
      >
        <motion.div
          className="w-32 h-32 mx-auto rounded-full bg-gradient-radial from-emerald-100/30 to-transparent blur-xl"
          animate={{
            scale: [1, 1.05, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 0.6,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </motion.div>

      {/* Speaking ripple effect */}
      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2">
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border-2 border-emerald-300/40"
            style={{
              width: '60px',
              height: '60px',
              left: '-30px',
              bottom: '0px',
            }}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{
              scale: [0.8, 1.5, 2],
              opacity: [0.6, 0.3, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeOut',
              delay: i * 0.5,
            }}
          />
        ))}
      </div>

    </div>
  )
})

AvatarSpeechAnimation.displayName = 'AvatarSpeechAnimation'

export default AvatarSpeechAnimation
