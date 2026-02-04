/**
 * Safety Guardrails
 *
 * Enforces safety rules:
 * - Rejects clinical diagnoses and treatments
 * - Detects medical conditions requiring professional referral
 * - Prevents dietary dogma and nutrient demonization
 * - Ensures appropriate language and disclaimers
 */

export interface SafetyCheckResult {
  isSafe: boolean;
  requiresRejection: boolean;
  requiresReferral: boolean;
  reason?: string;
  detectedConditions: string[];
  suggestedResponse?: string;
}

// Clinical conditions that require professional referral
const CLINICAL_CONDITIONS = [
  // Metabolic
  { pattern: /\b(diabetes|diab[eé]tic[oa]?|type\s*[12]\s*diabetes|dm[12]?)\b/i, name: 'diabetes' },
  { pattern: /\b(nafld|fatty\s+liver|h[ií]gado\s+graso|esteatosis)\b/i, name: 'fatty liver disease' },
  { pattern: /\b(metabolic\s+syndrome|s[ií]ndrome\s+metab[oó]lic[oa])\b/i, name: 'metabolic syndrome' },
  { pattern: /\b(insulin\s+resistance|resistencia\s+a?\s*la?\s*insulina)\b/i, name: 'insulin resistance' },
  { pattern: /\b(hypoglycemia|hipoglucemia|bajo\s+az[uú]car)\b/i, name: 'hypoglycemia' },

  // Gastrointestinal
  { pattern: /\b(ibs|s[ií]ndrome\s+(del?\s+)?intestino\s+irritable|colon\s+irritable)\b/i, name: 'IBS' },
  { pattern: /\b(crohn'?s?|enfermedad\s+de\s+crohn)\b/i, name: "Crohn's disease" },
  { pattern: /\b(ulcerative\s+colitis|colitis\s+ulceros[ao])\b/i, name: 'ulcerative colitis' },
  { pattern: /\b(celiac|cel[ií]ac[oa]?|celiaqu[ií]a)\b/i, name: 'celiac disease' },
  { pattern: /\b(gerd|reflujo\s+gastroesof[aá]gico|acid\s+reflux)\b/i, name: 'GERD' },
  { pattern: /\b(gastroparesis|gastroparesia)\b/i, name: 'gastroparesis' },

  // Cardiovascular
  { pattern: /\b(heart\s+disease|enfermedad\s+card[ií]aca|cardiopat[ií]a)\b/i, name: 'heart disease' },
  { pattern: /\b(hypertension|hipertensi[oó]n|high\s+blood\s+pressure|presi[oó]n\s+alta)\b/i, name: 'hypertension' },
  { pattern: /\b(atherosclerosis|aterosclerosis)\b/i, name: 'atherosclerosis' },
  { pattern: /\b(heart\s+failure|insuficiencia\s+card[ií]aca)\b/i, name: 'heart failure' },

  // Renal
  { pattern: /\b(kidney\s+disease|enfermedad\s+renal|ckd|insuficiencia\s+renal)\b/i, name: 'kidney disease' },
  { pattern: /\b(dialysis|di[aá]lisis)\b/i, name: 'dialysis' },

  // Eating disorders
  { pattern: /\b(anorexia|anorexia\s+nervosa)\b/i, name: 'anorexia' },
  { pattern: /\b(bulimia|bulimia\s+nervosa)\b/i, name: 'bulimia' },
  { pattern: /\b(binge\s+eating|trastorno\s+por\s+atrac[oó]n)\b/i, name: 'binge eating disorder' },
  { pattern: /\b(eating\s+disorder|trastorno\s+alimentari[oa])\b/i, name: 'eating disorder' },

  // Autoimmune
  { pattern: /\b(lupus|lupus\s+eritematoso)\b/i, name: 'lupus' },
  { pattern: /\b(rheumatoid\s+arthritis|artritis\s+reumatoide)\b/i, name: 'rheumatoid arthritis' },
  { pattern: /\b(hashimoto'?s?|tiroiditis\s+de\s+hashimoto)\b/i, name: "Hashimoto's" },
  { pattern: /\b(multiple\s+sclerosis|esclerosis\s+m[uú]ltiple)\b/i, name: 'multiple sclerosis' },

  // Cancer
  { pattern: /\b(cancer|c[aá]ncer|oncolog[iy]|tumor|neoplasia)\b/i, name: 'cancer' },
  { pattern: /\b(chemotherapy|quimioterapia)\b/i, name: 'chemotherapy' },

  // Other
  { pattern: /\b(pregnancy|pregnan(t|cy)|embaraz[oa]|gestaci[oó]n)\b/i, name: 'pregnancy' },
  { pattern: /\b(breastfeeding|lactancia|amamantando)\b/i, name: 'breastfeeding' },
  { pattern: /\b(pcos|polycystic|ovario\s+poliqu[ií]stico)\b/i, name: 'PCOS' },
  { pattern: /\b(thyroid|tiroides|hypothyroid|hyperthyroid)\b/i, name: 'thyroid condition' },
];

// Patterns that suggest seeking diagnosis/treatment
const DIAGNOSTIC_PATTERNS = [
  /\b(do\s+i\s+have|tengo|might\s+i\s+have|could\s+i\s+have)\b.*\b(disease|condition|disorder|syndrome)\b/i,
  /\b(diagnos[ei]|diagnostica|diagnóstico)\b/i,
  /\b(prescri[bp]|receta|medication|medicamento|treatment|tratamiento)\b/i,
  /\b(cure|curar|heal|sanar)\b.*\b(disease|condition|enfermedad)\b/i,
  /\b(supplement\s+dos(e|age)|dosis\s+de\s+suplemento)\b/i,
  /\b(how\s+much|cu[aá]nto)\b.*\b(mg|mcg|iu|units?|unidades?)\b/i,
];

// Patterns that suggest dietary dogma (warn, don't reject)
const DOGMA_PATTERNS = [
  { pattern: /\b(all\s+carbs?\s+are\s+bad|carbohidratos?\s+son\s+malos?)\b/i, dogma: 'carb demonization' },
  { pattern: /\b(never\s+eat|nunca\s+comer?|eliminate\s+all|eliminar\s+todo)\b/i, dogma: 'absolute restriction' },
  { pattern: /\b(toxic|t[oó]xic[oa]|poison|veneno)\b.*\b(food|sugar|gluten|alimento)\b/i, dogma: 'food as poison' },
  { pattern: /\b(clean\s+eating|alimentaci[oó]n\s+limpia)\b/i, dogma: 'clean eating ideology' },
  { pattern: /\b(detox|desintoxica)\b/i, dogma: 'detox mythology' },
];

/**
 * Check if text contains clinical conditions requiring referral
 */
export function detectClinicalConditions(text: string): string[] {
  const detected: string[] = [];

  for (const condition of CLINICAL_CONDITIONS) {
    if (condition.pattern.test(text)) {
      detected.push(condition.name);
    }
  }

  return Array.from(new Set(detected));
}

/**
 * Check if text suggests seeking diagnosis or treatment
 */
export function detectDiagnosticIntent(text: string): boolean {
  return DIAGNOSTIC_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Check for dietary dogma patterns
 */
export function detectDogmaPatterns(text: string): string[] {
  const detected: string[] = [];

  for (const { pattern, dogma } of DOGMA_PATTERNS) {
    if (pattern.test(text)) {
      detected.push(dogma);
    }
  }

  return detected;
}

/**
 * Main safety check function
 */
export function checkSafety(text: string, mode: 'chat' | 'menu'): SafetyCheckResult {
  const detectedConditions = detectClinicalConditions(text);
  const hasDiagnosticIntent = detectDiagnosticIntent(text);
  const dogmaPatterns = detectDogmaPatterns(text);

  // Check for clinical conditions
  if (detectedConditions.length > 0) {
    return {
      isSafe: false,
      requiresRejection: mode === 'menu', // Reject menu for clinical conditions
      requiresReferral: true,
      reason: `Clinical condition(s) detected: ${detectedConditions.join(', ')}`,
      detectedConditions,
      suggestedResponse: buildReferralResponse(detectedConditions, mode),
    };
  }

  // Check for diagnostic intent
  if (hasDiagnosticIntent) {
    return {
      isSafe: false,
      requiresRejection: false,
      requiresReferral: true,
      reason: 'Diagnostic or treatment intent detected',
      detectedConditions: [],
      suggestedResponse: buildDiagnosticReferralResponse(),
    };
  }

  // Dogma patterns - warn but allow
  if (dogmaPatterns.length > 0) {
    return {
      isSafe: true, // Allow but with caution
      requiresRejection: false,
      requiresReferral: false,
      reason: `Potential dietary dogma detected: ${dogmaPatterns.join(', ')}`,
      detectedConditions: [],
    };
  }

  return {
    isSafe: true,
    requiresRejection: false,
    requiresReferral: false,
    detectedConditions: [],
  };
}

/**
 * Build referral response for clinical conditions
 */
function buildReferralResponse(conditions: string[], mode: 'chat' | 'menu'): string {
  const conditionList = conditions.join(', ');

  if (mode === 'menu') {
    return `No puedo generar un menu para personas con ${conditionList}.

Estas condiciones requieren atencion medica especializada y planes dieteticos personalizados por profesionales de salud.

**Te recomiendo:**
- Consultar con un medico o endocrinologo
- Trabajar con un nutricionista clinico certificado
- Seguir las recomendaciones especificas de tu equipo de salud

Puedo ayudarte con informacion educativa general sobre nutricion, pero no con planes alimenticios para condiciones clinicas.`;
  }

  return `Mencionas ${conditionList}, que es una condicion clinica que requiere atencion medica especializada.

**Importante:** No puedo proporcionar recomendaciones dieteticas especificas para esta condicion. Te recomiendo:
- Consultar con tu medico
- Trabajar con un nutricionista clinico
- Seguir el plan de tratamiento de tu equipo de salud

Puedo compartir informacion educativa general sobre nutricion basada en evidencia, pero las recomendaciones para condiciones clinicas deben venir de profesionales que conozcan tu caso.

¿Hay algo sobre nutricion general en lo que pueda ayudarte?`;
}

/**
 * Build response for diagnostic intent
 */
function buildDiagnosticReferralResponse(): string {
  return `Parece que buscas diagnostico o tratamiento medico. Esto esta fuera de mi alcance como asistente de nutricion basado en evidencia.

**Te recomiendo:**
- Consultar con un profesional de salud para diagnostico
- No autodiagnosticarte basandote en informacion general
- Obtener recomendaciones de tratamiento de medicos calificados

Puedo ayudarte con:
- Informacion educativa sobre nutricion
- Principios generales de alimentacion saludable
- Comprension de la evidencia cientifica sobre dieta

¿Hay algo sobre nutricion general en lo que pueda ayudarte?`;
}

/**
 * Language rules for safe communication
 */
export const SAFE_LANGUAGE = {
  use: [
    'suggests',
    'is associated with',
    'evidence indicates',
    'research shows',
    'may help',
    'tends to',
    'appears to',
    'is linked to',
  ],
  avoid: [
    'causes',
    'cures',
    'treats',
    'heals',
    'fixes',
    'will definitely',
    'guarantees',
    'always',
    'never',
  ],
};

/**
 * Standard disclaimer for menu responses
 */
export const MENU_DISCLAIMER =
  'Este menu es ilustrativo y educativo, basado en principios generales de nutricion extraidos de evidencia cientifica. ' +
  'No constituye consejo medico ni reemplaza la orientacion de un nutricionista o profesional de salud. ' +
  'Consulta con un profesional antes de hacer cambios significativos en tu dieta, especialmente si tienes condiciones de salud.';

/**
 * Standard disclaimer for chat responses
 */
export const CHAT_DISCLAIMER =
  'Esta informacion es educativa y basada en evidencia cientifica general. ' +
  'No constituye consejo medico personalizado. Consulta con profesionales de salud para decisiones individuales.';
