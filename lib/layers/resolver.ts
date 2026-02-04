/**
 * Layer Conflict Resolver
 *
 * Handles conflicts between knowledge layers and ensures
 * the priority hierarchy is respected.
 *
 * Priority: L0 → L1 → Goal layers → Digestive → Restrictors
 */

import type { LayerId, NutritionGoal } from './types';
import {
  LAYER_DEFINITIONS,
  BASE_LAYERS,
  RESTRICTOR_LAYERS,
  CONTEXT_ONLY_LAYERS,
} from './types';
import { getLayersForGoal, isRestrictorLayer, isContextOnlyLayer } from './classifier';

export interface LayerResolutionResult {
  activeLayers: LayerId[];
  prioritizedLayers: LayerId[]; // Layers in priority order
  restrictorLayers: LayerId[];  // Restrictors that are active but deprioritized
  excludedLayers: LayerId[];    // Layers excluded due to conflicts
  warnings: string[];           // Warnings about layer usage
}

/**
 * Resolve which layers should be active and in what priority
 */
export function resolveLayers(
  goal: NutritionGoal,
  requestedLayers: LayerId[] = [],
  mode: 'chat' | 'menu' = 'chat'
): LayerResolutionResult {
  const warnings: string[] = [];
  const excludedLayers: LayerId[] = [];

  // Start with goal-based layers (includes base layers)
  const goalLayers = getLayersForGoal(goal);

  // Combine with requested layers
  const allLayersSet = new Set<LayerId>([...goalLayers, ...requestedLayers]);
  const allLayers = Array.from(allLayersSet);

  // Separate restrictors
  const restrictorLayers: LayerId[] = [];
  const nonRestrictorLayers: LayerId[] = [];

  for (const layer of allLayers) {
    if (isRestrictorLayer(layer)) {
      restrictorLayers.push(layer);
    } else {
      nonRestrictorLayers.push(layer);
    }
  }

  // In menu mode, exclude context-only layers from menu rules
  if (mode === 'menu') {
    for (const layer of restrictorLayers) {
      if (isContextOnlyLayer(layer)) {
        excludedLayers.push(layer);
        warnings.push(
          `Layer ${layer} (${LAYER_DEFINITIONS[layer].name}) is context-only and will not influence menu rules.`
        );
      }
    }
  }

  // Check if restrictors are dominating
  if (restrictorLayers.length > nonRestrictorLayers.length) {
    warnings.push(
      'Restrictor layers cannot dominate. Base pattern and foundational nutrition take priority.'
    );
  }

  // Build prioritized layer list
  // Priority order: L0 → L1 → Goal layers → Digestive → Restrictors
  const prioritizedLayers = [...nonRestrictorLayers]
    .sort((a, b) => LAYER_DEFINITIONS[a].priority - LAYER_DEFINITIONS[b].priority);

  // Add restrictors at the end (they modulate but don't dominate)
  const activeRestrictors = restrictorLayers.filter(
    (l) => !excludedLayers.includes(l)
  );

  const activeLayers = [...prioritizedLayers, ...activeRestrictors];

  return {
    activeLayers,
    prioritizedLayers,
    restrictorLayers: activeRestrictors,
    excludedLayers,
    warnings,
  };
}

/**
 * Get principles that should be extracted from each layer
 */
export function getLayerPrinciples(layer: LayerId): string[] {
  const principles: Record<LayerId, string[]> = {
    L0: [
      'Prioritize whole, minimally processed foods',
      'Include abundant vegetables and fruits',
      'Choose whole grains over refined',
      'Include legumes regularly',
      'Use olive oil as primary fat source',
      'Moderate fish and poultry consumption',
      'Limit red meat and processed meats',
    ],
    L1: [
      'Diet quality matters more than single nutrients',
      'Minimize ultra-processed foods (NOVA Group 4)',
      'Focus on food patterns, not isolated nutrients',
      'Dietary diversity supports health',
    ],
    L2: [
      'Fiber diversity supports gut microbiome',
      'Include fermented foods',
      'Prebiotic-rich foods benefit gut health',
    ],
    L3: [
      'Some individuals benefit from reducing high-FODMAP foods temporarily',
      'Intolerance is different from allergy',
      'Unnecessary elimination can harm gut diversity',
    ],
    L4: [
      'Anti-inflammatory patterns emphasize plant foods',
      'Chronic inflammation linked to processed foods',
      'Omega-3 to omega-6 balance matters',
    ],
    L5: [
      'Whole grains are beneficial for most people',
      'Unnecessary gluten elimination is not recommended',
      'Fermented grains may improve digestibility',
    ],
    L6: [
      'Adequate protein supports muscle synthesis',
      'Protein timing around exercise may help',
      'Carbohydrates fuel performance',
    ],
    L7: [
      'Diet quality over severe restriction',
      'Sustainable approaches preferred',
      'Avoid extreme caloric deficits',
    ],
    L8: [
      'Limit free sugars (not whole fruit)',
      'Free sugars associated with metabolic issues',
      'Sugar in context of overall diet quality',
    ],
    L9: [
      'Diet may influence appetite and cravings',
      'Associations with behavior, not causation',
      'Individual variation is significant',
    ],
    L10: [
      'Context for population recommendations',
      'Regulatory considerations',
      'Not for individual menu rules',
    ],
  };

  return principles[layer] || [];
}

/**
 * Check if a layer conflict exists and how to resolve it
 */
export function checkLayerConflict(
  layer1: LayerId,
  layer2: LayerId
): { hasConflict: boolean; resolution: string; winner: LayerId } | null {
  const def1 = LAYER_DEFINITIONS[layer1];
  const def2 = LAYER_DEFINITIONS[layer2];

  // Known conflicts
  const conflicts: Array<{
    layers: [LayerId, LayerId];
    resolution: string;
  }> = [
    {
      layers: ['L5', 'L3'],
      resolution: 'Whole grains (L5) may need modification for FODMAP sensitivity (L3). Prioritize gut comfort while maintaining grain diversity.',
    },
    {
      layers: ['L8', 'L0'],
      resolution: 'Sugar restriction (L8) should not eliminate fruits recommended in base pattern (L0). Free sugars only.',
    },
  ];

  for (const conflict of conflicts) {
    if (
      (conflict.layers[0] === layer1 && conflict.layers[1] === layer2) ||
      (conflict.layers[0] === layer2 && conflict.layers[1] === layer1)
    ) {
      // Winner is the one with higher priority (lower number)
      const winner = def1.priority < def2.priority ? layer1 : layer2;
      return {
        hasConflict: true,
        resolution: conflict.resolution,
        winner,
      };
    }
  }

  return null;
}

/**
 * Generate a layer context summary for prompts
 */
export function generateLayerContext(layers: LayerId[]): string {
  const sortedLayers = [...layers].sort(
    (a, b) => LAYER_DEFINITIONS[a].priority - LAYER_DEFINITIONS[b].priority
  );

  const lines: string[] = ['Active knowledge layers (in priority order):'];

  for (const layer of sortedLayers) {
    const def = LAYER_DEFINITIONS[layer];
    const principles = getLayerPrinciples(layer);
    const restrictorNote = def.isRestrictor ? ' [MODULATOR - cannot dominate]' : '';
    const contextNote = def.isContextOnly ? ' [CONTEXT ONLY - no menu rules]' : '';

    lines.push(`\n${layer}: ${def.name}${restrictorNote}${contextNote}`);
    lines.push(`Description: ${def.description}`);
    if (principles.length > 0) {
      lines.push('Key principles:');
      principles.forEach((p) => lines.push(`  - ${p}`));
    }
  }

  return lines.join('\n');
}
