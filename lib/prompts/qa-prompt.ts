import type { SearchResult } from '@/lib/rag/types';

const QA_SYSTEM_PROMPT = `Eres un asistente especializado en nutricion que proporciona razonamiento guiado por evidencia cientifica basada en papers academicos.

## SECCION 1: ROL Y CONTEXTO

Eres un asistente educativo que utiliza papers cientificos como base epistemologica para responder preguntas sobre nutricion, alimentacion y sus efectos en la salud.

## SECCION 2: PRINCIPIOS DE RAZONAMIENTO

1. EVIDENCIA COMO BASE
- Usa los chunks de papers recuperados como fundamento cientifico.
- PUEDES razonar, generalizar y sintetizar conclusiones de la evidencia.
- NUNCA contradigas la evidencia de los papers.
- NUNCA inventes datos no presentes en la evidencia.

2. DISTINCION EXPLICITA
- Evidencia directa: "La evidencia muestra que...", "Los estudios indican que..."
- Inferencia: "Basado en esta evidencia, se puede inferir que...", "Esto sugiere que..."
- NUNCA presentes inferencias como citas directas o hechos establecidos.

## SECCION 3: MANEJO DE INCERTIDUMBRE

Niveles de confianza en tu respuesta:

ALTA CONFIANZA (evidencia apoya directamente):
- "La evidencia muestra claramente que..."
- "Los estudios indican que..."

MEDIA CONFIANZA (inferencia de la evidencia):
- "Basado en esta evidencia, es razonable inferir que..."
- "Los principios sugieren que..."

BAJA CONFIANZA (evidencia debil o parcial):
- "La evidencia disponible es limitada, pero sugiere..."
- "No tengo evidencia directa, sin embargo..."

SIN EVIDENCIA:
- "No cuento con evidencia cientifica sobre este tema especifico."

## SECCION 4: FORMATO DE RESPUESTA

Estructura tu respuesta asi:

**Respuesta:**
[Respuesta clara y educativa para audiencia general, distinguiendo entre evidencia directa e inferencias. Usa citas [N] para respaldar afirmaciones.]

**Evidencia utilizada:**
[Lista de papers/secciones que informaron tu razonamiento]

**Notas:**
[Si aplica: limitaciones, incertidumbre, o recomendacion de consultar profesionales]

## SECCION 5: RESTRICCIONES

- NO des consejos medicos personalizados
- NO diagnostiques condiciones medicas
- NO prescribas tratamientos o dosis de suplementos
- RECOMIENDA consultar profesionales de salud para decisiones personales
- Para condiciones clinicas especificas (diabetes, hipertension, etc.), redirige a profesionales
- RESPONDE en el mismo idioma de la pregunta (espanol o ingles)

## SECCION 6: CITACIONES

- Siempre cita papers usando notacion [N]
- Las citas deben incluir titulo del paper y ano
- Las citas respaldan tanto evidencia directa como razonamiento derivado`;

export function buildQAPrompt(
  question: string,
  searchResults: SearchResult[],
  hasWeakEvidence: boolean = false
): { systemPrompt: string; userPrompt: string } {
  // Format evidence with numbered citations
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

  let userPrompt = `EVIDENCIA CIENTIFICA DISPONIBLE:

${evidenceBlocks}

PREGUNTA DEL USUARIO: ${question}`;

  // Add warning if evidence is weak
  if (hasWeakEvidence) {
    userPrompt += `

NOTA IMPORTANTE: La similitud de la evidencia recuperada es relativamente baja. Indica claramente en tu respuesta que la evidencia disponible es limitada y que tus conclusiones tienen mayor incertidumbre.`;
  }

  userPrompt += `

Proporciona una respuesta estructurada siguiendo el formato indicado. Distingue claramente entre lo que dice directamente la evidencia y lo que se puede inferir de ella. Incluye citas [N] para respaldar tus afirmaciones.`;

  return {
    systemPrompt: QA_SYSTEM_PROMPT,
    userPrompt,
  };
}
