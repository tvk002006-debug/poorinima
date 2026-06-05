import React from 'react'

export default function PrescriptionChatContext({ prescription, onOpenDetails, onClear }) {
  if (!prescription) return null

  const medicineCount = prescription.ai_summary?.medicine_count || 0

  return (
    <div className="prescription-context-strip">
      <div className="context-info">
        <div className="icon">📄</div>
        <div className="details">
          <span className="filename">Prescription Loaded</span>
          <span className="meta">{medicineCount} medicine{medicineCount === 1 ? '' : 's'} found</span>
        </div>
      </div>

      <div className="actions">
        <button className="view-btn" onClick={onOpenDetails}>View details</button>
        <button className="clear-btn" onClick={onClear} title="Clear Prescription">×</button>
      </div>

      <style>{`
        .prescription-context-strip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          background: #f8fafc;
          border: 2px solid #1a1a1a;
          border-radius: 16px;
          padding: 14px 18px;
          margin-bottom: 16px;
          box-shadow: 2px 2px 0px rgba(0,0,0,0.05);
        }

        .context-info {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .context-info .icon {
          font-size: 22px;
        }

        .context-info .details {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .context-info .filename {
          font-family: var(--sketch-font, 'Architects Daughter', cursive);
          font-size: 16px;
          color: #1a1a1a;
          font-weight: bold;
        }

        .context-info .meta {
          font-family: var(--body-font, 'Indie Flower', cursive);
          font-size: 13px;
          color: #475569;
        }

        .actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .view-btn,
        .clear-btn {
          border: 2px solid #1a1a1a;
          border-radius: 999px;
          padding: 10px 16px;
          font-family: var(--sketch-font, 'Architects Daughter', cursive);
          font-size: 14px;
          background: white;
          color: #1a1a1a;
          cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease;
        }

        .view-btn:hover,
        .clear-btn:hover {
          transform: translateY(-1px);
          background: #f1f5f9;
        }

        .clear-btn {
          min-width: 44px;
          padding-left: 12px;
          padding-right: 12px;
        }

        @media (max-width: 768px) {
          .prescription-context-strip {
            flex-wrap: wrap;
            justify-content: space-between;
          }

          .actions {
            width: 100%;
            justify-content: flex-end;
          }
        }
      `}</style>
    </div>
  )
}
