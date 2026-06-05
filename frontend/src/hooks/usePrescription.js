import { useState, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3005'

export default function usePrescription() {
  const { token, isGuest } = useAuth()
  const [activePrescription, setActivePrescription] = useState(null)
  const [uploadState, setUploadState] = useState('idle') // idle | uploading | ready | error
  const [uploadError, setUploadError] = useState(null)

  const uploadPrescription = useCallback(async (file) => {
    if (!token && !isGuest()) {
      console.error('[Prescription] Authentication token missing.')
      return
    }

    setUploadState('uploading')
    setUploadError(null)

    const formData = new FormData()
    formData.append('prescription', file)

    try {
      const headers = {}
      // If running as guest, send explicit 'null' token which backend treats as guest
      if (token) headers.Authorization = `Bearer ${token}`
      else if (isGuest()) headers.Authorization = `Bearer null`

      const response = await fetch(`${API_URL}/api/prescriptions/upload`, {
        method: 'POST',
        headers,
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload prescription')
      }

      setActivePrescription(data.prescription)
      setUploadState('ready')
      // alert('Upload success!')
      return data.prescription
    } catch (error) {
      console.error('[Prescription Hook]', error)
      setUploadError(error.message)
      setUploadState('error')
      throw error
    }
  }, [token])

  const clearPrescription = useCallback(() => {
    setActivePrescription(null)
    setUploadState('idle')
    setUploadError(null)
  }, [])

  return {
    activePrescription,
    uploadState,
    uploadError,
    uploadPrescription,
    clearPrescription
  }
}
