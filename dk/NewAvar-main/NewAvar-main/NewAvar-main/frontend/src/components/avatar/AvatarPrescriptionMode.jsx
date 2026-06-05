import React, { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const AvatarPrescriptionMode = memo(({
  confidence,
  isAnalyzing,
}) => {
  const isLowConfidence = confidence !== null && confidence < 0.7

  return (
    <div className="absolute inset-0 pointer-events-none" style={{ marginTop: '-25px' }}>
      <AnimatePresence mode="wait">
        {isAnalyzing ? (
          // Analyzing state
          <motion.div
            key="analyzing"
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Scanner animation */}
            <motion.div
              className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
              style={{ width: '140px', height: '140px' }}
            >
              <motion.div
                className="absolute inset-0 border-2 border-indigo-400 rounded-full"
                animate={{
                  scale: [1, 1.1, 1],
                  opacity: [0.4, 0.8, 0.4],
                  borderWidth: ['2px', '3px', '2px'],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{
                  background: 'linear-gradient(90deg, transparent 40%, rgba(99, 102, 241, 0.2) 50%, transparent 60%)',
                }}
                animate={{
                  rotate: [0, 360],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            </motion.div>

            {/* Medical cross */}
            <motion.div
              className="absolute -top-4 right-0 transform translate-x-1/4"
              animate={{
                rotate: [0, 5, 0, -5, 0],
                scale: [1, 1.1, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 32 32">
                <rect x="12" y="4" width="8" height="24" rx="2" fill="#6366F1" />
                <rect x="4" y="12" width="24" height="8" rx="2" fill="#6366F1" />
              </svg>
            </motion.div>

            {/* Analyzing text */}
            <motion.div
              className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs font-medium text-indigo-500 whitespace-nowrap"
              animate={{
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              Analyzing prescription...
            </motion.div>
          </motion.div>
        ) : (
          // Results state
          <motion.div
            key="results"
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Success or warning glow */}
            <motion.div
              className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                width: '120px',
                height: '120px',
                background: isLowConfidence
                  ? 'radial-gradient(circle, rgba(245, 158, 11, 0.2) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(34, 197, 94, 0.2) 0%, transparent 70%)',
              }}
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 0.8, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />

            {/* Clipboard icon */}
            <motion.div
              className="absolute -top-2 right-0 transform translate-x-1/4"
              initial={{ scale: 0, rotate: -20 }}
              animate={{
                scale: 1,
                rotate: [0, 3, 0, -3, 0],
              }}
              transition={{
                scale: { type: 'spring', stiffness: 400, damping: 20 },
                rotate: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
              }}
            >
              <svg width="36" height="36" viewBox="0 0 36 36">
                <rect
                  x="6"
                  y="4"
                  width="24"
                  height="28"
                  rx="3"
                  fill={isLowConfidence ? '#FEF3C7' : '#DCFCE7'}
                  stroke={isLowConfidence ? '#F59E0B' : '#22C55E'}
                  strokeWidth="2"
                />
                <line x1="12" y1="10" x2="24" y2="10" stroke={isLowConfidence ? '#F59E0B' : '#22C55E'} strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="16" x2="24" y2="16" stroke={isLowConfidence ? '#F59E0B' : '#22C55E'} strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="22" x2="20" y2="22" stroke={isLowConfidence ? '#F59E0B' : '#22C55E'} strokeWidth="2" strokeLinecap="round" />
                {/* Checkmark or warning */}
                {isLowConfidence ? (
                  <motion.path
                    d="M18 28L20 30L22 28"
                    stroke="#F59E0B"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  />
                ) : (
                  <motion.path
                    d="M14 26L18 30L26 20"
                    stroke="#22C55E"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  />
                )}
              </svg>
            </motion.div>

            {/* Sparkle effects */}
            {!isLowConfidence && (
              <>
                {[...Array(4)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute"
                    style={{
                      top: `${20 + Math.random() * 40}%`,
                      left: `${20 + Math.random() * 60}%`,
                    }}
                    animate={{
                      scale: [0, 1, 0],
                      opacity: [0, 1, 0],
                      y: [0, -10, -20],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      delay: i * 0.3,
                      ease: 'easeOut',
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12">
                      <path
                        d="M6 0L7 5L12 6L7 7L6 12L5 7L0 6L5 5Z"
                        fill="#22C55E"
                      />
                    </svg>
                  </motion.div>
                ))}
              </>
            )}

            {/* Warning indicators for low confidence */}
            {isLowConfidence && (
              <>
                {[...Array(3)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute rounded-full bg-amber-400/30"
                    style={{
                      width: '8px',
                      height: '8px',
                      top: `${30 + i * 15}%`,
                      right: `${10 + i * 5}%`,
                    }}
                    animate={{
                      scale: [1, 1.5, 1],
                      opacity: [0.5, 0.8, 0.5],
                    }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      delay: i * 0.2,
                    }}
                  />
                ))}
              </>
            )}

            {/* Status text */}
            <motion.div
              className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs font-medium whitespace-nowrap"
              style={{
                color: isLowConfidence ? '#D97706' : '#16A34A',
              }}
            >
              {isLowConfidence ? 'Low confidence' : 'Analysis complete!'}
            </motion.div>

            {/* Confidence percentage */}
            {confidence !== null && (
              <motion.div
                className="absolute -bottom-14 left-1/2 transform -translate-x-1/2 text-xs whitespace-nowrap"
                style={{
                  color: isLowConfidence ? '#D97706' : '#16A34A',
                  opacity: 0.7,
                }}
              >
                Confidence: {Math.round(confidence * 100)}%
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

AvatarPrescriptionMode.displayName = 'AvatarPrescriptionMode'

export default AvatarPrescriptionMode
