/**
 * Intent Detector
 *
 * Detects user intent for the chat system.
 * NOTE: MENU intent is NOT detected here - menus are only triggered via UI button.
 *
 * This module distinguishes between:
 * - QA: Nutrition questions (processed normally)
 * - OFF_TOPIC: Non-nutrition questions (rejected)
 */

import OpenAI from 'openai';
import { detectIntentHeuristic } from './heuristics';
import type { Intent, IntentResult } from './types';

const CLASSIFIER_PROMPT = `Clasifica esta consulta de usuario en UNA categoria:
- QA: Pregunta sobre nutricion, salud, alimentos, dieta, evidencia cientifica sobre alimentacion
- OFF_TOPIC: Pregunta no relacionada con nutricion o alimentacion

Consulta: "{query}"

Responde SOLO con: QA o OFF_TOPIC`;

/**
 * Use LLM to classify ambiguous queries (Layer 2)
 */
async function classifyWithLLM(
  query: string,
  openai: OpenAI
): Promise<Intent> {
  const prompt = CLASSIFIER_PROMPT.replace('{query}', query);

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    max_tokens: 10,
    messages: [
      { role: 'user', content: prompt },
    ],
  });

  const response = completion.choices[0]?.message?.content?.trim().toUpperCase() || '';

  // Parse response
  if (response.includes('OFF_TOPIC') || response.includes('OFF-TOPIC') || response.includes('OFFTOPIC')) {
    return 'OFF_TOPIC';
  }
  // Default to QA for nutrition questions
  return 'QA';
}

/**
 * Detect user intent using a two-layer system:
 * Layer 1: Heuristics (fast, no LLM call)
 * Layer 2: LLM classification (only if Layer 1 returns low confidence)
 */
export async function detectIntent(
  query: string,
  openai: OpenAI
): Promise<IntentResult> {
  // Layer 1: Try heuristics first
  const heuristicResult = detectIntentHeuristic(query);

  // If heuristics are confident, return immediately
  if (heuristicResult.confidence === 'high') {
    return {
      intent: heuristicResult.intent,
      confidence: heuristicResult.confidence,
      method: 'heuristics',
      matchedPattern: heuristicResult.matchedPattern,
    };
  }

  // For low confidence results, use LLM to verify OFF_TOPIC detection
  // But for QA, we can proceed without LLM since it's the safer default
  if (heuristicResult.intent === 'QA') {
    return {
      intent: 'QA',
      confidence: heuristicResult.confidence,
      method: 'heuristics',
      matchedPattern: heuristicResult.matchedPattern,
    };
  }

  // Layer 2: Use LLM for uncertain OFF_TOPIC cases
  try {
    const llmIntent = await classifyWithLLM(query, openai);
    return {
      intent: llmIntent,
      confidence: 'medium',
      method: 'llm',
    };
  } catch (error) {
    console.error('LLM classification failed, defaulting to QA:', error);
    // Fallback to QA if LLM fails (safer default)
    return {
      intent: 'QA',
      confidence: 'low',
      method: 'heuristics',
      matchedPattern: 'fallback (LLM error)',
    };
  }
}

/**
 * Synchronous intent detection using only heuristics
 * Useful when you want to avoid LLM calls
 */
export function detectIntentSync(query: string): IntentResult {
  const heuristicResult = detectIntentHeuristic(query);

  return {
    intent: heuristicResult.intent,
    confidence: heuristicResult.confidence,
    method: 'heuristics',
    matchedPattern: heuristicResult.matchedPattern,
  };
}
