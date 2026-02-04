// Prompts Module

// Chat mode prompt (educational Q&A, no menus)
export { buildChatPrompt, MENU_REDIRECT_RESPONSE } from './chat-prompt';

// Menu pipeline prompt (multi-turn menu generation)
export {
  buildMenuPipelinePrompt,
  buildClarificationPrompt,
  NO_EVIDENCE_MENU_PROMPT,
  formatLayersForDisplay,
} from './menu-pipeline-prompt';

// Safety prompts (rejections and redirections)
export {
  buildClinicalRejectionResponse,
  DIAGNOSTIC_REJECTION_RESPONSE,
  OFF_TOPIC_RESPONSE,
  CHAT_MENU_REDIRECT,
  EDUCATIONAL_DISCLAIMER,
  MENU_DISCLAIMER_FULL,
  WEAK_EVIDENCE_WARNING,
  RESTRICTOR_WARNING,
} from './safety-prompt';

// Legacy exports for backwards compatibility (deprecated)
export { buildQAPrompt } from './qa-prompt';
export { buildMenuPrompt, NO_EVIDENCE_MENU_RESPONSE } from './menu-prompt';
export {
  buildClassifierPrompt,
  CLASSIFIER_SYSTEM_PROMPT,
  CLASSIFIER_USER_PROMPT_TEMPLATE,
} from './classifier-prompt';
