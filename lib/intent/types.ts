/**
 * Intent Types
 *
 * NOTE: 'MENU' is NOT an intent that can be detected from natural language.
 * Menu generation is ONLY triggered via explicit UI action (button).
 * The 'MENU' type is kept for legacy compatibility but not used in detection.
 */
export type Intent = 'QA' | 'OFF_TOPIC';

// Legacy type that includes MENU (for backwards compatibility)
export type LegacyIntent = 'QA' | 'MENU' | 'OFF_TOPIC';

// Heuristics now always return a valid Intent (QA or OFF_TOPIC)
// AMBIGUOUS is deprecated - short/unclear queries default to QA
export type IntentWithAmbiguous = Intent;

export interface IntentResult {
  intent: Intent;
  confidence: 'high' | 'medium' | 'low';
  method: 'heuristics' | 'llm';
  matchedPattern?: string;
}

export interface HeuristicResult {
  intent: Intent;
  confidence: 'high' | 'medium' | 'low';
  matchedPattern?: string;
}
