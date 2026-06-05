import React from 'react'

export default function MedicineCard({ medicine }) {
  if (!medicine) return null

  const getConfidenceColor = (score) => {
    if (score >= 90) return '#22c55e'
    if (score >= 70) return '#eab308'
    return '#ef4444'
  }

  const confidenceColor = getConfidenceColor(medicine.confidence || 0)

  return (
    <div className="medicine-card">
      <div className="med-header">
        <div className="med-title">
          <span className="icon">💊</span>
          <h4>{medicine.name || 'Unknown Medicine'} {medicine.strength && <span className="strength">{medicine.strength}</span>}</h4>
        </div>
        <div className="confidence-indicator" title={`Extraction Confidence: ${medicine.confidence || 0}%`}>
          <div className="confidence-dot" style={{ background: confidenceColor }}></div>
        </div>
      </div>

      {medicine.generic_name && (
        <div className="generic-name">({medicine.generic_name})</div>
      )}

      <div className="med-details-grid">
        {medicine.dosage && (
          <div className="med-detail">
            <span className="label">Dosage</span>
            <span className="value">{medicine.dosage}</span>
          </div>
        )}
        
        {medicine.frequency && (
          <div className="med-detail">
            <span className="label">Frequency</span>
            <span className="value">{medicine.frequency}</span>
          </div>
        )}
        
        {medicine.duration && (
          <div className="med-detail">
            <span className="label">Duration</span>
            <span className="value">{medicine.duration}</span>
          </div>
        )}
        
        {medicine.before_after_food && (
          <div className="med-detail full-width">
            <span className="label">Instructions</span>
            <span className="value highlight">{medicine.before_after_food}</span>
          </div>
        )}
      </div>

      <style>{`
        .medicine-card {
          background: #fff;
          border: 2px solid #1a1a1a;
          border-radius: 12px;
          padding: 16px;
          margin: 12px 0;
          box-shadow: 3px 3px 0px rgba(0,0,0,0.05);
          font-family: var(--body-font, 'Indie Flower', cursive);
          width: 100%;
          max-width: 100%;
          transition: transform 0.2s;
        }

        .medicine-card:hover {
          transform: translateY(-2px);
          box-shadow: 5px 5px 0px rgba(0,0,0,0.08);
        }

        .med-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 4px;
        }

        .med-title {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .med-title h4 {
          margin: 0;
          font-size: 18px;
          color: #1a1a1a;
          font-weight: bold;
        }

        .med-title .strength {
          color: #666;
          font-weight: normal;
          font-size: 16px;
        }

        .generic-name {
          font-size: 14px;
          color: #888;
          margin-bottom: 12px;
          margin-left: 32px;
          font-style: italic;
        }

        .confidence-indicator {
          padding: 4px;
        }

        .confidence-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          border: 1px solid rgba(0,0,0,0.2);
        }

        .med-details-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
          background: #f8fafc;
          padding: 12px;
          border-radius: 8px;
          border: 1px dashed #cbd5e1;
        }

        .med-detail {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .med-detail.full-width {
          grid-column: 1 / -1;
        }

        .med-detail .label {
          font-size: 12px;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .med-detail .value {
          font-size: 16px;
          color: #0f172a;
        }

        .med-detail .value.highlight {
          color: #2563eb;
          font-weight: bold;
        }
      `}</style>
    </div>
  )
}
