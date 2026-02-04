// Intent detection module
export { detectIntent, detectIntentSync } from './detector';
export { detectIntentHeuristic, patterns } from './heuristics';
export type { Intent, IntentWithAmbiguous, IntentResult, HeuristicResult } from './types';
