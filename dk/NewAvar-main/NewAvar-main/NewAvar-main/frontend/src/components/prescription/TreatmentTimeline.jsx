import React from 'react'

export default function TreatmentTimeline({ aiSummary }) {
  if (!aiSummary) return null

  const { morning_medicines, afternoon_medicines, night_medicines } = aiSummary

  const hasTimeline = 
    (morning_medicines && morning_medicines.length > 0) ||
    (afternoon_medicines && afternoon_medicines.length > 0) ||
    (night_medicines && night_medicines.length > 0)

  if (!hasTimeline) return null

  const renderTimeBlock = (title, icon, medicines, colorClass) => {
    if (!medicines || medicines.length === 0) return null

    return (
      <div className={`timeline-block ${colorClass}`}>
        <div className="time-header">
          <span className="icon">{icon}</span>
          <h4>{title}</h4>
        </div>
        <ul className="med-list">
          {medicines.map((med, idx) => (
            <li key={idx}>
              <span className="bullet">•</span>
              {med}
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="treatment-timeline">
      <h3 className="timeline-title">Treatment Timeline</h3>
      
      <div className="timeline-container">
        {renderTimeBlock('Morning', '☀️', morning_medicines, 'morning-block')}
        {renderTimeBlock('Afternoon', '🍽', afternoon_medicines, 'afternoon-block')}
        {renderTimeBlock('Night', '🌙', night_medicines, 'night-block')}
      </div>

      <style>{`
        .treatment-timeline {
          background: white;
          border: 2px solid #1a1a1a;
          border-radius: 16px;
          padding: 24px;
          margin: 16px 0;
          box-shadow: 4px 4px 0px rgba(0,0,0,0.05);
          font-family: var(--body-font, 'Indie Flower', cursive);
          max-width: 500px;
        }

        .timeline-title {
          margin: 0 0 20px 0;
          font-family: var(--sketch-font, 'Architects Daughter', cursive);
          font-size: 22px;
          color: #1a1a1a;
          text-align: center;
          border-bottom: 2px dashed #eee;
          padding-bottom: 12px;
        }

        .timeline-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: relative;
        }

        .timeline-container::before {
          content: '';
          position: absolute;
          left: 14px;
          top: 10px;
          bottom: 10px;
          width: 2px;
          background: #cbd5e1;
          z-index: 0;
        }

        .timeline-block {
          position: relative;
          z-index: 1;
          padding-left: 40px;
        }

        .time-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }

        .time-header .icon {
          position: absolute;
          left: 0;
          width: 30px;
          height: 30px;
          background: white;
          border: 2px solid #1a1a1a;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          z-index: 2;
        }

        .time-header h4 {
          margin: 0;
          font-size: 18px;
          font-weight: bold;
        }

        .morning-block h4 { color: #d97706; }
        .morning-block .icon { border-color: #d97706; }

        .afternoon-block h4 { color: #059669; }
        .afternoon-block .icon { border-color: #059669; }

        .night-block h4 { color: #4338ca; }
        .night-block .icon { border-color: #4338ca; }

        .med-list {
          list-style: none;
          padding: 0;
          margin: 0;
          background: #f8fafc;
          border-radius: 8px;
          padding: 12px;
          border: 1px solid #e2e8f0;
        }

        .med-list li {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-bottom: 6px;
          font-size: 16px;
          color: #1e293b;
        }

        .med-list li:last-child {
          margin-bottom: 0;
        }

        .med-list .bullet {
          color: #94a3b8;
          font-weight: bold;
        }
      `}</style>
    </div>
  )
}
