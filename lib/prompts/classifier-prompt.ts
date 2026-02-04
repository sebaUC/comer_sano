/**
 * Prompt for LLM-based intent classification
 * Used only when heuristics return AMBIGUOUS
 */
export const CLASSIFIER_SYSTEM_PROMPT = `Eres un clasificador de intenciones. Tu unica tarea es categorizar consultas de usuarios.

CATEGORIAS:
- QA: Preguntas sobre nutricion, salud, alimentos, efectos de nutrientes, evidencia cientifica
- MENU: Solicitudes de crear menus, planes de comida, ejemplos de que comer, dietas
- OFF_TOPIC: Preguntas no relacionadas con nutricion o alimentacion

RESPONDE SOLO CON UNA PALABRA: QA, MENU, o OFF_TOPIC`;

export const CLASSIFIER_USER_PROMPT_TEMPLATE = `Clasifica esta consulta:

"{query}"

Categoria:`;

/**
 * Build the classifier prompt
 */
export function buildClassifierPrompt(query: string): {
  systemPrompt: string;
  userPrompt: string;
} {
  return {
    systemPrompt: CLASSIFIER_SYSTEM_PROMPT,
    userPrompt: CLASSIFIER_USER_PROMPT_TEMPLATE.replace('{query}', query),
  };
}
