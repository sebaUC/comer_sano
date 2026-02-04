/**
 * Menu Pipeline Types
 *
 * Defines the structure for multi-turn menu generation.
 */

import type { LayerId, NutritionGoal } from '@/lib/layers/types';
import type { SearchResult, Citation } from '@/lib/rag/types';

// Pipeline stages
export type PipelineStage =
  | 'initial'           // Starting point
  | 'goal_clarification' // Clarifying user goal
  | 'preferences'       // Gathering preferences
  | 'evidence_grounding' // Extracting principles from evidence
  | 'menu_generation'   // Generating the menu
  | 'complete'          // Pipeline finished
  | 'rejected';         // Pipeline stopped (clinical condition)

// User preferences (non-clinical only)
export interface MenuPreferences {
  style?: 'simple' | 'varied' | 'economical' | 'quick';
  excludedIngredients: string[];
  mealCount?: number; // 1-3 meals per day
  includeSnacks?: boolean;
  culturalPreferences?: string;
}

// Context gathered during pipeline
export interface PipelineContext {
  goal: NutritionGoal;
  activeLayers: LayerId[];
  preferences: MenuPreferences;
  extractedPrinciples: ExtractedPrinciple[];
  evidence: SearchResult[];
  clarificationQuestions: string[];
  userResponses: Array<{ question: string; response: string }>;
}

// Principles extracted from evidence
export interface ExtractedPrinciple {
  principle: string;
  sourceLayer: LayerId;
  evidenceCitation: string;
  isRestrictor: boolean;
}

// A single turn in the pipeline conversation
export interface PipelineTurn {
  stage: PipelineStage;
  systemMessage: string;
  userMessage?: string;
  assistantResponse?: string;
  needsUserInput: boolean;
  question?: string; // Question to ask user, if any
}

// Pipeline session state
export interface PipelineSession {
  id: string;
  stage: PipelineStage;
  context: PipelineContext;
  turns: PipelineTurn[];
  createdAt: Date;
  updatedAt: Date;
}

// Pipeline initialization options
export interface PipelineInitOptions {
  initialMessage?: string;
  goal?: NutritionGoal;
  preferences?: Partial<MenuPreferences>;
}

// Result of a pipeline step
export interface PipelineStepResult {
  session: PipelineSession;
  response: string;
  isComplete: boolean;
  needsUserInput: boolean;
  question?: string;
}

// Menu output structure
export interface GeneratedMenu {
  principlesApplied: ExtractedPrinciple[];
  meals: {
    breakfast?: MealDescription;
    lunch?: MealDescription;
    dinner?: MealDescription;
    snacks?: MealDescription[];
  };
  reasoning: string;
  disclaimer: string;
  layersUsed: LayerId[];
  evidenceSources: SearchResult[];
}

export interface MealDescription {
  name: string;
  description: string;
  ingredients?: string[];
  notes?: string;
}

// Default values
export const DEFAULT_PREFERENCES: MenuPreferences = {
  style: 'varied',
  excludedIngredients: [],
  mealCount: 3,
  includeSnacks: false,
};

export const DEFAULT_GOAL: NutritionGoal = 'general_health';

// =============================================================================
// New Single-Shot Menu Generation Types
// =============================================================================

/** Diet style options for menu generation */
export type DietStyle = 'mediterranean_strict' | 'mediterranean_hybrid' | 'general_healthy';

/** Complexity level for recipes */
export type MenuComplexity = 'simple' | 'moderate' | 'elaborate';

/** Request payload for the new single-shot menu generation */
export interface MenuGenerationRequest {
  primaryGoal: NutritionGoal;
  secondaryGoals: NutritionGoal[];
  dietStyle: DietStyle;
  complexity: MenuComplexity;
  excludedFoods: string[];
  mealsPerDay: 3 | 4 | 5;
  includeSnacks: boolean;
}

/** Macro nutrient recommendation from the LLM */
export interface MacroRecommendation {
  calories: number;
  protein: { grams: number; percentage: number };
  carbs: { grams: number; percentage: number };
  fat: { grams: number; percentage: number };
  reasoning: string;
}

/** A single meal in the generated menu */
export interface GeneratedMeal {
  name: string;        // "Desayuno", "Almuerzo", "Snack", etc.
  items: string[];
  description?: string;
}

/** Full response from the single-shot menu generation API */
export interface MenuGenerationResponse {
  mode: 'menu';
  answer: string;
  macros: MacroRecommendation;
  meals: GeneratedMeal[];
  principles: string[];
  goal: NutritionGoal;
  activeLayers: LayerId[];
  disclaimer: string;
  sources: SearchResult[];
  citations: Citation[];
}

/** Safety rejection response (re-exported for convenience) */
export interface MenuSafetyRejection {
  mode: 'menu';
  isRejection: true;
  reason: string;
  detectedConditions: string[];
  answer: string;
  suggestions: string[];
}
