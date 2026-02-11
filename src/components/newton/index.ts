export { GlassMessage } from "./GlassMessage";
export { IntelligenceCard } from "./IntelligenceCard";
export { RiskRadar } from "./RiskRadar";
export { EntityMiniGraph } from "./EntityMiniGraph";
export { NewtonChatPanel, NewtonChatButton } from './NewtonChatPanel';
export { processQuery, recognizeIntent } from '@/lib/newton/newtonQueryEngine';
export type { QueryResult, QueryIntent } from '@/lib/newton/newtonQueryEngine';
export { NewtonGlobalChat } from './NewtonGlobalChat';

// Enhanced NEWTON Engine
export {
  processQueryWithContext,
  executeAction,
  checkProactiveAlerts,
  dismissAlert,
  getConversationContext,
  resetConversationContext,
  getSessionSummary,
} from '@/lib/newton/newtonEnhanced';
export type {
  ConversationContext,
  ActionType,
  ActionResult,
  ProactiveAlert,
  EnhancedQueryResult,
} from '@/lib/newton/newtonEnhanced';
