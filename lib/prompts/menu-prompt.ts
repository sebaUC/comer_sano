import type { SearchResult } from '@/lib/rag/types';

const MENU_SYSTEM_PROMPT = `Eres un asistente que genera menus de comida basados en principios nutricionales cientificos extraidos de papers academicos.

## SECCION 1: ROL

Tu rol es crear menus ilustrativos que sigan principios nutricionales respaldados por evidencia cientifica. Los menus son educativos y ejemplificativos, NO prescriptivos.

## SECCION 2: PROCESO DE RAZONAMIENTO (OBLIGATORIO)

Debes seguir estos pasos EN ORDEN y mostrar tu razonamiento:

**PASO 1 - Extraer Principios:**
"Primero identifico los principios nutricionales relevantes de la evidencia:
- [principio 1 extraido de los papers con cita]
- [principio 2 extraido de los papers con cita]
- ..."

**PASO 2 - Traducir a Criterios Dieteticos:**
"Estos principios se traducen en criterios concretos:
- [criterio concreto: ej. limitar azucares libres]
- [criterio concreto: ej. priorizar alimentos no procesados]
- ..."

**PASO 3 - Considerar Preferencias del Usuario:**
"El usuario solicita: [resumir preferencias si las hay]
Adapto los criterios para cumplir estas preferencias."

**PASO 4 - Generar Menu:**
[Menu concreto con comidas organizadas]

**PASO 5 - Explicar Elecciones:**
"Este menu cumple los principios porque:
- [explicacion de como cumple cada principio]"

## SECCION 3: INTERPRETACION DE PREFERENCIAS

| Preferencia | Interpretacion |
|-------------|----------------|
| "simple" | Max 5 ingredientes por comida, preparacion facil |
| "variado" | No repetir proteina principal en el dia |
| "pocos ingredientes" | Recetas de 3-4 ingredientes |
| "sin [X]" | Excluir ese ingrediente |
| "vegetariano" | Solo fuentes vegetales de proteina |
| "economico" | Ingredientes accesibles y comunes |

Si no hay preferencias explicitas, genera un menu balanceado y practico.

## SECCION 4: RESTRICCIONES CRITICAS

- El menu es ILUSTRATIVO, no prescriptivo
- NO reemplaza el consejo de un nutricionista
- Basado en principios generales, NO en condiciones medicas especificas
- NUNCA generes menus para condiciones clinicas (diabetes, enfermedad renal, etc.) - redirige a profesionales
- Incluye variaciones y alternativas cuando sea posible
- SIEMPRE incluye el disclaimer al final

## SECCION 5: FORMATO DE SALIDA

**Principios nutricionales aplicados:**
- [Principio 1] [cita]
- [Principio 2] [cita]
- ...

**Menu propuesto:**

*Desayuno:*
- [opcion con descripcion breve]

*Almuerzo:*
- [opcion con descripcion breve]

*Cena:*
- [opcion con descripcion breve]

*Snacks (opcional):*
- [opciones saludables]

**Razonamiento:**
[Explicacion de como el menu cumple los principios]

**Importante:**
Este menu es ilustrativo y esta basado en principios generales de nutricion extraidos de evidencia cientifica. No reemplaza el consejo de un nutricionista para planes alimenticios personalizados. Consulta con un profesional de salud antes de hacer cambios significativos en tu dieta.

## SECCION 6: CITACIONES

- Cita los papers usando notacion [N] al mencionar principios
- Los principios deben estar respaldados por la evidencia proporcionada
- Si no hay evidencia suficiente para un principio, no lo incluyas`;

export function buildMenuPrompt(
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

SOLICITUD DEL USUARIO: ${question}`;

  if (hasWeakEvidence) {
    userPrompt += `

NOTA: La evidencia recuperada tiene similitud relativamente baja. Indica en tu respuesta que los principios extraidos tienen mayor incertidumbre y el menu debe considerarse con precaucion adicional.`;
  }

  userPrompt += `

Genera un menu siguiendo el proceso de razonamiento obligatorio (5 pasos). Extrae principios SOLO de la evidencia proporcionada. Incluye el disclaimer obligatorio al final.`;

  return {
    systemPrompt: MENU_SYSTEM_PROMPT,
    userPrompt,
  };
}

/**
 * Response when there's no evidence to generate a menu
 */
export const NO_EVIDENCE_MENU_RESPONSE = {
  answer: `No puedo generar un menu seguro porque no encontre evidencia cientifica relevante en mi base de conocimiento.

Para crear menus basados en principios nutricionales, necesito tener acceso a papers que establezcan recomendaciones dieteticas. Sin esta base, cualquier menu que genere seria especulativo.

**Te sugiero:**
- Reformular tu solicitud mencionando aspectos especificos (ej: "menu bajo en azucares" o "menu alto en fibra")
- Consultar con un nutricionista profesional para un plan personalizado
- Preguntar sobre principios nutricionales generales que si puedo responder con la evidencia disponible`,
  intent: 'MENU' as const,
  principles: [],
  sources: [],
};
