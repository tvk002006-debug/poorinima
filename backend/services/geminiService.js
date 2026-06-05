import { GoogleGenerativeAI } from '@google/generative-ai'

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim()
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim()
const GEMINI_API_VERSION = process.env.GEMINI_API_VERSION?.trim() || 'v1'
const DEFAULT_GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro']

// if (!GEMINI_API_KEY) {
//   throw new Error('GEMINI_API_KEY is not configured in backend/.env')
// }

// Build model list: prefer env var (comma-separated) otherwise fall back to defaults
let GEMINI_MODELS = []
if (GEMINI_MODEL) {
  GEMINI_MODELS = GEMINI_MODEL.split(',').map((m) => m.trim()).filter(Boolean)
} else {
  console.warn('[Gemini] GEMINI_MODEL not set; falling back to default models:', DEFAULT_GEMINI_MODELS)
  GEMINI_MODELS = [...DEFAULT_GEMINI_MODELS]
}

if (GEMINI_MODELS.length === 0) {
  throw new Error('No Gemini model configured. Set GEMINI_MODEL in backend/.env or provide a default model.')
}

let genAI = null;
if (GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(GEMINI_API_KEY)
  console.log('[Gemini] Initialized. Models:', GEMINI_MODELS, 'using apiVersion:', GEMINI_API_VERSION)
} else {
  console.warn('[Gemini] Skipped initialization because GEMINI_API_KEY is not set.')
}

const PRESCRIPTION_EXTRACTION_PROMPT = `You are a medical document reader. Your ONLY job is to READ and EXTRACT information from this prescription image. You are NOT a doctor. You must NOT diagnose, suggest treatment changes, or give medical advice.

Extract ALL visible information and return ONLY valid JSON with this exact schema (no markdown, no explanation, just raw JSON):

{
  "patient": {
    "name": "",
    "age": "",
    "gender": "",
    "weight": ""
  },
  "doctor": {
    "name": "",
    "specialization": "",
    "registration_number": ""
  },
  "hospital": {
    "name": "",
    "address": ""
  },
  "visit": {
    "date": "",
    "diagnosis_text": "",
    "symptoms": []
  },
  "medicines": [
    {
      "name": "",
      "generic_name": "",
      "strength": "",
      "dosage": "",
      "frequency": "",
      "duration": "",
      "timing": "",
      "before_after_food": "",
      "instructions": "",
      "confidence": 0
    }
  ],
  "tests_recommended": [],
  "follow_up_date": "",
  "diet_instructions": [],
  "activity_restrictions": [],
  "doctor_notes": [],
  "warnings": [],
  "confidence_score": 0
}

Rules:
- Use empty string "" for fields not visible in the prescription
- Use empty array [] for list fields not present
- confidence per medicine: 0-100 (how clearly you could read it)
- confidence_score overall: 0-100
- Return ONLY the JSON object, nothing else`

/**
 * Analyse a prescription image or PDF using Gemini Vision
 * @param {Buffer} fileBuffer - raw file bytes
 * @param {string} mimeType - e.g. 'image/jpeg', 'application/pdf'
 * @returns {Promise<object>} structured prescription data
 */
export async function analyzePrescription(fileBuffer, mimeType) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in backend/.env')
  }

  const unsupportedModelError = (err) =>
    err.message?.includes('not supported for generateContent') ||
    err.message?.includes('is not found for API version') ||
    (err.message?.includes('models/') && err.message?.includes('is not found'))

  const imagePart = {
    inlineData: {
      data: fileBuffer.toString('base64'),
      mimeType,
    },
  }

  let lastError = null

  for (const modelName of GEMINI_MODELS) {
    console.log('[Gemini] Trying model:', modelName)
    const model = genAI.getGenerativeModel({ model: modelName })

    try {
      const result = await model.generateContent([PRESCRIPTION_EXTRACTION_PROMPT, imagePart])
      const responseText = result.response?.text?.().trim() || ''

      // Strip markdown code fences if Gemini wraps in ```json ... ```
      const jsonText = responseText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim()

      try {
        const parsed = JSON.parse(jsonText)
        return parsed
      } catch (parseError) {
        console.error('[Gemini] Invalid JSON response from extraction:', {
          responseText,
          jsonText,
          parseError: parseError.message,
        })
        throw new Error('Gemini returned invalid JSON. The prescription may be unreadable, the model output was malformed, or the API response format changed.')
      }
    } catch (error) {
      lastError = error
      console.warn(`[Gemini] Model ${modelName} failed:`, error.message)
      if (unsupportedModelError(error) && modelName !== GEMINI_MODELS[GEMINI_MODELS.length - 1]) {
        continue
      }
      throw error
    }
  }

  if (lastError) {
    if (lastError.message?.includes('GEMINI_API_KEY is not configured')) {
      throw lastError
    }
    if (unsupportedModelError(lastError)) {
      throw new Error(
        `Gemini Vision failed: ${lastError.message}. ` +
        `Check GEMINI_MODEL and GEMINI_API_VERSION in backend/.env and use a supported version such as gemini-2.5-flash or gemini-2.5-pro.`
      )
    }
    throw new Error(`Gemini Vision failed: ${lastError.message}`)
  }
}

/**
 * Generate AI summary from structured prescription
 * @param {object} structured - output of analyzePrescription
 * @returns {object} ai_summary object
 */
export function generateAiSummary(structured) {
  const medicines = structured.medicines || []

  const morning = []
  const afternoon = []
  const night = []
  const precautions = []

  for (const med of medicines) {
    const timing = (med.timing || '').toLowerCase()
    const frequency = (med.frequency || '').toLowerCase()
    const name = med.name || 'Unknown Medicine'
    const dose = med.dosage ? `${name} ${med.dosage}` : name

    // Classify by timing keywords
    if (timing.includes('morning') || timing.includes('am') || frequency.includes('once daily')) {
      morning.push(dose)
    }
    if (timing.includes('afternoon') || timing.includes('noon') || timing.includes('lunch')) {
      afternoon.push(dose)
    }
    if (
      timing.includes('night') ||
      timing.includes('evening') ||
      timing.includes('bedtime') ||
      timing.includes('pm')
    ) {
      night.push(dose)
    }
    // If timing says 'twice' or 'thrice', add to morning + night (or morning + afternoon + night)
    if (frequency.includes('twice') || frequency.includes('bd') || frequency.includes('2 times')) {
      if (!morning.includes(dose)) morning.push(dose)
      if (!night.includes(dose)) night.push(dose)
    }
    if (
      frequency.includes('thrice') ||
      frequency.includes('tds') ||
      frequency.includes('3 times') ||
      frequency.includes('every 8')
    ) {
      if (!morning.includes(dose)) morning.push(dose)
      if (!afternoon.includes(dose)) afternoon.push(dose)
      if (!night.includes(dose)) night.push(dose)
    }

    // Collect important instructions as precautions
    if (med.before_after_food) precautions.push(`${name}: ${med.before_after_food}`)
    if (med.instructions) precautions.push(`${name}: ${med.instructions}`)
  }

  // Add diet/activity restrictions as precautions
  if (structured.diet_instructions?.length) {
    precautions.push(...structured.diet_instructions)
  }
  if (structured.activity_restrictions?.length) {
    precautions.push(...structured.activity_restrictions)
  }

  // Determine treatment duration from medicines
  const durations = medicines
    .map((m) => m.duration)
    .filter(Boolean)
    .map((d) => d.toLowerCase())

  let treatmentDuration = ''
  if (durations.length > 0) {
    // Return the longest duration found
    treatmentDuration = durations.sort((a, b) => {
      const numA = parseInt(a) || 0
      const numB = parseInt(b) || 0
      return numB - numA
    })[0]
  }

  return {
    ai_summary: {
      medicine_count: medicines.length,
      treatment_duration: treatmentDuration,
      morning_medicines: [...new Set(morning)],
      afternoon_medicines: [...new Set(afternoon)],
      night_medicines: [...new Set(night)],
      important_precautions: [...new Set(precautions)].slice(0, 8),
      follow_up_required: !!structured.follow_up_date,
      confidence_score: structured.confidence_score || 0,
    },
  }
}

/**
 * Build a Groq-ready context string from a prescription document
 * @param {object} prescriptionDoc - full MongoDB prescription document
 * @returns {string} system prompt prefix
 */
export function buildPrescriptionContextString(prescriptionDoc) {
  if (!prescriptionDoc) return ''

  const { structured_prescription, ai_summary } = prescriptionDoc

  return `
=== ACTIVE PRESCRIPTION CONTEXT ===
The user has uploaded a medical prescription. Use this information to answer questions accurately.

STRUCTURED PRESCRIPTION DATA:
${JSON.stringify(structured_prescription, null, 2)}

AI SUMMARY:
${JSON.stringify(ai_summary, null, 2)}

CRITICAL RULES:
- Never modify dosage or frequency
- Never diagnose diseases or suggest new medications
- Never recommend stopping a medication
- Always mention uncertainty if confidence_score < 70
- You are an informational assistant, not a doctor
- Always end responses with: "⚕️ Always consult your doctor before making any changes."
=== END PRESCRIPTION CONTEXT ===
`
}

export default {
  analyzePrescription,
  generateAiSummary,
  buildPrescriptionContextString,
}
