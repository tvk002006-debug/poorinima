import Tesseract from 'tesseract.js';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const GROQ_MODEL = 'llama-3.3-70b-versatile';

/**
 * Perform OCR on a buffer and use Groq to structure the parsed data
 */
export async function analyzePrescriptionLocally(buffer) {
  try {
    console.log('[Prescription Analyzer] Starting OCR...');
    
    // 1. Run OCR using Tesseract
    const { data: { text } } = await Tesseract.recognize(
      buffer,
      'eng',
      { logger: m => console.log(`[OCR] ${m.status} ${Math.round(m.progress * 100)}%`) }
    );
    
    console.log('[Prescription Analyzer] OCR Complete. Extracted Text Length:', text.length);
    
    if (!text || text.trim().length === 0) {
      throw new Error('No text found in the prescription image.');
    }

    // 2. Pass OCR text to Groq to extract structured JSON
    console.log('[Prescription Analyzer] Structuring with Groq...');
    
    const prompt = `You are an expert pharmacist AI. Analyze the following OCR text extracted from a medical prescription.
Extract the relevant details and return ONLY a valid JSON object matching this exact schema:

{
  "medicines": ["list of medicine names"],
  "dosage": ["list of dosages corresponding to medicines"],
  "frequency": ["list of frequencies corresponding to medicines"],
  "warnings": ["list of any warnings or side effects typically associated with these medicines"],
  "summary": "A 1-2 sentence conversational summary explaining what the prescription is for."
}

Do not include any markdown formatting like \`\`\`json. Return just the raw JSON object.

OCR TEXT:
"""
${text}
"""
`;

    const response = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: GROQ_MODEL,
      temperature: 0.1,
    });

    const rawResponse = response.choices[0]?.message?.content || '{}';
    let structuredData;
    
    try {
      // Clean up in case the model returns markdown code blocks despite instructions
      const cleaned = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
      structuredData = JSON.parse(cleaned);
    } catch (e) {
      console.error('[Prescription Analyzer] Failed to parse JSON from Groq:', rawResponse);
      // Fallback
      structuredData = {
        medicines: [],
        dosage: [],
        frequency: [],
        warnings: [],
        summary: "I'm having trouble clearly reading this prescription. Please consult a human pharmacist.",
        raw_text: text
      };
    }
    
    // Add raw text for debugging/reference
    structuredData.raw_text = text;

    return structuredData;
  } catch (error) {
    console.error('[Prescription Analyzer Error]', error);
    throw error;
  }
}
