/**
 * RAG Search Module
 *
 * Handles vector similarity search with layer-aware filtering and scoring.
 */

import { supabaseAdmin } from "@/lib/supabase/server";
import { generateEmbedding } from "@/lib/embeddings/openai";
import type { SearchResult, RAGQuery } from "./types";
import type { LayerId, NutritionGoal } from "@/lib/layers/types";
import { BASE_LAYERS, RESTRICTOR_LAYERS } from "@/lib/layers/types";
import {
  getPaperLayers,
  scorePaperRelevance,
  getLayersForGoal,
} from "@/lib/layers/classifier";

export interface SearchOptions {
  topK?: number;
  threshold?: number;
  targetLayers?: LayerId[];
  goal?: NutritionGoal;
  boostBaseLayers?: boolean;
}

/**
 * Search paper chunks with vector similarity
 */
export async function searchPaperChunks(
  query: string,
  options: SearchOptions = {}
): Promise<SearchResult[]> {
  const {
    topK = 5,
    threshold = 0.30, // Lower threshold to allow more results for filtering
    targetLayers,
    goal,
    boostBaseLayers = true,
  } = options;

  // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);

  // Search using the RPC function - get more results for filtering
  const searchCount = targetLayers ? topK * 3 : topK;

  const { data, error } = await supabaseAdmin.rpc("search_paper_chunks_with_paper", {
    query_embedding: queryEmbedding,
    match_threshold: threshold,
    match_count: searchCount,
  });

  if (error) {
    console.error("Search error:", error);
    throw new Error(`Failed to search paper chunks: ${error.message}`);
  }

  let results = (data || []) as SearchResult[];

  // Add layer information to results
  results = results.map((result) => ({
    ...result,
    paper_layers: getPaperLayers(result.paper_title) || [],
  }));

  // If target layers specified, filter and re-score
  if (targetLayers && targetLayers.length > 0) {
    results = filterAndScoreByLayers(results, targetLayers, boostBaseLayers);
  }

  // If goal specified, prioritize relevant layers
  if (goal) {
    const goalLayers = getLayersForGoal(goal);
    results = prioritizeByGoal(results, goalLayers);
  }

  // Return top K results
  return results.slice(0, topK);
}

/**
 * Filter and re-score results based on target layers
 */
function filterAndScoreByLayers(
  results: SearchResult[],
  targetLayers: LayerId[],
  boostBaseLayers: boolean
): SearchResult[] {
  return results
    .map((result) => {
      // Calculate layer relevance score
      const paperLayers = result.paper_layers || [];
      let layerScore = 0;

      for (const layer of paperLayers) {
        if (targetLayers.includes(layer)) {
          // Base layers get higher boost
          if (boostBaseLayers && BASE_LAYERS.includes(layer)) {
            layerScore += 0.15;
          } else if (RESTRICTOR_LAYERS.includes(layer)) {
            // Restrictors get smaller boost (they should modulate, not dominate)
            layerScore += 0.05;
          } else {
            layerScore += 0.10;
          }
        }
      }

      // Combine similarity with layer score
      const adjustedSimilarity = Math.min(result.similarity + layerScore, 1.0);

      return {
        ...result,
        similarity: adjustedSimilarity,
      };
    })
    .sort((a, b) => b.similarity - a.similarity);
}

/**
 * Prioritize results based on goal-relevant layers
 */
function prioritizeByGoal(
  results: SearchResult[],
  goalLayers: LayerId[]
): SearchResult[] {
  return results
    .map((result) => {
      const paperLayers = result.paper_layers || [];
      let goalBoost = 0;

      for (const layer of paperLayers) {
        if (goalLayers.includes(layer)) {
          goalBoost += 0.08;
        }
      }

      return {
        ...result,
        similarity: Math.min(result.similarity + goalBoost, 1.0),
      };
    })
    .sort((a, b) => b.similarity - a.similarity);
}

/**
 * Search specifically for base pattern evidence
 * Used to ensure menus always have foundational principles
 */
export async function searchBasePatternEvidence(
  query: string,
  topK: number = 3
): Promise<SearchResult[]> {
  return searchPaperChunks(query, {
    topK,
    threshold: 0.25,
    targetLayers: BASE_LAYERS,
    boostBaseLayers: true,
  });
}

/**
 * Search for evidence relevant to a specific goal
 */
export async function searchForGoal(
  query: string,
  goal: NutritionGoal,
  topK: number = 5
): Promise<SearchResult[]> {
  const goalLayers = getLayersForGoal(goal);

  return searchPaperChunks(query, {
    topK,
    threshold: 0.30,
    targetLayers: goalLayers,
    goal,
    boostBaseLayers: true,
  });
}

/**
 * Calculate confidence level based on search results
 */
export function calculateConfidence(
  results: SearchResult[]
): 'high' | 'medium' | 'low' {
  if (results.length === 0) {
    return 'low';
  }

  const avgSimilarity =
    results.reduce((sum, r) => sum + r.similarity, 0) / results.length;
  const maxSimilarity = Math.max(...results.map((r) => r.similarity));

  if (maxSimilarity >= 0.55 && avgSimilarity >= 0.45) {
    return 'high';
  } else if (maxSimilarity >= 0.40 || avgSimilarity >= 0.35) {
    return 'medium';
  }
  return 'low';
}

/**
 * Check if evidence has weak similarity scores
 */
export function hasWeakEvidence(results: SearchResult[]): boolean {
  if (results.length === 0) return true;

  const avgSimilarity =
    results.reduce((sum, r) => sum + r.similarity, 0) / results.length;

  return avgSimilarity < 0.45;
}
