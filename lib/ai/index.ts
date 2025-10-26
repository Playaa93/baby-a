// AI System - Main Export File

// Client exports
export { GeminiClient, getGeminiClient, resetGeminiClient } from './gemini-client';
export { PromptBuilder, getPromptBuilder } from './prompt-builder';
export { QuestionClassifier, getQuestionClassifier } from './question-classifier';
export { FAQCache, getFAQCache, resetFAQCache } from './faq-cache';

// Type exports
export type {
  GeminiModel,
  QuestionComplexity,
  GeminiConfig,
  TokenUsage,
  GeminiResponse,
  BabyContext,
  ChatMessage,
  ChatConversation,
  QuestionClassification,
  CachedAnswer,
  AISuggestion,
  RateLimitInfo,
} from './types';
