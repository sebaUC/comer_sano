/**
 * Menu Generation Pipeline
 *
 * Implements a multi-turn conversational pipeline for generating
 * evidence-based menus. Follows stages A-E from the specification.
 */

// Simple ID generator (avoids uuid dependency)
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}
import type {
  PipelineSession,
  PipelineStage,
  PipelineContext,
  PipelineStepResult,
  PipelineInitOptions,
  MenuPreferences,
  ExtractedPrinciple,
  GeneratedMenu,
} from './types';
import { DEFAULT_PREFERENCES, DEFAULT_GOAL } from './types';
import type { NutritionGoal, LayerId } from '@/lib/layers/types';
import { checkSafety, MENU_DISCLAIMER } from '@/lib/safety/guardrails';
import { resolveLayers, generateLayerContext, getLayerPrinciples } from '@/lib/layers/resolver';
import { getLayersForGoal } from '@/lib/layers/classifier';
import { BASE_LAYERS } from '@/lib/layers/types';
import type { SearchResult } from '@/lib/rag/types';

/**
 * Create a new pipeline session
 */
export function createPipelineSession(options: PipelineInitOptions = {}): PipelineSession {
  const goal = options.goal || DEFAULT_GOAL;
  const preferences: MenuPreferences = {
    ...DEFAULT_PREFERENCES,
    ...options.preferences,
  };

  const activeLayers = getLayersForGoal(goal);

  return {
    id: generateId(),
    stage: 'initial',
    context: {
      goal,
      activeLayers,
      preferences,
      extractedPrinciples: [],
      evidence: [],
      clarificationQuestions: [],
      userResponses: [],
    },
    turns: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

/**
 * Detect goal from user message
 */
export function detectGoalFromMessage(message: string): NutritionGoal | null {
  const goalPatterns: Array<{ pattern: RegExp; goal: NutritionGoal }> = [
    { pattern: /\b(digesti[oó]n|digestivo|stomach|est[oó]mago|gut|intestin)/i, goal: 'digestion' },
    { pattern: /\b(m[uú]sculo|muscle|gain|ganar\s+masa|fuerza|strength)/i, goal: 'muscle_gain' },
    { pattern: /\b(perder\s+peso|bajar\s+de\s+peso|fat\s+loss|adelgazar|weight\s+loss)/i, goal: 'fat_loss' },
    { pattern: /\b(energ[ií]a|energy|performance|rendimiento|athletic|deporte)/i, goal: 'energy_performance' },
  ];

  for (const { pattern, goal } of goalPatterns) {
    if (pattern.test(message)) {
      return goal;
    }
  }

  return null;
}

/**
 * Detect preferences from user message
 */
export function detectPreferencesFromMessage(message: string): Partial<MenuPreferences> {
  const prefs: Partial<MenuPreferences> = {};

  // Style detection
  if (/\b(simple|f[aá]cil|sencillo|quick|r[aá]pido)\b/i.test(message)) {
    prefs.style = 'simple';
  } else if (/\b(variado|varied|diverso|different)\b/i.test(message)) {
    prefs.style = 'varied';
  } else if (/\b(econ[oó]mico|cheap|barato|economical|budget)\b/i.test(message)) {
    prefs.style = 'economical';
  } else if (/\b(r[aá]pido|quick|fast|poco\s+tiempo)\b/i.test(message)) {
    prefs.style = 'quick';
  }

  // Exclusions
  const exclusionPatterns = [
    { pattern: /\bsin\s+(\w+)\b/gi, extract: (m: RegExpMatchArray) => m[1] },
    { pattern: /\bno\s+(\w+)\b/gi, extract: (m: RegExpMatchArray) => m[1] },
    { pattern: /\bwithout\s+(\w+)\b/gi, extract: (m: RegExpMatchArray) => m[1] },
    { pattern: /\bexclu(ir|ye)\s+(\w+)\b/gi, extract: (m: RegExpMatchArray) => m[2] },
  ];

  const exclusions: string[] = [];
  for (const { pattern } of exclusionPatterns) {
    const matches = Array.from(message.matchAll(pattern));
    for (const match of matches) {
      if (match[1] && match[1].length > 2) {
        exclusions.push(match[1].toLowerCase());
      }
    }
  }
  if (exclusions.length > 0) {
    prefs.excludedIngredients = exclusions;
  }

  // Snacks
  if (/\b(snacks?|meriendas?|colaci[oó]n)\b/i.test(message)) {
    prefs.includeSnacks = true;
  }

  return prefs;
}

/**
 * Check if we have enough context to generate a menu
 */
function hasEnoughContext(context: PipelineContext): boolean {
  // We always have a default goal
  // We need at least some evidence
  return context.evidence.length > 0;
}

/**
 * Determine what question to ask next, if any
 */
function determineNextQuestion(context: PipelineContext): string | null {
  // If no explicit goal was set and we defaulted, we might ask
  // But we should use reasonable defaults, not require answers
  // So we only ask if something is truly ambiguous

  // Check if there are conflicting preferences
  if (context.preferences.excludedIngredients.length > 3) {
    return 'Veo que quieres excluir varios ingredientes. ¿Hay alguna razon especifica (alergia, preferencia personal)? Esto me ayuda a sugerir alternativas adecuadas.';
  }

  return null; // No question needed, proceed with defaults
}

/**
 * Extract principles from evidence based on active layers
 */
export function extractPrinciplesFromEvidence(
  evidence: SearchResult[],
  activeLayers: LayerId[]
): ExtractedPrinciple[] {
  const principles: ExtractedPrinciple[] = [];

  // Get base principles from layer definitions
  for (const layer of activeLayers) {
    const layerPrinciples = getLayerPrinciples(layer);
    for (const principle of layerPrinciples) {
      // Only add if we have some evidence for this layer
      const relevantEvidence = evidence.find((e) =>
        e.content.toLowerCase().includes(principle.toLowerCase().split(' ')[0])
      );

      if (relevantEvidence || BASE_LAYERS.includes(layer)) {
        principles.push({
          principle,
          sourceLayer: layer,
          evidenceCitation: relevantEvidence
            ? `${relevantEvidence.paper_title} (${relevantEvidence.paper_year})`
            : 'Principio base de dieta saludable',
          isRestrictor: ['L8', 'L9', 'L10'].includes(layer),
        });
      }
    }
  }

  return principles;
}

/**
 * Process a pipeline step
 */
export async function processPipelineStep(
  session: PipelineSession,
  userMessage: string,
  evidence: SearchResult[]
): Promise<PipelineStepResult> {
  // Update session
  session.updatedAt = new Date();
  session.context.evidence = evidence;

  // Safety check first
  const safetyCheck = checkSafety(userMessage, 'menu');
  if (safetyCheck.requiresRejection) {
    session.stage = 'rejected';
    return {
      session,
      response: safetyCheck.suggestedResponse || 'No puedo generar este menu.',
      isComplete: true,
      needsUserInput: false,
    };
  }

  // Detect goal and preferences from message
  const detectedGoal = detectGoalFromMessage(userMessage);
  if (detectedGoal) {
    session.context.goal = detectedGoal;
    session.context.activeLayers = getLayersForGoal(detectedGoal);
  }

  const detectedPrefs = detectPreferencesFromMessage(userMessage);
  session.context.preferences = {
    ...session.context.preferences,
    ...detectedPrefs,
  };

  // Store user response
  session.context.userResponses.push({
    question: session.turns[session.turns.length - 1]?.question || 'initial',
    response: userMessage,
  });

  // Process based on current stage
  switch (session.stage) {
    case 'initial':
      return processInitialStage(session, userMessage);

    case 'goal_clarification':
      return processGoalStage(session, userMessage);

    case 'preferences':
      return processPreferencesStage(session, userMessage);

    case 'evidence_grounding':
      return processEvidenceStage(session);

    case 'menu_generation':
      return processMenuGeneration(session);

    default:
      return {
        session,
        response: 'Pipeline en estado inesperado.',
        isComplete: true,
        needsUserInput: false,
      };
  }
}

/**
 * Process initial stage
 */
function processInitialStage(
  session: PipelineSession,
  userMessage: string
): PipelineStepResult {
  // Check if we have enough from the initial message
  const detectedGoal = detectGoalFromMessage(userMessage);

  if (detectedGoal) {
    session.context.goal = detectedGoal;
    session.context.activeLayers = getLayersForGoal(detectedGoal);
  }

  // Move to evidence grounding - we have defaults for everything else
  session.stage = 'evidence_grounding';

  return processEvidenceStage(session);
}

/**
 * Process goal clarification stage
 */
function processGoalStage(
  session: PipelineSession,
  userMessage: string
): PipelineStepResult {
  const detectedGoal = detectGoalFromMessage(userMessage);

  if (detectedGoal) {
    session.context.goal = detectedGoal;
    session.context.activeLayers = getLayersForGoal(detectedGoal);
  }

  session.stage = 'evidence_grounding';
  return processEvidenceStage(session);
}

/**
 * Process preferences stage
 */
function processPreferencesStage(
  session: PipelineSession,
  userMessage: string
): PipelineStepResult {
  const detectedPrefs = detectPreferencesFromMessage(userMessage);
  session.context.preferences = {
    ...session.context.preferences,
    ...detectedPrefs,
  };

  session.stage = 'evidence_grounding';
  return processEvidenceStage(session);
}

/**
 * Process evidence grounding stage
 */
function processEvidenceStage(session: PipelineSession): PipelineStepResult {
  // Extract principles from evidence and layers
  session.context.extractedPrinciples = extractPrinciplesFromEvidence(
    session.context.evidence,
    session.context.activeLayers
  );

  // Check if we need to ask a question
  const nextQuestion = determineNextQuestion(session.context);

  if (nextQuestion) {
    session.stage = 'preferences';
    session.turns.push({
      stage: 'preferences',
      systemMessage: 'Clarifying preferences',
      needsUserInput: true,
      question: nextQuestion,
    });

    return {
      session,
      response: nextQuestion,
      isComplete: false,
      needsUserInput: true,
      question: nextQuestion,
    };
  }

  // Move to menu generation
  session.stage = 'menu_generation';
  return processMenuGeneration(session);
}

/**
 * Process menu generation stage - returns structured data for LLM
 */
function processMenuGeneration(session: PipelineSession): PipelineStepResult {
  const { context } = session;

  // Resolve layers with conflict handling
  const resolution = resolveLayers(context.goal, context.activeLayers, 'menu');

  // Build the menu generation context
  const menuContext = buildMenuGenerationContext(context, resolution.activeLayers);

  session.stage = 'complete';
  session.turns.push({
    stage: 'menu_generation',
    systemMessage: 'Generating menu based on evidence and principles',
    needsUserInput: false,
  });

  return {
    session,
    response: menuContext,
    isComplete: false, // The LLM still needs to generate the actual menu
    needsUserInput: false,
  };
}

/**
 * Build the context string for menu generation
 */
function buildMenuGenerationContext(
  context: PipelineContext,
  activeLayers: LayerId[]
): string {
  const lines: string[] = [];

  // Goal
  lines.push(`## Objetivo del usuario: ${goalToSpanish(context.goal)}`);
  lines.push('');

  // Preferences
  lines.push('## Preferencias:');
  lines.push(`- Estilo: ${context.preferences.style || 'variado'}`);
  if (context.preferences.excludedIngredients.length > 0) {
    lines.push(`- Excluir: ${context.preferences.excludedIngredients.join(', ')}`);
  }
  lines.push(`- Comidas por dia: ${context.preferences.mealCount || 3}`);
  if (context.preferences.includeSnacks) {
    lines.push('- Incluir snacks: si');
  }
  lines.push('');

  // Layer context
  lines.push(generateLayerContext(activeLayers));
  lines.push('');

  // Extracted principles
  if (context.extractedPrinciples.length > 0) {
    lines.push('## Principios extraidos de la evidencia:');
    const nonRestrictors = context.extractedPrinciples.filter((p) => !p.isRestrictor);
    const restrictors = context.extractedPrinciples.filter((p) => p.isRestrictor);

    lines.push('\n### Principios base:');
    for (const p of nonRestrictors.slice(0, 8)) {
      lines.push(`- ${p.principle} [${p.sourceLayer}]`);
    }

    if (restrictors.length > 0) {
      lines.push('\n### Moduladores (no deben dominar):');
      for (const p of restrictors.slice(0, 4)) {
        lines.push(`- ${p.principle} [${p.sourceLayer}]`);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Convert goal to Spanish
 */
function goalToSpanish(goal: NutritionGoal): string {
  const map: Record<NutritionGoal, string> = {
    general_health: 'Salud general',
    digestion: 'Mejorar digestion',
    muscle_gain: 'Ganar masa muscular',
    fat_loss: 'Perdida de grasa',
    energy_performance: 'Energia y rendimiento',
  };
  return map[goal] || goal;
}

/**
 * Initialize pipeline with first response
 */
export function initializePipeline(
  options: PipelineInitOptions = {}
): { session: PipelineSession; greeting: string } {
  const session = createPipelineSession(options);

  const greeting = options.initialMessage
    ? `Entendido. Voy a crear un menu basado en evidencia cientifica.

${options.initialMessage ? '' : 'Para comenzar, ¿tienes algun objetivo especifico? Por ejemplo: salud general, mejorar digestion, ganar musculo, o perder grasa.'}

Si no tienes preferencias especificas, creara un menu equilibrado basado en principios de alimentacion saludable.`
    : `Voy a ayudarte a crear un menu basado en evidencia cientifica.

Puedo adaptar el menu a diferentes objetivos como salud general, digestion, ganancia muscular, o perdida de grasa.

¿Tienes algun objetivo o preferencias especificas? Si no, creare un menu equilibrado para salud general.`;

  session.turns.push({
    stage: 'initial',
    systemMessage: 'Pipeline initialized',
    assistantResponse: greeting,
    needsUserInput: true,
    question: '¿Objetivo o preferencias?',
  });

  return { session, greeting };
}
