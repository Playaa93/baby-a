// AI System TypeScript Types

export type GeminiModel = 'gemini-1.5-flash' | 'gemini-1.5-pro';

export type QuestionComplexity = 'simple' | 'complex' | 'medical';

export interface GeminiConfig {
  apiKey: string;
  model: GeminiModel;
  maxRetries: number;
  retryDelay: number;
  temperature?: number;
  maxTokens?: number;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: GeminiModel;
  timestamp: number;
}

export interface GeminiResponse {
  text: string;
  model: GeminiModel;
  usage: TokenUsage;
  cached: boolean;
}

export interface BabyContext {
  baby_name: string;
  baby_age_months: number;
  baby_age_days?: number;
  recent_bottles?: Array<{
    time: string;
    amount_ml: number;
    type?: string;
  }>;
  sleep_patterns?: {
    avg_duration_hours: number;
    night_wakings: number;
    last_night_summary?: string;
  };
  health_status?: {
    temperature?: number;
    weight_kg?: number;
    height_cm?: number;
    recent_symptoms?: string[];
  };
  tracking_summary?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  model?: GeminiModel;
  cached?: boolean;
  context?: BabyContext;
}

export interface ChatConversation {
  id: string;
  userId: string;
  babyId: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface QuestionClassification {
  complexity: QuestionComplexity;
  suggestedModel: GeminiModel;
  confidence: number;
  category: string;
  requiresContext: boolean;
}

export interface CachedAnswer {
  question: string;
  answer: string;
  model: GeminiModel;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
  hits: number; // Cache hit counter
  context?: BabyContext;
}

export interface AISuggestion {
  id: string;
  text: string;
  category: 'feeding' | 'sleep' | 'health' | 'development' | 'general';
  priority: 'high' | 'medium' | 'low';
  basedOn: string; // What data pattern triggered this
  timestamp: number;
}

export interface RateLimitInfo {
  userId: string;
  requestCount: number;
  windowStart: number;
  windowDuration: number; // in milliseconds
  limit: number;
}
