export function isHealthcareQuery(message) {
  // We rely on the LLM's system prompt to redirect non-healthcare queries.
  // The LLM is much better at understanding context and medical terminology
  // (like 'thalassemia') than a hardcoded list of keywords.
  return true;
}
