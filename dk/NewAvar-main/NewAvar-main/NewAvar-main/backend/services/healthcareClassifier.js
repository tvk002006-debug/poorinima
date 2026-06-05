export function isHealthcareQuery(message) {
  if (!message || typeof message !== 'string') return true;

  const lowerMessage = message.toLowerCase();

  // Basic conversation starters/greetings should be allowed
  const greetings = ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'who are you', 'what can you do', 'help'];
  if (greetings.includes(lowerMessage.trim())) {
    return true;
  }

  // Comprehensive list of healthcare-related keywords
  const healthcareKeywords = [
    'disease', 'diagnosis', 'symptom', 'treatment', 'treat', 'treated', 'doctor', 'patient', 
    'medicine', 'drug', 'prescription', 'prescribe', 'hospital', 'surgery', 'blood', 
    'clinical trial', 'cardiology', 'oncology', 'neurology', 'pediatrics',
    'health', 'pain', 'sick', 'ill', 'fever', 'cough', 'cancer', 'heart', 
    'brain', 'nerve', 'child', 'baby', 'pharmacy', 'therapy', 'medical', 
    'pill', 'vaccine', 'virus', 'bacteria', 'infection', 'syndrome', 
    'clinic', 'nurse', 'physician', 'dose', 'dosage', 'side effect', 'hypertension', 'diabetes',
    'x-ray', 'scan', 'cure'
  ];

  // Check if any keyword is in the message
  for (const keyword of healthcareKeywords) {
    if (lowerMessage.includes(keyword)) {
      return true; // Likely a healthcare query
    }
  }

  const isMedical = healthcareKeywords.some(keyword => lowerMessage.includes(keyword));

  console.log(`[Healthcare Classifier] Checking message: "${message}"`);
  console.log(`[Healthcare Classifier] Is medical: ${isMedical}`);

  if (isMedical) {
    return true;
  }

  // If we reach here, no medical keywords were found. 
  // It's not a greeting, and it has no medical keywords, so it's unrelated.
  console.log(`[Healthcare Classifier] Rejecting unrelated message: "${message}"`);
  return false;
}
