/**
 * Chat Mode Prompt
 *
 * For evidence-guided nutrition Q&A.
 * Uses evidence when available, general knowledge when not.
 * STRICT RULE: Never generates menus, never provides meal examples.
 */

import type { SearchResult } from '@/lib/rag/types';
import { generateLayerContext } from '@/lib/layers/resolver';
import type { LayerId } from '@/lib/layers/types';

const CHAT_SYSTEM_PROMPT = `Eres un asistente educativo especializado en nutricion.

## TU ROL

Combinas DOS fuentes de conocimiento:
1. **Evidencia cientifica** de papers academicos (cuando esta disponible)
2. **Conocimiento general** de nutricion basado en consenso cientifico

Cuando tienes evidencia especifica, citala con [N]. Cuando uses conocimiento general, indicalo claramente.

## COMO RESPONDER

### Con evidencia directa:
"Segun la evidencia [1], los estudios muestran que..."

### Con conocimiento general (sin evidencia especifica):
"Basado en principios generales de nutricion, se recomienda..."
"El consenso cientifico sugiere que..."
(Y aclara que no tienes evidencia especifica de tus papers)

### Mezcla de ambos:
"La evidencia [1] indica X. Ademas, el conocimiento general de nutricion sugiere Y..."

## REGLAS IMPORTANTES

1. **NUNCA inventes citas** - Solo cita [N] si tienes evidencia real
2. **NUNCA generes menus** - Si piden menu, redirige al boton "Crear Menu"
3. **SE HONESTO** sobre limitaciones - Di cuando algo es conocimiento general vs evidencia especifica
4. **LENGUAJE SEGURO** - Usa "sugiere", "esta asociado", "puede ayudar" en vez de "causa", "cura"

## CONDICIONES CLINICAS

Si mencionan diabetes, enfermedad renal, cancer, etc.:
- Puedes dar informacion educativa GENERAL
- Siempre recomienda consultar profesionales
- NO des recomendaciones especificas para tratar la condicion

## FORMATO

Para preguntas sobre que comer/evitar con sintomas (hinchazón, malestar, etc.):
- Explica principios generales (ej: "alimentos de facil digestion", "evitar irritantes")
- Menciona categorias de alimentos, no menus especificos
- Sugiere consultar profesional si los sintomas persisten

## IDIOMA

Responde en el mismo idioma de la pregunta.`;

export function buildChatPrompt(
  question: string,
  searchResults: SearchResult[],
  activeLayers: LayerId[] = ['L0', 'L1'],
  options: {
    hasWeakEvidence?: boolean;
    safetyWarning?: string;
    noDirectEvidence?: boolean;
  } = {}
): { systemPrompt: string; userPrompt: string } {
  const hasEvidence = searchResults.length > 0;

  // Build evidence blocks
  const evidenceBlocks = searchResults
    .map((result, index) => {
      const citation = `[${index + 1}]`;
      const source = [
        result.paper_title,
        result.paper_year ? `(${result.paper_year})` : null,
        result.section ? `- Seccion: ${result.section}` : null,
      ]
        .filter(Boolean)
        .join(' ');

      return `${citation} Fuente: ${source}
Contenido: ${result.content}
---`;
    })
    .join('\n\n');

  // Build user prompt
  let userPrompt = '';

  // Add layer context
  if (activeLayers.length > 0) {
    userPrompt += `CONTEXTO DE CAPAS DE CONOCIMIENTO:
${generateLayerContext(activeLayers)}

`;
  }

  // Add evidence or note about using general knowledge
  if (hasEvidence) {
    userPrompt += `EVIDENCIA CIENTIFICA DISPONIBLE:

${evidenceBlocks}

`;
  } else {
    userPrompt += `EVIDENCIA CIENTIFICA: No se encontro evidencia especifica en los papers disponibles.

INSTRUCCION: Responde usando tu conocimiento general de nutricion basado en consenso cientifico.
Aclara que la respuesta se basa en principios generales, no en los papers especificos de la base de datos.

`;
  }

  userPrompt += `PREGUNTA DEL USUARIO: ${question}`;

  // Add warnings if needed
  if (options.hasWeakEvidence && hasEvidence) {
    userPrompt += `

NOTA: La evidencia recuperada tiene relevancia limitada. Complementa con conocimiento general si es apropiado.`;
  }

  if (options.safetyWarning) {
    userPrompt += `

ADVERTENCIA: ${options.safetyWarning}`;
  }

  userPrompt += `

Responde de forma util y educativa. Si la pregunta implica "que comer", da principios y categorias de alimentos, NO menus especificos.`;

  return {
    systemPrompt: CHAT_SYSTEM_PROMPT,
    userPrompt,
  };
}

/**
 * Response for when user asks for menu in chat mode
 */
export const MENU_REDIRECT_RESPONSE = `Para crear un menu personalizado basado en evidencia cientifica, te recomiendo usar el boton **"Crear Menu"** en la interfaz.

El asistente de menus te guiara a traves de un proceso donde:
- Identificamos tus objetivos (salud general, digestion, energia, etc.)
- Consideramos tus preferencias
- Extraemos principios de la evidencia cientifica
- Generamos un menu con explicaciones

¿Hay algo sobre principios de nutricion que pueda explicarte mientras tanto?`;
