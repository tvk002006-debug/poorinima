import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../medical-data');

let knowledgeChunks = [];

function loadKnowledgeBase() {
  try {
    if (!fs.existsSync(DATA_DIR)) return;
    
    const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.txt'));
    knowledgeChunks = [];
    
    for (const file of files) {
      const content = fs.readFileSync(path.join(DATA_DIR, file), 'utf8');
      
      // Simple chunking by double newlines or paragraphs
      const chunks = content.split('\n\n').filter(c => c.trim().length > 0);
      for (const chunk of chunks) {
        knowledgeChunks.push({
          source: file,
          content: chunk.trim()
        });
      }
    }
    console.log(`[RAG] Loaded ${knowledgeChunks.length} knowledge chunks from ${files.length} files.`);
  } catch (error) {
    console.error('[RAG] Error loading medical knowledge base:', error);
  }
}

// Load on startup
loadKnowledgeBase();

/**
 * Simple keyword-based similarity search
 */
export function getRelevantKnowledge(query, topK = 3) {
  if (!query || typeof query !== 'string' || knowledgeChunks.length === 0) {
    return '';
  }

  const queryTokens = query.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(t => t.length > 2);
  if (queryTokens.length === 0) return '';

  // Score chunks based on keyword matching
  const scoredChunks = knowledgeChunks.map(chunk => {
    let score = 0;
    const chunkLower = chunk.content.toLowerCase();
    
    for (const token of queryTokens) {
      if (chunkLower.includes(token)) {
        score += 1;
      }
    }
    
    return { ...chunk, score };
  });

  // Sort by score descending and take topK
  const topChunks = scoredChunks
    .filter(c => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  if (topChunks.length === 0) return '';

  let contextString = 'RETRIEVED MEDICAL KNOWLEDGE:\n';
  for (const chunk of topChunks) {
    contextString += `- ${chunk.content} (Source: ${chunk.source})\n`;
  }
  
  return contextString;
}
