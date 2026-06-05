import React, { useEffect, useRef } from 'react'

function ChatHistory({ messages }) {
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages]) // We might need to scroll as text types, but let's just trigger on message array change. Wait, scrolling during typing is better. We'll handle it inside TypewriterText.

  const formatTime = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  // A simple typewriter component
  const TypewriterText = ({ text, animate, onType }) => {
    const [displayedText, setDisplayedText] = React.useState(animate ? '' : text)
    const onTypeRef = React.useRef(onType)
    onTypeRef.current = onType

    React.useEffect(() => {
      if (!animate) {
        setDisplayedText(text)
        return
      }

      let i = 0
      const timer = setInterval(() => {
        i++
        setDisplayedText(text.slice(0, i))
        if (onTypeRef.current) onTypeRef.current()
        if (i >= text.length) {
          clearInterval(timer)
        }
      }, 25) // ~25ms per char is a good reading/speaking speed

      return () => clearInterval(timer)
    }, [text, animate])

    return <span>{displayedText}</span>
  }

  return (
    <div
      ref={scrollRef}
      className="ch-scroll"
    >
      {messages.length === 0 ? (
        <div className="ch-empty">
          <div className="ch-empty-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <p className="ch-empty-text">Your conversations will appear here.</p>
          <div className="ch-suggestions">
            {['what is thalassemia', 'about covid 19', 'tips to loss fat', 'What can you do?'].map((prompt) => (
              <button
                key={prompt}
                className="ch-suggestion-btn"
                onClick={() => window.dispatchEvent(new CustomEvent('send-prompt', { detail: prompt }))}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="ch-messages">
          {messages.map((message, index) => {
            const isUser = message.role === 'user'
            return (
              <div key={index} className={`ch-row ${isUser ? 'ch-row--user' : 'ch-row--ai'}`}>
                {!isUser && (
                  <div className="ch-sparkle">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
                    </svg>
                  </div>
                )}
                <div className="ch-bubble-wrap">
                  <div className={`ch-bubble ${isUser ? 'ch-bubble--user' : 'ch-bubble--ai'}`}>
                    {isUser ? (
                      message.content
                    ) : (
                      <TypewriterText 
                        text={message.content} 
                        animate={!message.isHistorical && index === messages.length - 1} 
                        onType={() => {
                          if (scrollRef.current) {
                            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
                          }
                        }}
                      />
                    )}
                  </div>
                  <div className="ch-meta">
                    <span className="ch-time">{formatTime()}</span>
                    {isUser && <span className="ch-check">✓</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <style>{`
        .ch-scroll {
          flex: 1;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          padding: 24px 20px;
          gap: 4px;
          background: #faf8f5;
        }

        .ch-scroll::-webkit-scrollbar { width: 4px; }
        .ch-scroll::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.08); border-radius: 99px; }

        .ch-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          text-align: center;
          color: #bbb;
          padding: 40px 20px;
        }

        .ch-empty-icon { color: #ccc; }

        .ch-empty-text {
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          color: #999;
          margin: 0;
        }

        .ch-suggestions {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          max-width: 480px;
          margin-top: 8px;
        }

        .ch-suggestion-btn {
          padding: 8px 16px;
          background: #fff;
          border: 1px solid #e8e8e8;
          border-radius: 9999px;
          font-family: 'Inter', sans-serif;
          font-size: 13px;
          color: #444;
          cursor: pointer;
          transition: all 0.15s;
        }

        .ch-suggestion-btn:hover {
          background: #f3f0ff;
          border-color: #c4b5fd;
          color: #6236ff;
        }

        .ch-messages {
          display: flex;
          flex-direction: column;
          gap: 16px;
          max-width: 780px;
          margin: 0 auto;
          width: 100%;
        }

        .ch-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
        }

        .ch-row--ai {
          align-self: flex-start;
          max-width: 75%;
        }

        .ch-row--user {
          align-self: flex-end;
          flex-direction: row-reverse;
          max-width: 75%;
        }

        .ch-sparkle {
          color: #7c3aed;
          flex-shrink: 0;
          margin-top: 14px;
        }

        .ch-bubble-wrap {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .ch-bubble {
          padding: 14px 18px;
          border-radius: 18px;
          font-family: 'Inter', sans-serif;
          font-size: 15px;
          line-height: 1.6;
          color: #1a1a1a;
        }

        .ch-bubble--ai {
          background: #ffffff;
          border: 1px solid #ebebeb;
          border-radius: 4px 18px 18px 18px;
          box-shadow: 0 1px 4px rgba(0,0,0,0.04);
        }

        .ch-bubble--user {
          background: #ede8ff;
          border-radius: 18px 4px 18px 18px;
        }

        .ch-meta {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 0 4px;
        }

        .ch-row--user .ch-meta {
          justify-content: flex-end;
        }

        .ch-time {
          font-family: 'Inter', sans-serif;
          font-size: 11px;
          color: #aaa;
        }

        .ch-check {
          font-size: 13px;
          color: #7c3aed;
        }
      `}</style>
    </div>
  )
}

export default React.memo(ChatHistory)
