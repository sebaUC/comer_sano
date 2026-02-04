/**
 * Knowledge Layer System
 *
 * Layers define the epistemological hierarchy for nutrition reasoning.
 * Lower layers have higher priority in case of conflicts.
 */

export type LayerId =
  | 'L0'   // Base Pattern (Mediterranean, WHO principles)
  | 'L1'   // Foundational Nutrition (diet quality, NOVA)
  | 'L2'   // Microbiota & Gut Health
  | 'L3'   // Digestive Sensitivity (FODMAP, functional GI)
  | 'L4'   // Inflammation
  | 'L5'   // Gluten & Grain Context
  | 'L6'   // Muscle Gain & Performance
  | 'L7'   // Fat Loss (non-extreme)
  | 'L8'   // Specific Restrictors (sugar)
  | 'L9'   // Neurobehavioral
  | 'L10'; // Policy / Population Context

export interface LayerDefinition {
  id: LayerId;
  name: string;
  description: string;
  priority: number; // Lower = higher priority
  alwaysActive: boolean;
  isRestrictor: boolean; // Can never dominate menu
  isContextOnly: boolean; // Never used for menu rules
}

export const LAYER_DEFINITIONS: Record<LayerId, LayerDefinition> = {
  L0: {
    id: 'L0',
    name: 'Base Pattern',
    description: 'Mediterranean diet, WHO/FAO healthy diet principles, food-based dietary patterns',
    priority: 0,
    alwaysActive: true,
    isRestrictor: false,
    isContextOnly: false,
  },
  L1: {
    id: 'L1',
    name: 'Foundational Nutrition',
    description: 'Diet quality, NOVA ultra-processed classification, population-level diet-health evidence',
    priority: 1,
    alwaysActive: true,
    isRestrictor: false,
    isContextOnly: false,
  },
  L2: {
    id: 'L2',
    name: 'Microbiota & Gut Health',
    description: 'Gut microbiome, prebiotics, probiotics, fiber diversity',
    priority: 2,
    alwaysActive: false,
    isRestrictor: false,
    isContextOnly: false,
  },
  L3: {
    id: 'L3',
    name: 'Digestive Sensitivity',
    description: 'Low-FODMAP (non-extreme), functional GI triggers, intolerance education',
    priority: 3,
    alwaysActive: false,
    isRestrictor: false,
    isContextOnly: false,
  },
  L4: {
    id: 'L4',
    name: 'Inflammation',
    description: 'Anti-inflammatory patterns, chronic low-grade inflammation',
    priority: 4,
    alwaysActive: false,
    isRestrictor: false,
    isContextOnly: false,
  },
  L5: {
    id: 'L5',
    name: 'Gluten & Grain Context',
    description: 'Anti-dogma perspective, whole grains & fermentation, risks of unnecessary elimination',
    priority: 5,
    alwaysActive: false,
    isRestrictor: false,
    isContextOnly: false,
  },
  L6: {
    id: 'L6',
    name: 'Muscle Gain & Performance',
    description: 'Protein timing, athletic nutrition, recovery',
    priority: 6,
    alwaysActive: false,
    isRestrictor: false,
    isContextOnly: false,
  },
  L7: {
    id: 'L7',
    name: 'Fat Loss (Non-Extreme)',
    description: 'Diet quality over restriction, sustainability, energy balance',
    priority: 7,
    alwaysActive: false,
    isRestrictor: false,
    isContextOnly: false,
  },
  L8: {
    id: 'L8',
    name: 'Specific Restrictors (Sugar)',
    description: 'Free sugars, fructose excess - MODULATOR ONLY, never base',
    priority: 8,
    alwaysActive: false,
    isRestrictor: true,
    isContextOnly: false,
  },
  L9: {
    id: 'L9',
    name: 'Neurobehavioral',
    description: 'Appetite, cravings, behavior, ADHD associations (no causal claims)',
    priority: 9,
    alwaysActive: false,
    isRestrictor: true,
    isContextOnly: false,
  },
  L10: {
    id: 'L10',
    name: 'Policy / Population Context',
    description: 'Regulatory, environment, baby foods - CONTEXT ONLY, never menu rules',
    priority: 10,
    alwaysActive: false,
    isRestrictor: true,
    isContextOnly: true,
  },
};

// Paper evidence types
export type EvidenceType =
  | 'systematic_review'
  | 'umbrella_review'
  | 'meta_analysis'
  | 'rct'
  | 'cohort'
  | 'cross_sectional'
  | 'narrative_review'
  | 'mechanistic'
  | 'expert_opinion';

// Paper roles in the system
export type PaperRole =
  | 'baseline'         // Establishes fundamental patterns
  | 'pattern'          // Defines dietary patterns
  | 'modulator'        // Modifies recommendations
  | 'restrictor'       // Limits certain foods/nutrients
  | 'explanatory'      // Explains mechanisms
  | 'policy_context'   // Population/policy relevance
  | 'conflict_arbiter' // Resolves conflicting evidence
  | 'clinical_context' // Clinical relevance (no therapeutic menus)
  | 'cautious_association'; // Weak associations, requires caution

// Extended paper metadata
export interface PaperLayerMetadata {
  layers: LayerId[];
  evidence_type: EvidenceType;
  role: PaperRole;
  scope_limits: string;
}

// Goals that can be addressed
export type NutritionGoal =
  | 'general_health'
  | 'digestion'
  | 'muscle_gain'
  | 'fat_loss'
  | 'energy_performance';

// Mapping goals to relevant layers
export const GOAL_TO_LAYERS: Record<NutritionGoal, LayerId[]> = {
  general_health: ['L0', 'L1', 'L2'],
  digestion: ['L0', 'L1', 'L2', 'L3'],
  muscle_gain: ['L0', 'L1', 'L6'],
  fat_loss: ['L0', 'L1', 'L7'],
  energy_performance: ['L0', 'L1', 'L6'],
};

// Base layers that are ALWAYS included
export const BASE_LAYERS: LayerId[] = ['L0', 'L1'];

// Restrictor layers that can NEVER dominate
export const RESTRICTOR_LAYERS: LayerId[] = ['L8', 'L9', 'L10'];

// Context-only layers (never used for menu rules)
export const CONTEXT_ONLY_LAYERS: LayerId[] = ['L10'];
