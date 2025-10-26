// Gemini API Client with Model Switching and Error Handling

import { GoogleGenerativeAI, GenerativeModel, GenerateContentResult } from '@google/generative-ai';
import type { GeminiConfig, GeminiModel, GeminiResponse, TokenUsage } from './types';

export class GeminiClient {
  private genAI: GoogleGenerativeAI;
  private models: Map<GeminiModel, GenerativeModel>;
  private config: GeminiConfig;
  private tokenUsageHistory: TokenUsage[] = [];

  constructor(config: GeminiConfig) {
    this.config = {
      maxRetries: 3,
      retryDelay: 1000,
      temperature: 0.7,
      maxTokens: 2048,
      ...config,
    };

    this.genAI = new GoogleGenerativeAI(config.apiKey);
    this.models = new Map();

    // Initialize models
    this.initializeModel('gemini-1.5-flash');
    this.initializeModel('gemini-1.5-pro');
  }

  private initializeModel(modelName: GeminiModel): void {
    const model = this.genAI.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature: this.config.temperature,
        maxOutputTokens: this.config.maxTokens,
      },
    });
    this.models.set(modelName, model);
  }

  /**
   * Generate content with automatic retry and error handling
   */
  async generate(
    prompt: string,
    model: GeminiModel = 'gemini-1.5-flash',
    cached: boolean = false
  ): Promise<GeminiResponse> {
    const selectedModel = this.models.get(model);
    if (!selectedModel) {
      throw new Error(`Model ${model} not initialized`);
    }

    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.config.maxRetries; attempt++) {
      try {
        const result = await selectedModel.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Track token usage (approximate for now as Gemini doesn't expose detailed usage)
        const usage = this.estimateTokenUsage(prompt, text, model);
        this.trackTokenUsage(usage);

        return {
          text,
          model,
          usage,
          cached,
        };
      } catch (error) {
        lastError = error as Error;

        // Check if error is retryable
        if (!this.isRetryableError(error)) {
          throw this.wrapError(error, model);
        }

        // Wait before retry with exponential backoff
        if (attempt < this.config.maxRetries - 1) {
          await this.sleep(this.config.retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw this.wrapError(lastError!, model);
  }

  /**
   * Generate streaming content (for real-time chat)
   */
  async *generateStream(
    prompt: string,
    model: GeminiModel = 'gemini-1.5-flash'
  ): AsyncGenerator<string, void, unknown> {
    const selectedModel = this.models.get(model);
    if (!selectedModel) {
      throw new Error(`Model ${model} not initialized`);
    }

    try {
      const result = await selectedModel.generateContentStream(prompt);

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        yield chunkText;
      }
    } catch (error) {
      throw this.wrapError(error, model);
    }
  }

  /**
   * Estimate token usage (approximate calculation)
   */
  private estimateTokenUsage(prompt: string, completion: string, model: GeminiModel): TokenUsage {
    // Rough estimation: 1 token ≈ 4 characters for English/French
    const promptTokens = Math.ceil(prompt.length / 4);
    const completionTokens = Math.ceil(completion.length / 4);

    return {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      model,
      timestamp: Date.now(),
    };
  }

  /**
   * Track token usage for analytics
   */
  private trackTokenUsage(usage: TokenUsage): void {
    this.tokenUsageHistory.push(usage);

    // Keep only last 1000 entries
    if (this.tokenUsageHistory.length > 1000) {
      this.tokenUsageHistory = this.tokenUsageHistory.slice(-1000);
    }
  }

  /**
   * Get token usage statistics
   */
  getTokenUsageStats(timeWindow?: number): {
    totalTokens: number;
    byModel: Record<GeminiModel, number>;
    averagePerRequest: number;
    requestCount: number;
  } {
    const now = Date.now();
    const relevantUsage = timeWindow
      ? this.tokenUsageHistory.filter(u => now - u.timestamp < timeWindow)
      : this.tokenUsageHistory;

    const stats = {
      totalTokens: 0,
      byModel: {} as Record<GeminiModel, number>,
      averagePerRequest: 0,
      requestCount: relevantUsage.length,
    };

    relevantUsage.forEach(usage => {
      stats.totalTokens += usage.totalTokens;
      stats.byModel[usage.model] = (stats.byModel[usage.model] || 0) + usage.totalTokens;
    });

    stats.averagePerRequest = stats.requestCount > 0
      ? Math.round(stats.totalTokens / stats.requestCount)
      : 0;

    return stats;
  }

  /**
   * Check if error is retryable
   */
  private isRetryableError(error: any): boolean {
    const retryableErrors = [
      'ECONNRESET',
      'ETIMEDOUT',
      'ECONNREFUSED',
      'RATE_LIMIT',
      '429',
      '500',
      '503',
    ];

    const errorString = JSON.stringify(error).toLowerCase();
    return retryableErrors.some(err => errorString.includes(err.toLowerCase()));
  }

  /**
   * Wrap error with additional context
   */
  private wrapError(error: any, model: GeminiModel): Error {
    const errorMessage = error?.message || String(error);

    // Check for specific error types
    if (errorMessage.includes('API key')) {
      return new Error('Invalid or missing Gemini API key. Please check your configuration.');
    }

    if (errorMessage.includes('quota') || errorMessage.includes('429')) {
      return new Error('Gemini API quota exceeded. Please try again later.');
    }

    if (errorMessage.includes('safety')) {
      return new Error('Content filtered by Gemini safety settings. Please rephrase your question.');
    }

    return new Error(`Gemini API error (${model}): ${errorMessage}`);
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Switch model for a specific request
   */
  switchModel(model: GeminiModel): void {
    if (!this.models.has(model)) {
      this.initializeModel(model);
    }
    this.config.model = model;
  }

  /**
   * Get current model
   */
  getCurrentModel(): GeminiModel {
    return this.config.model;
  }

  /**
   * Clear token usage history
   */
  clearUsageHistory(): void {
    this.tokenUsageHistory = [];
  }
}

// Singleton instance factory
let clientInstance: GeminiClient | null = null;

export function getGeminiClient(apiKey?: string): GeminiClient {
  if (!clientInstance) {
    const key = apiKey || process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!key) {
      throw new Error('Gemini API key not provided');
    }

    clientInstance = new GeminiClient({
      apiKey: key,
      model: 'gemini-1.5-flash',
      maxRetries: 3,
      retryDelay: 1000,
      temperature: 0.7,
      maxTokens: 2048,
    });
  }

  return clientInstance;
}

export function resetGeminiClient(): void {
  clientInstance = null;
}
