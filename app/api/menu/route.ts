/**
 * Menu Generation API
 *
 * Single-shot menu generation endpoint.
 * Receives structured preferences, searches for evidence, builds a rich prompt,
 * and returns macros + meals from the LLM in one pass.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import OpenAI from "openai";
import { searchForGoal } from "@/lib/rag/search";
import { extractCitations } from "@/lib/rag/prompt";
import { buildMenuPipelinePrompt } from "@/lib/prompts/menu-pipeline-prompt";
import type { MenuPromptContext } from "@/lib/prompts/menu-pipeline-prompt";
import { buildClinicalRejectionResponse } from "@/lib/prompts/safety-prompt";
import { checkSafety, MENU_DISCLAIMER } from "@/lib/safety/guardrails";
import { resolveLayers, generateLayerContext } from "@/lib/layers/resolver";
import { getLayersForGoal } from "@/lib/layers/classifier";
import type { NutritionGoal, LayerId } from "@/lib/layers/types";
import type {
  MenuGenerationRequest,
  MenuGenerationResponse,
  MacroRecommendation,
  GeneratedMeal,
  MenuSafetyRejection,
} from "@/lib/pipeline/types";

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

// =============================================================================
// Request validation
// =============================================================================

const NUTRITION_GOALS = [
  "general_health",
  "digestion",
  "muscle_gain",
  "fat_loss",
  "energy_performance",
] as const;

const menuRequestSchema = z.object({
  primaryGoal: z.enum(NUTRITION_GOALS),
  secondaryGoals: z.array(z.enum(NUTRITION_GOALS)).default([]),
  dietStyle: z.enum(["mediterranean_strict", "mediterranean_hybrid", "general_healthy"]),
  complexity: z.enum(["simple", "moderate", "elaborate"]),
  excludedFoods: z.array(z.string()).default([]),
  mealsPerDay: z.union([z.literal(3), z.literal(4), z.literal(5)]),
  includeSnacks: z.boolean(),
});

// =============================================================================
// Goal display names for search query
// =============================================================================

const GOAL_SEARCH_TERMS: Record<NutritionGoal, string> = {
  general_health: "salud general alimentacion saludable",
  digestion: "digestion fibra microbiota",
  muscle_gain: "ganancia muscular proteina",
  fat_loss: "perdida de grasa composicion corporal",
  energy_performance: "energia rendimiento deportivo",
};

const DIET_STYLE_SEARCH_TERMS: Record<string, string> = {
  mediterranean_strict: "dieta mediterranea",
  mediterranean_hybrid: "dieta mediterranea alimentacion",
  general_healthy: "alimentacion saludable",
};

// =============================================================================
// Main handler
// =============================================================================

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    console.log("[MENU DEBUG] Request:", JSON.stringify(body, null, 2));

    // Validate request
    const validation = menuRequestSchema.safeParse(body);
    if (!validation.success) {
      console.log("[MENU DEBUG] Validation failed:", validation.error.issues);
      return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues },
        { status: 400 }
      );
    }

    const menuRequest = validation.data as MenuGenerationRequest;

    // Safety check on excluded foods text (could contain clinical conditions)
    const excludedFoodsText = menuRequest.excludedFoods.join(" ");
    if (excludedFoodsText.length > 0) {
      const safetyCheck = checkSafety(excludedFoodsText, "menu");
      if (safetyCheck.requiresRejection) {
        console.log("[MENU DEBUG] Safety rejection on excluded foods:", safetyCheck.detectedConditions);
        return NextResponse.json<MenuSafetyRejection>({
          mode: "menu",
          isRejection: true,
          reason: "clinical_condition",
          detectedConditions: safetyCheck.detectedConditions,
          answer:
            safetyCheck.suggestedResponse ||
            buildClinicalRejectionResponse(safetyCheck.detectedConditions),
          suggestions: [
            "Consulta con un nutricionista clinico",
            "Pregunta sobre principios generales de nutricion",
          ],
        });
      }
    }

    // Compute active layers from primary + secondary goals
    const primaryLayers = getLayersForGoal(menuRequest.primaryGoal);
    const secondaryLayerSets = menuRequest.secondaryGoals.map((g) => getLayersForGoal(g));
    const allLayersSet = new Set<LayerId>(primaryLayers);
    for (const layers of secondaryLayerSets) {
      for (const layer of layers) {
        allLayersSet.add(layer);
      }
    }
    const allLayers = Array.from(allLayersSet);

    console.log("[MENU DEBUG] Primary goal layers:", primaryLayers);
    console.log("[MENU DEBUG] Secondary goals:", menuRequest.secondaryGoals);
    console.log("[MENU DEBUG] All layers (merged):", allLayers);

    // Resolve layers (handles conflicts, priority)
    const resolution = resolveLayers(menuRequest.primaryGoal, allLayers, "menu");
    const activeLayers = resolution.activeLayers;

    console.log("[MENU DEBUG] Active layers (resolved):", activeLayers);
    if (resolution.warnings.length > 0) {
      console.log("[MENU DEBUG] Layer warnings:", resolution.warnings);
    }

    // Build search query from goals + diet style
    const searchTerms = [
      GOAL_SEARCH_TERMS[menuRequest.primaryGoal],
      ...menuRequest.secondaryGoals.map((g) => GOAL_SEARCH_TERMS[g]),
      DIET_STYLE_SEARCH_TERMS[menuRequest.dietStyle],
      "menu",
    ].join(" ");

    console.log("[MENU DEBUG] Search query:", searchTerms);

    // Search for evidence
    const searchResults = await searchForGoal(searchTerms, menuRequest.primaryGoal, 6);

    console.log("[MENU DEBUG] Evidence found:", searchResults.length, "chunks");

    // Build layer principles context
    const layerPrinciples = generateLayerContext(activeLayers);

    // Build prompt context
    const promptContext: MenuPromptContext = {
      request: menuRequest,
      activeLayers,
      layerPrinciples,
      searchResults,
    };

    const { systemPrompt, userPrompt } = buildMenuPipelinePrompt(promptContext);

    console.log("[MENU DEBUG] System prompt:", systemPrompt);
    console.log("[MENU DEBUG] User prompt:", userPrompt);

    // Call LLM
    const openai = getOpenAI();
    const CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";

    const completion = await openai.chat.completions.create({
      model: CHAT_MODEL,
      temperature: 0.4,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const rawAnswer = completion.choices[0]?.message?.content || "";
    console.log("[MENU DEBUG] LLM raw response:", rawAnswer);

    // Extract citations
    const citations = extractCitations(rawAnswer, searchResults);

    // Parse JSON from LLM response
    const parsed = parseLLMResponse(rawAnswer);

    console.log("[MENU DEBUG] Parsed macros:", JSON.stringify(parsed.macros, null, 2));
    console.log("[MENU DEBUG] Parsed meals:", parsed.meals.length, "meals");

    // Build response
    const response: MenuGenerationResponse = {
      mode: "menu",
      answer: rawAnswer,
      macros: parsed.macros,
      meals: parsed.meals,
      principles: parsed.principles,
      goal: menuRequest.primaryGoal,
      activeLayers,
      disclaimer: MENU_DISCLAIMER,
      sources: searchResults,
      citations,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("[MENU DEBUG] API error:", error);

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

// =============================================================================
// Response parser
// =============================================================================

interface ParsedLLMResponse {
  macros: MacroRecommendation;
  meals: GeneratedMeal[];
  principles: string[];
  explanation: string;
}

const DEFAULT_MACROS: MacroRecommendation = {
  calories: 2000,
  protein: { grams: 100, percentage: 20 },
  carbs: { grams: 250, percentage: 50 },
  fat: { grams: 67, percentage: 30 },
  reasoning: "Distribucion equilibrada por defecto",
};

function parseLLMResponse(rawText: string): ParsedLLMResponse {
  // Try to extract JSON from ```json ... ``` blocks
  const jsonMatch = rawText.match(/```json\s*([\s\S]*?)```/);

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1].trim());
      console.log("[MENU DEBUG] Successfully parsed JSON from response");

      return {
        macros: {
          calories: parsed.macros?.calories ?? DEFAULT_MACROS.calories,
          protein: {
            grams: parsed.macros?.protein?.grams ?? DEFAULT_MACROS.protein.grams,
            percentage: parsed.macros?.protein?.percentage ?? DEFAULT_MACROS.protein.percentage,
          },
          carbs: {
            grams: parsed.macros?.carbs?.grams ?? DEFAULT_MACROS.carbs.grams,
            percentage: parsed.macros?.carbs?.percentage ?? DEFAULT_MACROS.carbs.percentage,
          },
          fat: {
            grams: parsed.macros?.fat?.grams ?? DEFAULT_MACROS.fat.grams,
            percentage: parsed.macros?.fat?.percentage ?? DEFAULT_MACROS.fat.percentage,
          },
          reasoning: parsed.macros?.reasoning ?? DEFAULT_MACROS.reasoning,
        },
        meals: Array.isArray(parsed.meals)
          ? parsed.meals.map((m: any) => ({
              name: m.name || "Comida",
              items: Array.isArray(m.items) ? m.items : [],
              description: m.description || undefined,
            }))
          : [],
        principles: Array.isArray(parsed.principles) ? parsed.principles : [],
        explanation: parsed.explanation || "",
      };
    } catch (e) {
      console.log("[MENU DEBUG] JSON parse failed, using fallback:", e);
    }
  }

  // Fallback: return defaults with raw text
  console.log("[MENU DEBUG] No JSON block found, using fallback parsing");
  return {
    macros: DEFAULT_MACROS,
    meals: [],
    principles: [],
    explanation: rawText,
  };
}
