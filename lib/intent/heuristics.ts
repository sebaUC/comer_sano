import type { IntentWithAmbiguous, HeuristicResult } from './types';

/**
 * Intent Heuristics
 *
 * NOTE: MENU detection has been REMOVED from this module.
 * Menus are ONLY triggered via explicit UI action (button), never by natural language.
 * The chat API handles menu requests by redirecting to the menu button.
 *
 * This module now only distinguishes between:
 * - QA: Nutrition questions (processed normally)
 * - OFF_TOPIC: Non-nutrition questions (rejected)
 */

// Patterns for OFF_TOPIC intent (high confidence)
const OFF_TOPIC_PATTERNS: { pattern: RegExp; description: string }[] = [
  // Programming/Tech
  { pattern: /\b(codigo|código|programar?|software|bug|error|javascript|python|java|typescript|react|html|css|api|database|servidor|backend|frontend)\b/i, description: 'programming terms' },
  { pattern: /\b(como\s+(programo|codifico|desarrollo|implemento))\b/i, description: 'how to program' },

  // Politics
  { pattern: /\b(politica|política|elecciones?|presidente|gobierno|partido\s+politico|congreso|senado|diputados?)\b/i, description: 'politics' },

  // Entertainment/Sports (non-health related)
  { pattern: /\b(futbol|fútbol|basketball|baloncesto|partido\s+de|goles?|campeonato|mundial|liga)\b/i, description: 'sports' },
  { pattern: /\b(pelicula|película|serie|netflix|actor|actriz|cine|teatro)\b/i, description: 'entertainment' },

  // Random/Off-topic
  { pattern: /\b(chiste|broma|cuéntame\s+algo|historia\s+graciosa)\b/i, description: 'jokes/stories' },
  { pattern: /\b(clima|tiempo|lluvia|sol|temperatura)\s+(hoy|mañana|esta\s+semana)/i, description: 'weather' },
  { pattern: /\b(viajes?|turismo|hotel|vuelos?|aeropuerto)\b/i, description: 'travel' },

  // Finance (non-health)
  { pattern: /\b(acciones|bolsa|inversiones?|bitcoin|crypto|criptomonedas?)\b/i, description: 'finance' },

  // Explicit off-topic requests
  { pattern: /\b(quien\s+gano|quién\s+ganó|resultado\s+de)\b/i, description: 'results/who won' },
];

// Patterns that suggest QA intent (nutrition-related questions)
const QA_PATTERNS: { pattern: RegExp; description: string }[] = [
  { pattern: /\b(evidencia|estudios?|investigación|investigacion|paper|artículo|articulo)\s+(sobre|de|del|muestra|dice|indica)/i, description: 'evidence question' },
  { pattern: /\b(que|qué)\s+(dice|muestra|indica)\s+(la\s+)?(evidencia|ciencia|investigación)/i, description: 'what does evidence say' },
  { pattern: /\b(es\s+(malo|bueno|saludable|perjudicial|beneficioso)|hace\s+(daño|bien))\s+.{0,20}(comer|consumir|tomar|beber)/i, description: 'is it good/bad to eat' },
  { pattern: /\b(efectos?|consecuencias?|impacto|beneficios?|riesgos?)\s+(del?|de\s+la?)\s+\w+/i, description: 'effects of' },
  { pattern: /\b(cuáles?|cuales?|qué|que)\s+son\s+(los\s+)?(efectos?|beneficios?|riesgos?|propiedades)/i, description: 'what are the effects' },
  { pattern: /\b(relación|relacion|conexión|conexion)\s+entre\s+.{0,30}(salud|enfermedad|obesidad|diabetes|corazón|cardiovascular)/i, description: 'relationship between' },
  { pattern: /\b(por\s*qué|porque|como)\s+(el|la|los|las)\s+\w+\s+(causa|provoca|afecta|influye)/i, description: 'why does X cause' },
  { pattern: /\b(azúcar|azucar|grasa|sodio|sal|carbohidratos?|proteína|proteina|fibra|vitamina)\b/i, description: 'nutrient terms' },
  { pattern: /\b(diabetes|obesidad|cardiovascular|colesterol|presión\s+arterial|hipertensión|hipertension)\b/i, description: 'health conditions' },
];

/**
 * Count words in a string
 */
function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
}

/**
 * Check if any pattern matches the input
 */
function matchPatterns(
  input: string,
  patterns: { pattern: RegExp; description: string }[]
): { matched: boolean; description?: string } {
  for (const { pattern, description } of patterns) {
    if (pattern.test(input)) {
      return { matched: true, description };
    }
  }
  return { matched: false };
}

/**
 * Detect intent using heuristics (Layer 1)
 * Returns AMBIGUOUS if no clear pattern matches
 *
 * NOTE: MENU intent is NOT detected here.
 * Menu generation is ONLY triggered via UI button.
 */
export function detectIntentHeuristic(input: string): HeuristicResult {
  const normalizedInput = input.trim().toLowerCase();
  const wordCount = countWords(input);

  // First, check for OFF_TOPIC (fast rejection)
  const offTopicMatch = matchPatterns(normalizedInput, OFF_TOPIC_PATTERNS);
  if (offTopicMatch.matched) {
    return {
      intent: 'OFF_TOPIC',
      confidence: 'high',
      matchedPattern: offTopicMatch.description,
    };
  }

  // Check for clear QA patterns (nutrition-related)
  const qaMatch = matchPatterns(normalizedInput, QA_PATTERNS);
  if (qaMatch.matched) {
    return {
      intent: 'QA',
      confidence: 'high',
      matchedPattern: qaMatch.description,
    };
  }

  // If no pattern matches but the question is substantial (>10 words),
  // default to QA with medium confidence
  if (wordCount > 10) {
    return {
      intent: 'QA',
      confidence: 'medium',
      matchedPattern: 'default (substantial question)',
    };
  }

  // Short queries default to QA (let the system try to answer)
  // This is more permissive than returning AMBIGUOUS
  return {
    intent: 'QA',
    confidence: 'low',
    matchedPattern: 'default (short query)',
  };
}

/**
 * Export patterns for testing
 */
export const patterns = {
  OFF_TOPIC_PATTERNS,
  QA_PATTERNS,
};
