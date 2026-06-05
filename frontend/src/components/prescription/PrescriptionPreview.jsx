import React from 'react'

export default function PrescriptionPreview({ file, onAnalyze, onRemove }) {
  if (!file) return null

  const isImage = file.type.startsWith('image/')
  const sizeMB = (file.size / (1024 * 1024)).toFixed(2)
  const previewUrl = isImage ? URL.createObjectURL(file) : null

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  return (
    <div className="prescription-preview">
      <div className="preview-header">
        <h4>Prescription Upload</h4>
        <button className="remove-btn" onClick={onRemove} title="Remove file">×</button>
      </div>
      
      <div className="preview-content">
        <div className="preview-icon">
          {isImage ? (
            <img src={previewUrl} alt="Prescription preview" />
          ) : (
            <div className="pdf-icon">PDF</div>
          )}
        </div>
        
        <div className="file-info">
          <div className="file-name" title={file.name}>{file.name}</div>
          <div className="file-size">{sizeMB} MB</div>
        </div>
      </div>

      <button className="analyze-btn" onClick={onAnalyze}>
        Analyze Prescription
      </button>

      <style>{`
        .prescription-preview {
          position: absolute;
          bottom: 100px;
          right: 24px;
          background: white;
          border: 2px solid #1a1a1a;
          border-radius: 16px;
          padding: 16px;
          width: 280px;
          box-shadow: 6px 6px 0px rgba(0,0,0,0.1);
          z-index: 50;
          animation: slideUp 0.3s ease;
          transform: rotate(1deg);
        }

        .preview-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
          border-bottom: 2px dashed #eee;
          padding-bottom: 8px;
        }

        .preview-header h4 {
          margin: 0;
          font-family: var(--sketch-font, 'Architects Daughter', cursive);
          font-size: 18px;
          color: #1a1a1a;
        }

        .remove-btn {
          background: transparent;
          border: none;
          font-size: 24px;
          line-height: 1;
          color: #999;
          cursor: pointer;
          transition: color 0.2s;
        }

        .remove-btn:hover {
          color: #ef4444;
        }

        .preview-content {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
        }

        .preview-icon {
          width: 48px;
          height: 48px;
          border-radius: 8px;
          overflow: hidden;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #cbd5e1;
        }

        .preview-icon img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .pdf-icon {
          font-weight: bold;
          color: #ef4444;
          font-size: 14px;
        }

        .file-info {
          flex: 1;
          overflow: hidden;
        }

        .file-name {
          font-family: var(--body-font, 'Indie Flower', cursive);
          font-size: 14px;
          color: #1a1a1a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-weight: bold;
        }

        .file-size {
          font-family: var(--body-font, 'Indie Flower', cursive);
          font-size: 12px;
          color: #64748b;
        }

        .analyze-btn {
          width: 100%;
          padding: 10px;
          background: #1a1a1a;
          color: white;
          border: none;
          border-radius: 8px;
          font-family: var(--sketch-font, 'Architects Daughter', cursive);
          font-size: 16px;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .analyze-btn:hover {
          transform: translateY(-2px);
          box-shadow: 2px 2px 0px rgba(0,0,0,0.2);
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) rotate(1deg); }
          to { opacity: 1; transform: translateY(0) rotate(1deg); }
        }
      `}</style>
    </div>
  )
}
