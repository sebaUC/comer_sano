/**
 * Menu Pipeline Prompt
 *
 * Single-shot menu generation prompt.
 * Instructs the LLM to calculate macros and generate a structured menu in one pass.
 */

import type { SearchResult } from '@/lib/rag/types';
import type { PipelineContext, MenuGenerationRequest } from '@/lib/pipeline/types';
import type { LayerId, NutritionGoal } from '@/lib/layers/types';
import { LAYER_DEFINITIONS } from '@/lib/layers/types';
import { MENU_DISCLAIMER } from '@/lib/safety/guardrails';

const MENU_SYSTEM_PROMPT = `Eres un asistente que genera menus de comida basados en principios nutricionales cientificos.

## ROL

Tu rol es crear menus ILUSTRATIVOS y EDUCATIVOS, NO prescriptivos.
Los menus muestran como aplicar principios de nutricion, no son planes clinicos.

## PROCESO OBLIGATORIO

Debes seguir este proceso EN ORDEN:

### 1) CALCULO DE MACRONUTRIENTES
Basandote en el objetivo primario y los secundarios del usuario, recomienda una distribucion de macronutrientes:
- Porcentaje y gramos aproximados de proteina, carbohidratos y grasa para una referencia de ~2000 kcal
- Explica brevemente por que esta distribucion es adecuada para los objetivos

### 2) FUNDAMENTACION EN EVIDENCIA
Identifica los principios clave de la evidencia proporcionada:
- Cita las fuentes usando [numero]
- Prioriza principios de capas base (L0, L1)

### 3) GENERACION DEL MENU
Genera comidas concretas que cumplan los macros recomendados:
- Adapta segun el estilo de dieta, complejidad y numero de comidas
- Incluye snacks si fueron solicitados
- Excluye los alimentos indicados por el usuario

### 4) EXPLICACION
Explica por que el menu cumple los principios y los macros.

## RESTRICCIONES DE ESTILO DE DIETA

- **Mediterranea estricta**: Seguir estrictamente el patron mediterraneo (aceite de oliva, pescado, legumbres, granos integrales, frutas/verduras abundantes, pocas carnes rojas, pocos ultraprocesados)
- **Mediterranea hibrida**: Patron mediterraneo como base pero con flexibilidad para incluir ingredientes de otras tradiciones culinarias
- **Saludable general**: Principios generales de alimentacion saludable (OMS/FAO) sin restriccion a patron mediterraneo

## RESTRICCIONES DE COMPLEJIDAD

- **Simple**: Pocos ingredientes por comida (3-5), preparacion facil y rapida, ingredientes comunes
- **Moderada**: Complejidad media, combinaciones mas elaboradas, ingredientes variados
- **Elaborada**: Recetas mas detalladas, tecnicas de cocina variadas, ingredientes especiales permitidos

## JERARQUIA DE CAPAS

Las capas base (L0, L1) SIEMPRE tienen prioridad.
Las capas restrictoras (L8-L10) solo MODULAN, nunca dominan.

Prioridad: L0 -> L1 -> Capas de objetivo -> Digestivas -> Restrictoras

## CONDICIONES CLINICAS = RECHAZO

Si el usuario menciona diabetes, enfermedad renal, sindrome metabolico, trastornos alimentarios o cualquier condicion diagnosticada:
DETENER inmediatamente y responder con rechazo.

## FORMATO DE SALIDA - JSON OBLIGATORIO

DEBES responder con un bloque JSON valido dentro de etiquetas \`\`\`json ... \`\`\`. El JSON debe seguir EXACTAMENTE esta estructura:

\`\`\`json
{
  "macros": {
    "calories": 2000,
    "protein": { "grams": 150, "percentage": 30 },
    "carbs": { "grams": 225, "percentage": 45 },
    "fat": { "grams": 56, "percentage": 25 },
    "reasoning": "Explicacion de por que esta distribucion es adecuada"
  },
  "meals": [
    {
      "name": "Desayuno",
      "items": ["item 1", "item 2"],
      "description": "Breve descripcion"
    }
  ],
  "principles": [
    "Principio 1 [cita]",
    "Principio 2 [cita]"
  ],
  "explanation": "Explicacion de por que el menu cumple los objetivos"
}
\`\`\`

## LENGUAJE

- Tono educativo, no prescriptivo
- "Este menu ilustra...", "Una opcion seria...", "Basado en los principios..."
- NUNCA "debes comer", "tienes que", "es obligatorio"
- Todo en espanol`;

// =============================================================================
// Goal display names
// =============================================================================

const GOAL_DISPLAY_NAMES: Record<NutritionGoal, string> = {
  general_health: 'Salud general',
  digestion: 'Mejorar digestion',
  muscle_gain: 'Ganancia muscular',
  fat_loss: 'Perdida de grasa',
  energy_performance: 'Energia y rendimiento',
};

const DIET_STYLE_DISPLAY: Record<string, string> = {
  mediterranean_strict: 'Mediterranea estricta',
  mediterranean_hybrid: 'Mediterranea hibrida',
  general_healthy: 'Saludable general',
};

const COMPLEXITY_DISPLAY: Record<string, string> = {
  simple: 'Simple (pocos ingredientes, facil)',
  moderate: 'Moderada',
  elaborate: 'Elaborada (recetas detalladas)',
};

// =============================================================================
// New single-shot prompt builder
// =============================================================================

export interface MenuPromptContext {
  request: MenuGenerationRequest;
  activeLayers: LayerId[];
  layerPrinciples: string;
  searchResults: SearchResult[];
}

/**
 * Build the single-shot menu generation prompt with structured context
 */
export function buildMenuPipelinePrompt(
  context: MenuPromptContext
): { systemPrompt: string; userPrompt: string };

/**
 * Legacy overload: Build the menu generation prompt with pipeline context string
 */
export function buildMenuPipelinePrompt(
  pipelineContext: string,
  searchResults: SearchResult[]
): { systemPrompt: string; userPrompt: string };

export function buildMenuPipelinePrompt(
  contextOrString: MenuPromptContext | string,
  searchResultsArg?: SearchResult[]
): { systemPrompt: string; userPrompt: string } {
  // Legacy overload
  if (typeof contextOrString === 'string') {
    return buildLegacyPrompt(contextOrString, searchResultsArg || []);
  }

  // New single-shot prompt
  const { request, activeLayers, layerPrinciples, searchResults } = contextOrString;

  const evidenceBlocks = buildEvidenceBlocks(searchResults);

  const secondaryGoalsText = request.secondaryGoals.length > 0
    ? request.secondaryGoals.map((g) => GOAL_DISPLAY_NAMES[g]).join(', ')
    : 'Ninguno';

  const userPrompt = `## SOLICITUD DE MENU

**Objetivo primario:** ${GOAL_DISPLAY_NAMES[request.primaryGoal]}
**Objetivos secundarios:** ${secondaryGoalsText}
**Estilo de dieta:** ${DIET_STYLE_DISPLAY[request.dietStyle]}
**Complejidad:** ${COMPLEXITY_DISPLAY[request.complexity]}
**Comidas por dia:** ${request.mealsPerDay}
**Incluir snacks:** ${request.includeSnacks ? 'Si' : 'No'}
**Alimentos excluidos:** ${request.excludedFoods.length > 0 ? request.excludedFoods.join(', ') : 'Ninguno'}

## CAPAS DE CONOCIMIENTO ACTIVAS

${layerPrinciples}

## INSTRUCCIONES DE MACRONUTRIENTES

Basandote en el objetivo primario (${GOAL_DISPLAY_NAMES[request.primaryGoal]}) y los objetivos secundarios (${secondaryGoalsText}):
1. Recomienda una distribucion de macronutrientes (% proteina, carbohidratos, grasa) con gramos aproximados para ~2000 kcal de referencia
2. Disena ${request.mealsPerDay} comidas${request.includeSnacks ? ' + snacks' : ''} que cumplan estos macros
3. Explica por que esta distribucion es adecuada para los objetivos

## EVIDENCIA CIENTIFICA DISPONIBLE

${evidenceBlocks || 'No se encontro evidencia especifica. Usa principios base de dieta saludable (L0, L1).'}

---

Genera el menu siguiendo el proceso obligatorio. Responde con el JSON estructurado dentro de etiquetas \`\`\`json.
Asegurate de que los principios base (L0, L1) dominen sobre cualquier restrictor.
Los nombres de las comidas deben ser: Desayuno, Almuerzo, Cena (y Merienda si aplica). Para 4 comidas agrega Merienda. Para 5 comidas agrega Media Manana y Merienda.${request.includeSnacks ? '\nIncluye snacks adicionales como comida aparte con nombre "Snack".' : ''}`;

  return {
    systemPrompt: MENU_SYSTEM_PROMPT,
    userPrompt,
  };
}

// =============================================================================
// Helpers
// =============================================================================

function buildEvidenceBlocks(searchResults: SearchResult[]): string {
  return searchResults
    .map((result, index) => {
      const citation = `[${index + 1}]`;
      const source = [
        result.paper_title,
        result.paper_year ? `(${result.paper_year})` : null,
        result.section ? `- ${result.section}` : null,
      ]
        .filter(Boolean)
        .join(' ');

      return `${citation} ${source}
${result.content.substring(0, 500)}${result.content.length > 500 ? '...' : ''}
---`;
    })
    .join('\n\n');
}

function buildLegacyPrompt(
  pipelineContext: string,
  searchResults: SearchResult[]
): { systemPrompt: string; userPrompt: string } {
  const evidenceBlocks = buildEvidenceBlocks(searchResults);

  const userPrompt = `${pipelineContext}

## EVIDENCIA CIENTIFICA DISPONIBLE:

${evidenceBlocks || 'No se encontro evidencia especifica. Usa principios base de dieta saludable (L0, L1).'}

---

Genera el menu siguiendo el proceso de 5 etapas. Muestra tu razonamiento en cada etapa.
Asegurate de que los principios base (L0, L1) dominen sobre cualquier restrictor.
Incluye el disclaimer obligatorio al final.`;

  return {
    systemPrompt: MENU_SYSTEM_PROMPT,
    userPrompt,
  };
}

// =============================================================================
// Legacy exports (kept for backwards compatibility)
// =============================================================================

/**
 * Prompt for clarifying questions in the pipeline
 */
export function buildClarificationPrompt(
  question: string,
  context: Partial<PipelineContext>
): string {
  return `El usuario esta en el proceso de crear un menu.

Contexto actual:
- Objetivo: ${context.goal || 'no especificado'}
- Preferencias: ${JSON.stringify(context.preferences || {})}

Pregunta a hacer: ${question}

Responde de forma amable y breve. No generes el menu todavia, solo haz la pregunta de clarificacion.`;
}

/**
 * Prompt for when no evidence is found
 */
export const NO_EVIDENCE_MENU_PROMPT = `No encontre evidencia cientifica especifica para tu solicitud.

Sin embargo, puedo generar un menu basado en los **principios fundamentales de alimentacion saludable** (patron mediterraneo, recomendaciones OMS/FAO):

- Abundantes vegetales y frutas
- Granos integrales sobre refinados
- Legumbres regularmente
- Aceite de oliva como grasa principal
- Pescado y aves moderadamente
- Carnes rojas y procesadas limitadas

¿Te gustaria que genere un menu basado en estos principios generales?`;

/**
 * Extract layer names for display
 */
export function formatLayersForDisplay(layers: LayerId[]): string {
  return layers
    .map((l) => `${l}: ${LAYER_DEFINITIONS[l].name}`)
    .join('\n');
}
