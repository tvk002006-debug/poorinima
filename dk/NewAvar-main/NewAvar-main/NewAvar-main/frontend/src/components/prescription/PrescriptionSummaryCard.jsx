import React from 'react'

export default function PrescriptionSummaryCard({ summary, date }) {
  if (!summary) return null

  const isLowConfidence = summary.confidence_score < 70
  const formattedDate = new Date(date).toLocaleDateString()

  return (
    <div className="prescription-summary-card">
      <div className="summary-header">
        <div className="summary-title">
          <span className="icon">📋</span>
          <h4>Prescription Summary</h4>
        </div>
        <span className="date">{formattedDate}</span>
      </div>

      <div className="summary-grid">
        <div className="summary-stat">
          <span className="label">Medicines</span>
          <span className="value">{summary.medicine_count || 0}</span>
        </div>
        
        <div className="summary-stat">
          <span className="label">Duration</span>
          <span className="value">{summary.treatment_duration || 'Not specified'}</span>
        </div>

        <div className="summary-stat">
          <span className="label">Follow Up</span>
          <span className={`value ${summary.follow_up_required ? 'required' : ''}`}>
            {summary.follow_up_required ? 'Required' : 'None'}
          </span>
        </div>

        <div className="summary-stat">
          <span className="label">Confidence</span>
          <div className="confidence-wrapper">
            <span className={`value ${isLowConfidence ? 'low' : 'high'}`}>
              {summary.confidence_score}%
            </span>
            {isLowConfidence && <span className="warning-icon" title="Low confidence extraction">⚠️</span>}
          </div>
        </div>
      </div>

      {isLowConfidence && (
        <div className="low-confidence-warning">
          ⚠️ Some medicines could not be identified clearly. Please verify with your doctor or pharmacist.
        </div>
      )}

      <div className="disclaimer">
        This information is for educational purposes only and does not replace professional medical advice.
      </div>

      <style>{`
        .prescription-summary-card {
          background: white;
          border: 2px solid #1a1a1a;
          border-radius: 16px;
          padding: 20px;
          margin: 16px 0;
          box-shadow: 4px 4px 0px rgba(0,0,0,0.05);
          font-family: var(--body-font, 'Indie Flower', cursive);
          max-width: 500px;
        }

        .summary-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 2px dashed #eee;
        }

        .summary-title {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .summary-title h4 {
          margin: 0;
          font-family: var(--sketch-font, 'Architects Daughter', cursive);
          font-size: 20px;
          color: #1a1a1a;
        }

        .summary-title .icon {
          font-size: 20px;
        }

        .summary-header .date {
          font-size: 14px;
          color: #666;
        }

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
          margin-bottom: 16px;
        }

        .summary-stat {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .summary-stat .label {
          font-size: 14px;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .summary-stat .value {
          font-size: 18px;
          font-weight: bold;
          color: #1a1a1a;
        }

        .summary-stat .value.required {
          color: #eab308;
        }

        .summary-stat .value.low {
          color: #ef4444;
        }

        .summary-stat .value.high {
          color: #22c55e;
        }

        .confidence-wrapper {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .warning-icon {
          font-size: 16px;
        }

        .low-confidence-warning {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
          padding: 12px;
          border-radius: 8px;
          font-size: 14px;
          margin-bottom: 16px;
          line-height: 1.4;
        }

        .disclaimer {
          font-size: 12px;
          color: #888;
          text-align: center;
          font-style: italic;
          padding-top: 12px;
          border-top: 1px solid #eee;
        }
      `}</style>
    </div>
  )
}
