/**
 * Chat Mode API (RAG)
 *
 * This endpoint handles CHAT MODE ONLY:
 * - Evidence-guided nutrition Q&A
 * - Educational explanations
 * - NEVER generates menus
 *
 * Menu generation is handled exclusively by /api/menu
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import OpenAI from "openai";
import { searchPaperChunks, calculateConfidence, hasWeakEvidence } from "@/lib/rag/search";
import { extractCitations } from "@/lib/rag/prompt";
import { buildChatPrompt, MENU_REDIRECT_RESPONSE } from "@/lib/prompts/chat-prompt";
import {
  OFF_TOPIC_RESPONSE,
  CHAT_MENU_REDIRECT,
  DIAGNOSTIC_REJECTION_RESPONSE,
  WEAK_EVIDENCE_WARNING,
} from "@/lib/prompts/safety-prompt";
import { checkSafety, detectDogmaPatterns } from "@/lib/safety/guardrails";
import { getLayersForGoal, BASE_LAYERS } from "@/lib/layers/classifier";
import { detectIntentHeuristic } from "@/lib/intent/heuristics";
import type { ChatResponse, SafetyRejectionResponse, RAGQuery } from "@/lib/rag/types";
import type { LayerId } from "@/lib/layers/types";

let openaiInstance: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiInstance) {
    openaiInstance = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: parseInt(process.env.OPENAI_TIMEOUT || "30000"),
    });
  }
  return openaiInstance;
}

// Request validation schema
const querySchema = z.object({
  question: z.string().min(5, "Question must be at least 5 characters"),
  restrictions: z
    .object({
      onlyFromReviews: z.boolean().optional(),
      excludeObservational: z.boolean().optional(),
      requireRCT: z.boolean().optional(),
    })
    .optional(),
  topK: z.number().min(1).max(20).optional(),
  threshold: z.number().min(0).max(1).optional(),
});

// Patterns that suggest user wants a menu (redirect, don't generate)
const MENU_REQUEST_PATTERNS = [
  /\b(menu|menú)\b/i,
  /\b(plan de comidas?|meal plan)\b/i,
  /\b(dame|genera|crea|diseña|hazme).{0,20}(comidas?|desayuno|almuerzo|cena|merienda)/i,
  /\b(recomienda|sugiere).{0,20}(platos?|comidas?|recetas?)/i,
  /\b(ejemplo|ejemplos)\s+de\s+(dieta|alimentación|alimentacion|comidas?)/i,
  /\b(arma|armame|armar).{0,15}(dieta|menu|menú|plan)/i,
];

// Patterns that indicate health context (should NOT redirect to menu)
const HEALTH_CONTEXT_PATTERNS = [
  /\b(hinchad[oa]|hinchazón|inflamad[oa]|inflamación)\b/i,
  /\b(malestar|dolor|molestia|ardor)\b/i,
  /\b(digestión|digestivo|estomac|intestin|gastrit)\b/i,
  /\b(diarrea|estreñimiento|náusea|vómito)\b/i,
  /\b(alergia|intolerancia|sensibilidad)\b/i,
  /\b(diabetes|colesterol|presión|hipertens)\b/i,
  /\b(si tengo|si me siento|cuando tengo|cuando me siento)\b/i,
  /\b(mejorar|aliviar|reducir|evitar).{0,15}(síntomas?|molestia|malestar)\b/i,
];

/**
 * Check if the user is requesting a menu
 * Returns false if the question has health context (educational Q&A)
 */
function isMenuRequest(question: string): boolean {
  // If there's health context, treat as Q&A not menu request
  const hasHealthContext = HEALTH_CONTEXT_PATTERNS.some((pattern) => pattern.test(question));
  if (hasHealthContext) {
    return false;
  }

  return MENU_REQUEST_PATTERNS.some((pattern) => pattern.test(question));
}

/**
 * Build the menu redirect response
 */
function buildMenuRedirectResponse(): ChatResponse {
  return {
    mode: "chat",
    answer: CHAT_MENU_REDIRECT,
    confidence: "high",
    activeLayers: BASE_LAYERS,
    citations: [],
    sources: [],
    notes: "El usuario solicito un menu. Redirigiendo al boton de crear menu.",
  };
}

/**
 * Build response for no evidence found
 */
function buildNoEvidenceResponse(question: string): ChatResponse {
  return {
    mode: "chat",
    answer: `No encontre informacion relevante en la evidencia cientifica disponible para responder tu pregunta sobre "${question}".

Puedo ayudarte con temas relacionados con:
- Efectos del azucar y carbohidratos en la salud
- Principios de alimentacion saludable
- Dieta mediterranea y patrones dieteticos
- Inflamacion y nutricion

¿Te gustaria reformular tu pregunta o explorar alguno de estos temas?`,
    confidence: "low",
    activeLayers: BASE_LAYERS,
    citations: [],
    sources: [],
    notes: "Sin evidencia disponible en la base de conocimiento.",
  };
}

/**
 * Main POST handler for chat
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();

    // Validate request
    const validation = querySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues },
        { status: 400 }
      );
    }

    const query: RAGQuery = {
      question: validation.data.question,
      mode: "chat",
      restrictions: validation.data.restrictions,
      topK: validation.data.topK || 5,
      threshold: validation.data.threshold || 0.30,
    };

    // Step 1: Check for off-topic using heuristics
    const heuristicResult = detectIntentHeuristic(query.question);

    if (heuristicResult.intent === "OFF_TOPIC") {
      return NextResponse.json<SafetyRejectionResponse>({
        mode: "chat",
        isRejection: true,
        reason: "off_topic",
        detectedConditions: [],
        answer: OFF_TOPIC_RESPONSE,
        suggestions: [
          "Pregunta sobre los efectos del azucar en la salud",
          "Consulta sobre principios de alimentacion saludable",
          "Pregunta sobre la dieta mediterranea",
        ],
        citations: [],
        sources: [],
      });
    }

    // Step 2: Check for menu request -> Redirect to button
    if (isMenuRequest(query.question)) {
      console.log("Menu request detected in chat, redirecting to button");
      return NextResponse.json<ChatResponse>(buildMenuRedirectResponse());
    }

    // Step 3: Safety check
    const safetyCheck = checkSafety(query.question, "chat");

    if (safetyCheck.requiresReferral && safetyCheck.detectedConditions.length > 0) {
      // Clinical condition detected - provide info but with referral
      console.log("Clinical condition detected:", safetyCheck.detectedConditions);
    }

    if (safetyCheck.requiresRejection) {
      return NextResponse.json<SafetyRejectionResponse>({
        mode: "chat",
        isRejection: true,
        reason: "diagnostic_intent",
        detectedConditions: safetyCheck.detectedConditions,
        answer: DIAGNOSTIC_REJECTION_RESPONSE,
        suggestions: [
          "Consulta con un profesional de salud",
          "Pregunta sobre principios generales de nutricion",
        ],
        citations: [],
        sources: [],
      });
    }

    // Step 4: Determine active layers
    const activeLayers: LayerId[] = [...BASE_LAYERS];

    // Add layers based on question content
    if (/\b(digesti|estomago|estomacal|intestin|gut|microbi|hinchad|hinchaz|malestar|gastrit|colón|colon)/i.test(query.question)) {
      activeLayers.push("L2", "L3");
    }
    if (/\b(inflam|anti-inflam|hinchad|hinchaz)/i.test(query.question)) {
      activeLayers.push("L4");
    }
    if (/\b(azucar|sugar|fructos|glucos)/i.test(query.question)) {
      activeLayers.push("L8");
    }

    // Step 5: Search for relevant evidence
    // Lower threshold (0.20) to find more potentially relevant evidence
    // The LLM will determine what's actually useful
    const searchResults = await searchPaperChunks(query.question, {
      topK: Math.max(query.topK || 5, 8), // Get more results
      threshold: 0.20, // Lower threshold to find more evidence
      targetLayers: activeLayers,
      boostBaseLayers: true,
    });

    console.log(`Chat: Found ${searchResults.length} chunks`);

    // Step 6: Calculate confidence (even with 0 results, we'll use LLM knowledge)
    const hasEvidence = searchResults.length > 0;
    const confidence = hasEvidence ? calculateConfidence(searchResults) : 'low';
    const weakEvidence = !hasEvidence || hasWeakEvidence(searchResults);

    // Step 7: Check for dogma patterns (warn but continue)
    const dogmaPatterns = detectDogmaPatterns(query.question);
    let safetyWarning: string | undefined;

    if (dogmaPatterns.length > 0) {
      safetyWarning = `La pregunta contiene patrones que podrian reflejar mitos dieteticos (${dogmaPatterns.join(", ")}). La respuesta se basa en evidencia cientifica.`;
    }

    // Step 8: Build prompt and generate response
    // Now allows LLM to respond even without direct evidence
    const { systemPrompt, userPrompt } = buildChatPrompt(
      query.question,
      searchResults,
      activeLayers,
      {
        hasWeakEvidence: weakEvidence,
        safetyWarning,
        noDirectEvidence: !hasEvidence
      }
    );

    const openai = getOpenAI();
    const CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";
    const TEMPERATURE = parseFloat(process.env.OPENAI_TEMPERATURE || "0.3");

    const completion = await openai.chat.completions.create({
      model: CHAT_MODEL,
      temperature: TEMPERATURE,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const answer = completion.choices[0]?.message?.content || "";
    const citations = extractCitations(answer, searchResults);

    // Step 10: Build response
    const response: ChatResponse = {
      mode: "chat",
      answer,
      confidence,
      activeLayers,
      citations,
      sources: searchResults,
      notes: weakEvidence ? WEAK_EVIDENCE_WARNING : undefined,
      safetyWarning,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Chat API error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
