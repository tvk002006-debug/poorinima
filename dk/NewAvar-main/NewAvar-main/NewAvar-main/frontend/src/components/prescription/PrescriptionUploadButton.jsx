import React, { useRef } from 'react'

export default function PrescriptionUploadButton({ onUpload, disabled }) {
  const fileInputRef = useRef(null)

  const handleClick = () => {
    if (!disabled) {
      fileInputRef.current?.click()
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      alert('File is too large. Maximum size is 10 MB.')
      e.target.value = ''
      return
    }

    alert('Step 1: File selected - ' + file.name + ' (' + file.size + ' bytes)')
    try {
      onUpload(file)
    } catch (err) {
      alert('Error in onUpload call: ' + err.message)
    }
    // Delay clearing the input just in case
    setTimeout(() => { e.target.value = '' }, 500)
  }

  return (
    <div className="upload-btn-wrapper">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/jpeg, image/png, image/webp, application/pdf, .jpg, .jpeg, .png, .webp, .pdf"
        style={{ display: 'none' }}
      />
      <button
        onClick={handleClick}
        disabled={disabled}
        title="Upload Prescription"
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: disabled ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'inherit',
          opacity: disabled ? 0.5 : 1,
          width: '100%',
          height: '100%',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
        </svg>
      </button>
    </div>
  )
}
