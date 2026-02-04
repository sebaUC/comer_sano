/**
 * Paper Layer Classifier
 *
 * Maps papers to their knowledge layers based on metadata.
 * Loads classifications from papers/metadata.json
 */

import * as fs from 'fs';
import * as path from 'path';
import type {
  LayerId,
  PaperLayerMetadata,
  NutritionGoal,
  EvidenceType,
  PaperRole,
} from './types';
import {
  LAYER_DEFINITIONS,
  GOAL_TO_LAYERS,
  BASE_LAYERS,
  RESTRICTOR_LAYERS,
} from './types';

// Re-export constants from types
export { BASE_LAYERS, RESTRICTOR_LAYERS, CONTEXT_ONLY_LAYERS } from './types';

/**
 * Paper classification cache
 */
let paperClassificationsCache: Record<string, PaperLayerMetadata> | null = null;

/**
 * Load paper classifications from metadata.json
 */
function loadPaperClassifications(): Record<string, PaperLayerMetadata> {
  if (paperClassificationsCache) {
    return paperClassificationsCache;
  }

  const classifications: Record<string, PaperLayerMetadata> = {};

  // Try to find metadata.json
  const possiblePaths = [
    path.join(process.cwd(), 'papers', 'metadata.json'),
    path.join(__dirname, '../../papers/metadata.json'),
    path.join(__dirname, '../../../papers/metadata.json'),
  ];

  let metadataPath: string | null = null;
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      metadataPath = p;
      break;
    }
  }

  if (!metadataPath) {
    console.warn('metadata.json not found, using empty classifications');
    paperClassificationsCache = classifications;
    return classifications;
  }

  try {
    const content = fs.readFileSync(metadataPath, 'utf-8');
    const metadata = JSON.parse(content);

    for (const [filename, paper] of Object.entries(metadata)) {
      const paperData = paper as any;

      if (paperData.title && paperData.layers) {
        const classification: PaperLayerMetadata = {
          layers: paperData.layers as LayerId[],
          evidence_type: (paperData.evidence_type || paperData.study_type || 'narrative_review') as EvidenceType,
          role: (paperData.role || 'explanatory') as PaperRole,
          scope_limits: paperData.scope_limits || '',
        };

        // Map by title
        classifications[paperData.title] = classification;
        // Also map by filename
        classifications[filename] = classification;
      }
    }
  } catch (error) {
    console.warn('Error loading metadata.json:', error);
  }

  paperClassificationsCache = classifications;
  return classifications;
}

/**
 * Get all paper classifications
 */
export function getPaperClassifications(): Record<string, PaperLayerMetadata> {
  return loadPaperClassifications();
}

/**
 * Clear the cache (useful for testing or reloading)
 */
export function clearClassificationsCache(): void {
  paperClassificationsCache = null;
}

/**
 * Get layers for a specific paper by title or filename
 */
export function getPaperLayers(paperIdentifier: string): LayerId[] {
  const classifications = loadPaperClassifications();

  // Direct lookup
  const metadata = classifications[paperIdentifier];
  if (metadata) {
    return metadata.layers;
  }

  // Fuzzy match for partial titles
  for (const [title, meta] of Object.entries(classifications)) {
    if (
      paperIdentifier.toLowerCase().includes(title.toLowerCase().substring(0, 30)) ||
      title.toLowerCase().includes(paperIdentifier.toLowerCase().substring(0, 30))
    ) {
      return meta.layers;
    }
  }

  return [];
}

/**
 * Get full metadata for a paper by title or filename
 */
export function getPaperMetadata(paperIdentifier: string): PaperLayerMetadata | null {
  const classifications = loadPaperClassifications();

  // Direct lookup
  const metadata = classifications[paperIdentifier];
  if (metadata) {
    return metadata;
  }

  // Fuzzy match
  for (const [title, meta] of Object.entries(classifications)) {
    if (
      paperIdentifier.toLowerCase().includes(title.toLowerCase().substring(0, 30)) ||
      title.toLowerCase().includes(paperIdentifier.toLowerCase().substring(0, 30))
    ) {
      return meta;
    }
  }

  return null;
}

/**
 * Determine which layers should be active for a given goal
 * Always includes base layers (L0, L1)
 */
export function getLayersForGoal(goal: NutritionGoal): LayerId[] {
  const goalLayers = GOAL_TO_LAYERS[goal] || [];
  const combined = new Set<LayerId>([...BASE_LAYERS, ...goalLayers]);
  return Array.from(combined).sort((a, b) => {
    const priorityA = LAYER_DEFINITIONS[a].priority;
    const priorityB = LAYER_DEFINITIONS[b].priority;
    return priorityA - priorityB;
  });
}

/**
 * Check if a layer is a restrictor (can never dominate)
 */
export function isRestrictorLayer(layer: LayerId): boolean {
  return RESTRICTOR_LAYERS.includes(layer);
}

/**
 * Check if a layer is context-only (never used for menu rules)
 */
export function isContextOnlyLayer(layer: LayerId): boolean {
  return LAYER_DEFINITIONS[layer].isContextOnly;
}

/**
 * Get all layers that should be active for a menu generation context
 */
export function getActiveLayersForMenu(
  goal: NutritionGoal,
  additionalLayers: LayerId[] = []
): LayerId[] {
  const goalLayers = getLayersForGoal(goal);
  const combined = new Set<LayerId>([...goalLayers, ...additionalLayers]);

  return Array.from(combined).sort((a, b) => {
    const priorityA = LAYER_DEFINITIONS[a].priority;
    const priorityB = LAYER_DEFINITIONS[b].priority;
    return priorityA - priorityB;
  });
}

/**
 * Filter papers by layer relevance
 */
export function filterPapersByLayers(
  paperFileNames: string[],
  targetLayers: LayerId[]
): string[] {
  return paperFileNames.filter((fileName) => {
    const paperLayers = getPaperLayers(fileName);
    return paperLayers.some((layer) => targetLayers.includes(layer));
  });
}

/**
 * Score a paper's relevance to a set of target layers
 */
export function scorePaperRelevance(
  fileName: string,
  targetLayers: LayerId[]
): number {
  const metadata = getPaperMetadata(fileName);
  if (!metadata) return 0;

  let score = 0;
  for (const layer of metadata.layers) {
    if (targetLayers.includes(layer)) {
      const layerDef = LAYER_DEFINITIONS[layer];
      score += (11 - layerDef.priority);
    }
  }

  const evidenceBoost: Record<EvidenceType, number> = {
    umbrella_review: 5,
    systematic_review: 4,
    meta_analysis: 4,
    rct: 3,
    cohort: 2,
    cross_sectional: 1,
    narrative_review: 2,
    mechanistic: 1,
    expert_opinion: 0,
  };
  score += evidenceBoost[metadata.evidence_type] || 0;

  const roleBoost: Record<PaperRole, number> = {
    baseline: 3,
    pattern: 3,
    conflict_arbiter: 2,
    modulator: 1,
    restrictor: 0,
    explanatory: 1,
    policy_context: 0,
    clinical_context: 0,
    cautious_association: 0,
  };
  score += roleBoost[metadata.role] || 0;

  return score;
}

/**
 * Get layer definitions for display purposes
 */
export function getLayerInfo(layer: LayerId) {
  return LAYER_DEFINITIONS[layer];
}

/**
 * Check if restrictor layers are dominating
 */
export function areRestrictorsDominating(activeLayers: LayerId[]): boolean {
  const restrictorCount = activeLayers.filter(isRestrictorLayer).length;
  const baseCount = activeLayers.filter((l) => BASE_LAYERS.includes(l)).length;
  return restrictorCount > baseCount;
}
