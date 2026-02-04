/**
 * Safety Prompts
 *
 * For off-scope rejections and safety redirections.
 * These are mostly static responses, not LLM-generated.
 */

/**
 * Response for clinical conditions in menu mode
 */
export function buildClinicalRejectionResponse(conditions: string[]): string {
  const conditionList = conditions.join(', ');

  return `## No puedo generar este menu

Mencionas **${conditionList}**, que es una condicion clinica que requiere atencion medica especializada.

### Por que no puedo ayudar con esto:

- Los planes alimenticios para condiciones clinicas requieren evaluacion medica individual
- Las necesidades nutricionales varian segun la severidad y tratamiento
- Recomendaciones genericas podrian ser contraproducentes o peligrosas

### Te recomiendo:

1. **Consultar con tu medico** sobre tus necesidades nutricionales especificas
2. **Trabajar con un nutricionista clinico** que pueda crear un plan personalizado
3. **Seguir las indicaciones** de tu equipo de salud

### Lo que si puedo hacer:

Puedo compartir informacion educativa general sobre nutricion basada en evidencia. Por ejemplo:
- Principios generales de alimentacion saludable
- Que dice la ciencia sobre diferentes nutrientes
- Como funcionan los patrones dieteticos saludables

¿Te gustaria informacion educativa sobre algun tema de nutricion general?`;
}

/**
 * Response for diagnostic intent
 */
export const DIAGNOSTIC_REJECTION_RESPONSE = `## Fuera de mi alcance

Parece que buscas **diagnostico o tratamiento medico**. Esto esta fuera de mis capacidades como asistente de nutricion educativo.

### No puedo:

- Diagnosticar condiciones de salud
- Recomendar tratamientos medicos
- Prescribir suplementos con dosis especificas
- Evaluar sintomas clinicos

### Te recomiendo:

1. **Consultar con un profesional de salud** para diagnostico
2. **No autodiagnosticarte** basandote en informacion general
3. **Obtener recomendaciones** de medicos calificados

### Lo que si puedo hacer:

- Explicar conceptos de nutricion
- Compartir lo que indica la evidencia cientifica
- Informar sobre principios de alimentacion saludable

¿Hay algo sobre nutricion general en lo que pueda ayudarte?`;

/**
 * Response for completely off-topic questions
 */
export const OFF_TOPIC_RESPONSE = `## Fuera de mi area de conocimiento

Esta pregunta esta fuera del alcance de mi conocimiento sobre nutricion basada en evidencia cientifica.

### Puedo ayudarte con:

- **Preguntas sobre nutricion**: efectos de nutrientes, alimentos, patrones dieteticos
- **Informacion basada en evidencia**: que dicen los estudios sobre alimentacion
- **Creacion de menus**: menus ilustrativos basados en principios cientificos (usa el boton "Crear Menu")

### Ejemplos de preguntas que puedo responder:

- "¿Que dice la evidencia sobre el azucar y la salud?"
- "¿Como afecta la fibra a la digestion?"
- "¿Cuales son los principios de una dieta mediterranea?"

¿Tienes alguna pregunta sobre nutricion?`;

/**
 * Response for menu request in chat mode
 */
export const CHAT_MENU_REDIRECT = `## Crear Menu

Para generar un menu personalizado basado en evidencia cientifica, usa el boton **"Crear Menu"** en la interfaz.

### El asistente de menus te ayudara a:

1. **Definir tu objetivo** (salud general, digestion, energia, etc.)
2. **Indicar preferencias** (simple, variado, economico)
3. **Ver los principios** extraidos de la evidencia
4. **Recibir un menu** con explicacion de por que funciona

### Mientras tanto:

Puedo responder preguntas educativas sobre nutricion. Por ejemplo:
- ¿Que hace saludable a un patron alimenticio?
- ¿Como funciona la dieta mediterranea?
- ¿Que dice la evidencia sobre diferentes nutrientes?

¿Hay algo sobre principios de nutricion que te gustaria entender mejor?`;

/**
 * Disclaimer for educational content
 */
export const EDUCATIONAL_DISCLAIMER = `---
*Esta informacion es educativa y basada en evidencia cientifica general. No constituye consejo medico personalizado. Consulta con profesionales de salud para decisiones individuales.*`;

/**
 * Disclaimer for menus
 */
export const MENU_DISCLAIMER_FULL = `---
**Importante:** Este menu es ilustrativo y educativo, basado en principios generales de nutricion extraidos de evidencia cientifica. No constituye consejo medico ni reemplaza la orientacion de un nutricionista o profesional de salud. Consulta con un profesional antes de hacer cambios significativos en tu dieta, especialmente si tienes condiciones de salud.`;

/**
 * Warning for weak evidence
 */
export const WEAK_EVIDENCE_WARNING = `**Nota sobre la evidencia:** La informacion disponible sobre este tema especifico es limitada. Las conclusiones deben considerarse con cautela y pueden requerir mas investigacion.`;

/**
 * Warning for restrictor layers dominating
 */
export const RESTRICTOR_WARNING = `**Nota:** Las recomendaciones restrictivas (como limitar ciertos alimentos) deben considerarse en el contexto de una dieta equilibrada. Los principios base de alimentacion saludable siempre tienen prioridad sobre restricciones especificas.`;
