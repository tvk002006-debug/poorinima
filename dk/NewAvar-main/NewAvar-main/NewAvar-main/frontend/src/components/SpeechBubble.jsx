import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const POSITIONS = ['bottom', 'left', 'right']

export default function SpeechBubble({ text, isLoading }) {
  const [isVisible, setIsVisible] = useState(false)
  const [position, setPosition] = useState('bottom')
  const posIndexRef = useRef(0)
  
  useEffect(() => {
    if (text || isLoading) {
      if (!isVisible) {
        // Pick next position cyclically when showing up
        setPosition(POSITIONS[posIndexRef.current % POSITIONS.length])
        posIndexRef.current += 1
      }
      setIsVisible(true)
    }

    let timeout
    if (!isLoading && text) {
      timeout = setTimeout(() => {
        setIsVisible(false)
      }, 5000)
    }
    
    if (!text && !isLoading) {
      setIsVisible(false)
    }

    return () => clearTimeout(timeout)
  }, [text, isLoading])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          className={`speech-bubble-wrapper pos-${position}`}
          initial={{ opacity: 0, scale: 0.8, y: position === 'bottom' ? 20 : 0, x: position === 'left' ? -20 : position === 'right' ? 20 : 0 }}
          animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: position === 'bottom' ? 20 : 0, x: position === 'left' ? -20 : position === 'right' ? 20 : 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        >
          <div className="speech-bubble-container">
            <div className={`speech-bubble ${isLoading ? 'thinking' : 'speaking'}`}>
              <div className="speech-bubble-content">
                {isLoading ? (
                  <div className="loading-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                ) : (
                  <p className="bubble-text">{text}</p>
                )}
              </div>
              <div className="speech-bubble-tail"></div>
              {!isLoading && <div className="bubble-glow"></div>}
            </div>
          </div>
        </motion.div>
      )}

      <style>{`
        .speech-bubble-wrapper {
          position: absolute;
          z-index: 50;
        }

        .speech-bubble-wrapper.pos-bottom {
          bottom: -30px;
          left: 50%;
          transform: translateX(-50%);
        }

        .speech-bubble-wrapper.pos-left {
          top: 30%;
          right: calc(50% + 140px);
          transform: translateY(-50%);
        }

        .speech-bubble-wrapper.pos-right {
          top: 30%;
          left: calc(50% + 140px);
          transform: translateY(-50%);
        }

        .speech-bubble-container {
          display: flex;
          justify-content: center;
          animation: containerFloat 3s ease-in-out infinite;
          perspective: 1000px;
        }

        @keyframes containerFloat {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-8px) scale(1.02);
          }
        }

        .speech-bubble {
          position: relative;
          max-width: 340px;
          padding: 14px 18px;
          border-radius: 18px;
          box-shadow: 0 6px 20px rgba(26, 26, 26, 0.15);
          font-family: 'Inter', sans-serif;
          backdrop-filter: blur(10px);
          transition: all 0.3s ease;
        }

        /* THINKING STATE */
        .speech-bubble.thinking {
          background: linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%);
          border: 2px solid #7c3aed;
          color: #5e35b1;
          animation: thinkingPulse 2s ease-in-out infinite;
        }

        @keyframes thinkingPulse {
          0%, 100% { box-shadow: 0 6px 20px rgba(124, 58, 237, 0.2); }
          50% { box-shadow: 0 6px 30px rgba(124, 58, 237, 0.35); }
        }

        /* SPEAKING STATE */
        .speech-bubble.speaking {
          background: linear-gradient(135deg, #fef3c7 0%, #fee2e2 100%);
          border: 2px solid #f59e0b;
          color: #92400e;
          animation: speakingBounce 0.6s ease-in-out infinite;
        }

        @keyframes speakingBounce {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.08); }
        }

        .bubble-glow {
          position: absolute;
          inset: -1px;
          border-radius: 18px;
          background: radial-gradient(circle at 30% 30%, rgba(245, 158, 11, 0.2), transparent 70%);
          pointer-events: none;
          animation: glowPulse 2s ease-in-out infinite;
        }

        @keyframes glowPulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }

        .speech-bubble-content {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 28px;
          position: relative;
          z-index: 2;
        }

        .bubble-text {
          margin: 0;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.5;
          word-wrap: break-word;
          letter-spacing: 0.3px;
        }

        .loading-dots {
          display: flex;
          gap: 5px;
          align-items: center;
          padding: 4px;
        }

        .loading-dots span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #7c3aed;
          animation: dot-bounce 1.6s infinite;
        }
        .loading-dots span:nth-child(1) { animation-delay: 0s; }
        .loading-dots span:nth-child(2) { animation-delay: 0.25s; }
        .loading-dots span:nth-child(3) { animation-delay: 0.5s; }

        @keyframes dot-bounce {
          0%, 60%, 100% { opacity: 0.4; transform: translateY(0) scale(0.8); }
          30% { opacity: 1; transform: translateY(-8px) scale(1); }
        }

        /* DEFAULT TAIL (BOTTOM) */
        .speech-bubble-tail {
          position: absolute;
          z-index: 1;
        }
        
        .speech-bubble-tail::after {
          content: '';
          position: absolute;
        }

        .pos-bottom .speech-bubble-tail {
          bottom: -12px;
          left: 50%;
          transform: translateX(-50%);
          border-left: 10px solid transparent;
          border-right: 10px solid transparent;
        }
        .pos-bottom .speech-bubble.thinking .speech-bubble-tail { border-top: 12px solid #7c3aed; }
        .pos-bottom .speech-bubble.speaking .speech-bubble-tail { border-top: 12px solid #f59e0b; }

        .pos-bottom .speech-bubble-tail::after {
          bottom: -9px;
          left: -8px;
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
        }
        .pos-bottom .speech-bubble.thinking .speech-bubble-tail::after { border-top: 9px solid #e3f2fd; }
        .pos-bottom .speech-bubble.speaking .speech-bubble-tail::after { border-top: 9px solid #fef3c7; }

        /* LEFT TAIL */
        .pos-left .speech-bubble-tail {
          top: 50%;
          right: -12px;
          transform: translateY(-50%);
          border-top: 10px solid transparent;
          border-bottom: 10px solid transparent;
        }
        .pos-left .speech-bubble.thinking .speech-bubble-tail { border-left: 12px solid #7c3aed; }
        .pos-left .speech-bubble.speaking .speech-bubble-tail { border-left: 12px solid #f59e0b; }

        .pos-left .speech-bubble-tail::after {
          top: -8px;
          right: -9px;
          border-top: 8px solid transparent;
          border-bottom: 8px solid transparent;
        }
        .pos-left .speech-bubble.thinking .speech-bubble-tail::after { border-left: 9px solid #e3f2fd; }
        .pos-left .speech-bubble.speaking .speech-bubble-tail::after { border-left: 9px solid #fef3c7; }

        /* RIGHT TAIL */
        .pos-right .speech-bubble-tail {
          top: 50%;
          left: -12px;
          transform: translateY(-50%);
          border-top: 10px solid transparent;
          border-bottom: 10px solid transparent;
        }
        .pos-right .speech-bubble.thinking .speech-bubble-tail { border-right: 12px solid #7c3aed; }
        .pos-right .speech-bubble.speaking .speech-bubble-tail { border-right: 12px solid #f59e0b; }

        .pos-right .speech-bubble-tail::after {
          top: -8px;
          left: -9px;
          border-top: 8px solid transparent;
          border-bottom: 8px solid transparent;
        }
        .pos-right .speech-bubble.thinking .speech-bubble-tail::after { border-right: 9px solid #e3f2fd; }
        .pos-right .speech-bubble.speaking .speech-bubble-tail::after { border-right: 9px solid #fef3c7; }

        @media (max-width: 640px) {
          .speech-bubble {
            max-width: 280px;
            padding: 12px 15px;
            border-radius: 16px;
          }
          .bubble-text { font-size: 14px; }
          .speech-bubble-wrapper.pos-left { right: calc(50% + 100px); }
          .speech-bubble-wrapper.pos-right { left: calc(50% + 100px); }
        }
      `}</style>
    </AnimatePresence>
  )
}
