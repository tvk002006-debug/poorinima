import React from 'react'

export default function PrescriptionAnalysisLoader({ isVisible }) {
  if (!isVisible) return null

  return (
    <div className="prescription-loader-overlay">
      <div className="prescription-loader-card">
        <div className="loader-icon-container">
          <div className="pulse-ring"></div>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <path d="M9 15h6"></path>
            <path d="M9 11h6"></path>
            <circle cx="12" cy="13" r="5" fill="rgba(59, 130, 246, 0.2)" stroke="none"></circle>
          </svg>
        </div>
        
        <h3 className="loader-title">Analyzing Prescription</h3>
        
        <div className="loader-steps">
          <div className="step active">Reading document...</div>
          <div className="step waiting">Extracting medicines...</div>
          <div className="step waiting">Building medical context...</div>
        </div>
      </div>

      <style>{`
        .prescription-loader-overlay {
          position: absolute;
          inset: 0;
          background: rgba(255, 252, 245, 0.85);
          backdrop-filter: blur(4px);
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: fadeIn 0.3s ease;
        }

        .prescription-loader-card {
          background: white;
          border: 2px solid #1a1a1a;
          border-radius: 20px;
          padding: 32px 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          box-shadow: 8px 8px 0px rgba(0,0,0,0.1);
          transform: rotate(-1deg);
        }

        .loader-icon-container {
          position: relative;
          width: 64px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f0f4ff;
          border-radius: 50%;
          border: 2px solid #1a1a1a;
          margin-bottom: 20px;
        }

        .pulse-ring {
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 2px solid #3b82f6;
          animation: pulse 1.5s infinite;
        }

        .loader-title {
          font-family: var(--sketch-font, 'Architects Daughter', cursive);
          font-size: 24px;
          margin: 0 0 20px 0;
          color: #1a1a1a;
        }

        .loader-steps {
          display: flex;
          flex-direction: column;
          gap: 12px;
          width: 100%;
        }

        .step {
          font-family: var(--body-font, 'Indie Flower', cursive);
          font-size: 18px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .step::before {
          content: '';
          width: 12px;
          height: 12px;
          border-radius: 50%;
          border: 2px solid #1a1a1a;
        }

        .step.active {
          color: #1a1a1a;
          font-weight: bold;
        }

        .step.active::before {
          background: #3b82f6;
          animation: blink 1s infinite;
        }

        .step.waiting {
          color: #666;
        }

        .step.waiting::before {
          background: transparent;
        }

        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(1.5); opacity: 0; }
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  )
}
