/**
 * RAG System Types
 *
 * Core types for the Retrieval-Augmented Generation system.
 */

import type { LayerId, PaperLayerMetadata, NutritionGoal } from '@/lib/layers/types';

// System modes
export type SystemMode = 'chat' | 'menu';

// Paper metadata
export interface Paper {
  id: string;
  title: string;
  authors: string | null;
  year: number | null;
  journal: string | null;
  doi: string | null;
  study_type: string | null;
  focus: string | null;
  file_name: string;
  // Extended metadata
  layer_metadata?: PaperLayerMetadata;
}

export interface PaperChunk {
  id: string;
  paper_id: string;
  section: string | null;
  topic: string | null;
  content: string;
  metadata: Record<string, unknown>;
  similarity?: number;
}

export interface SearchResult {
  chunk_id: string;
  paper_id: string;
  section: string | null;
  topic: string | null;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
  paper_title: string;
  paper_authors: string | null;
  paper_year: number | null;
  paper_journal: string | null;
  paper_doi: string | null;
  // Layer information (if available)
  paper_layers?: LayerId[];
}

export interface RAGQuery {
  question: string;
  mode?: SystemMode;
  restrictions?: {
    onlyFromReviews?: boolean;
    excludeObservational?: boolean;
    requireRCT?: boolean;
  };
  // Layer-based filtering
  targetLayers?: LayerId[];
  goal?: NutritionGoal;
  topK?: number;
  threshold?: number;
}

export interface Citation {
  number: number;
  text: string;
  source: {
    title: string;
    year: number | null;
    section: string | null;
  };
}

// =============================================================================
// Response Types
// =============================================================================

// Base response fields shared by all response types
interface BaseResponse {
  answer: string;
  citations: Citation[];
  sources: SearchResult[];
  mode: SystemMode;
}

// Chat mode response (Q&A, educational)
export interface ChatResponse extends BaseResponse {
  mode: 'chat';
  confidence: 'high' | 'medium' | 'low';
  activeLayers: LayerId[];
  notes?: string;
  safetyWarning?: string;
}

// Menu mode response
export interface MenuResponse extends BaseResponse {
  mode: 'menu';
  pipelineStage: 'in_progress' | 'complete' | 'rejected';
  sessionId: string;
  principles: string[];
  goal: NutritionGoal;
  activeLayers: LayerId[];
  disclaimer: string;
  needsUserInput: boolean;
  question?: string;
}

// Safety rejection response
export interface SafetyRejectionResponse {
  mode: SystemMode;
  isRejection: true;
  reason: 'clinical_condition' | 'diagnostic_intent' | 'off_topic';
  detectedConditions: string[];
  answer: string;
  suggestions: string[];
  citations: [];
  sources: [];
}

// Union type for all possible responses
export type RAGResponse = ChatResponse | MenuResponse | SafetyRejectionResponse;

// =============================================================================
// Type Guards
// =============================================================================

export function isChatResponse(response: RAGResponse): response is ChatResponse {
  return response.mode === 'chat' && !('isRejection' in response);
}

export function isMenuResponse(response: RAGResponse): response is MenuResponse {
  return response.mode === 'menu' && !('isRejection' in response);
}

export function isSafetyRejection(response: RAGResponse): response is SafetyRejectionResponse {
  return 'isRejection' in response && response.isRejection === true;
}

// =============================================================================
// Configuration
// =============================================================================

// Confidence thresholds for evidence similarity
export const SIMILARITY_THRESHOLDS = {
  HIGH: 0.55,    // High confidence
  MEDIUM: 0.45,  // Medium confidence
  LOW: 0.30,     // Low confidence, include with warning
} as const;

// =============================================================================
// Legacy Types (for backwards compatibility)
// =============================================================================

export type Intent = 'QA' | 'MENU' | 'OFF_TOPIC';

export interface QAResponse extends BaseResponse {
  intent: 'QA';
  confidence?: 'high' | 'medium' | 'low';
  notes?: string;
}

export interface LegacyMenuResponse extends BaseResponse {
  intent: 'MENU';
  principles: string[];
  disclaimer: string;
}

export interface OffTopicResponse {
  intent: 'OFF_TOPIC';
  answer: string;
  suggestions: string[];
  citations: [];
  sources: [];
}

export type LegacyRAGResponse = QAResponse | LegacyMenuResponse | OffTopicResponse;

// Legacy type guard
export function isQAResponse(response: any): response is QAResponse {
  return response.intent === 'QA';
}

export function isLegacyMenuResponse(response: any): response is LegacyMenuResponse {
  return response.intent === 'MENU';
}

export function isOffTopicResponse(response: any): response is OffTopicResponse {
  return response.intent === 'OFF_TOPIC';
}
