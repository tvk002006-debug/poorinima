import React from 'react'
import PrescriptionSummaryCard from './PrescriptionSummaryCard'
import MedicineCard from './MedicineCard'
import TreatmentTimeline from './TreatmentTimeline'

export default function PrescriptionDetailsDrawer({ prescription, isOpen, onClose, onClear }) {
  if (!prescription) return null

  const medicines = prescription.structured_prescription?.medicines || []
  const precautions = prescription.ai_summary?.important_precautions || []
  const medicineCount = medicines.length

  return (
    <>
      <div
        className={`prescription-drawer-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
      />

      <aside className={`prescription-drawer ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
        <div className="drawer-header">
          <div>
            <p className="drawer-label">Prescription Details</p>
            <h2>{medicineCount} medicine{medicineCount === 1 ? '' : 's'} found</h2>
          </div>
          <button className="drawer-close" onClick={onClose} aria-label="Close details">
            ×
          </button>
        </div>

        <div className="drawer-scroll">
          <div className="drawer-section">
            <PrescriptionSummaryCard summary={prescription.ai_summary} date={prescription.uploadedAt} />
          </div>

          <div className="drawer-section">
            <TreatmentTimeline aiSummary={prescription.ai_summary} />
          </div>

          <div className="drawer-section drawer-medicines">
            <div className="section-heading">
              <h3>Medicine Cards</h3>
              <p>{medicineCount} item{medicineCount === 1 ? '' : 's'} from your prescription</p>
            </div>
            <div className="medicine-list">
              {medicines.map((med, idx) => (
                <MedicineCard key={idx} medicine={med} />
              ))}
            </div>
          </div>

          {precautions.length > 0 && (
            <div className="drawer-section">
              <div className="section-heading">
                <h3>Precautions</h3>
              </div>
              <ul className="precautions-list">
                {precautions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="drawer-footer">
          <button className="drawer-clear-btn" onClick={onClear}>Clear Prescription</button>
        </div>

        <style>{`
          .prescription-drawer-backdrop {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.4);
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.25s ease;
            z-index: 50;
          }

          .prescription-drawer-backdrop.open {
            opacity: 1;
            pointer-events: auto;
          }

          .prescription-drawer {
            background: #fffcf5;
            border: 2px solid #1a1a1a;
            border-radius: 24px;
            box-shadow: 14px 14px 0px rgba(0,0,0,0.08);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            min-height: 0;
            z-index: 60;
            transition: transform 0.3s ease;
          }

          .drawer-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 16px;
            padding: 24px;
            border-bottom: 2px solid #e5e7eb;
            background: white;
          }

          .drawer-label {
            margin: 0 0 8px;
            color: #64748b;
            font-size: 13px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
          }

          .drawer-header h2 {
            margin: 0;
            font-size: 26px;
            line-height: 1.1;
            color: #1a1a1a;
            max-width: 260px;
          }

          .drawer-close {
            width: 44px;
            height: 44px;
            background: #1a1a1a;
            color: #fffcf5;
            border: none;
            border-radius: 50%;
            font-size: 24px;
            line-height: 1;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 4px 4px 0px rgba(0,0,0,0.06);
          }

          .drawer-scroll {
            flex: 1;
            overflow-y: auto;
            min-height: 0;
            padding: 20px 24px 12px;
            display: flex;
            flex-direction: column;
            gap: 24px;
          }

          .drawer-section {
            display: flex;
            flex-direction: column;
            gap: 16px;
          }

          .drawer-medicines .medicine-list {
            display: flex;
            flex-direction: column;
            gap: 14px;
          }

          .section-heading {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .section-heading h3 {
            margin: 0;
            font-size: 20px;
            color: #1a1a1a;
          }

          .section-heading p {
            margin: 0;
            font-size: 14px;
            color: #475569;
          }

          .precautions-list {
            margin: 0;
            padding: 0;
            list-style: none;
            display: flex;
            flex-direction: column;
            gap: 10px;
          }

          .precautions-list li {
            padding: 14px;
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            color: #0f172a;
            font-size: 15px;
            line-height: 1.5;
          }

          .drawer-footer {
            padding: 16px 24px 24px;
            border-top: 2px solid #e5e7eb;
            background: white;
            display: flex;
            justify-content: flex-end;
          }

          .drawer-clear-btn {
            padding: 12px 24px;
            border: 2px solid #1a1a1a;
            background: white;
            color: #1a1a1a;
            border-radius: 999px;
            font-family: var(--sketch-font, 'Architects Daughter', cursive);
            font-size: 16px;
            cursor: pointer;
            box-shadow: 4px 4px 0px rgba(0,0,0,0.05);
          }

          @media (min-width: 1024px) {
            .prescription-drawer-backdrop {
              display: none;
            }

            .prescription-drawer {
              position: relative;
              width: 380px;
              transform: translateX(0);
              height: auto;
              max-height: calc(100vh - 48px);
            }
          }

          @media (max-width: 1023px) {
            .prescription-drawer {
              position: fixed;
              top: 0;
              right: 0;
              bottom: 0;
              width: min(420px, 90vw);
              max-height: 100vh;
              transform: translateX(100%);
            }

            .prescription-drawer.open {
              transform: translateX(0);
            }
          }

          @media (max-width: 768px) {
            .prescription-drawer {
              top: auto;
              right: 0;
              bottom: 0;
              width: 100vw;
              height: 85vh;
              border-radius: 24px 24px 0 0;
              transform: translateY(100%);
            }

            .prescription-drawer.open {
              transform: translateY(0);
            }
          }
        `}</style>
      </aside>
    </>
  )
}
