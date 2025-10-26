// React Hook for AI Chat Management

import { useState, useCallback, useRef, useEffect } from 'react';
import type { ChatMessage, BabyContext, GeminiModel } from '@/lib/ai/types';

interface UseAIChatOptions {
  babyContext?: BabyContext;
  enableStreaming?: boolean;
  onError?: (error: Error) => void;
}

interface UseAIChatReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  error: Error | null;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
  retryLastMessage: () => Promise<void>;
  streamingText: string;
}

export function useAIChat(options: UseAIChatOptions = {}): UseAIChatReturn {
  const {
    babyContext,
    enableStreaming = true,
    onError,
  } = options;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [streamingText, setStreamingText] = useState('');

  const lastUserMessage = useRef<string>('');
  const abortController = useRef<AbortController | null>(null);

  /**
   * Send a message to the AI
   */
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setStreamingText('');
    lastUserMessage.current = content;

    // Create abort controller for this request
    abortController.current = new AbortController();

    // Add user message
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);

    try {
      if (enableStreaming) {
        await handleStreamingResponse(content, userMessage.id);
      } else {
        await handleRegularResponse(content, userMessage.id);
      }
    } catch (err: any) {
      const error = new Error(err.message || 'Failed to send message');
      setError(error);
      if (onError) onError(error);
    } finally {
      setIsLoading(false);
      setStreamingText('');
      abortController.current = null;
    }
  }, [isLoading, enableStreaming, babyContext, onError]);

  /**
   * Handle regular (non-streaming) response
   */
  const handleRegularResponse = async (content: string, userMessageId: string) => {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: content,
        babyContext,
        conversationHistory: messages,
        stream: false,
      }),
      signal: abortController.current?.signal,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to get response');
    }

    const data = await response.json();

    // Add assistant message
    const assistantMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: data.answer,
      timestamp: Date.now(),
      model: data.model as GeminiModel,
      cached: data.cached,
    };

    setMessages(prev => [...prev, assistantMessage]);
  };

  /**
   * Handle streaming response
   */
  const handleStreamingResponse = async (content: string, userMessageId: string) => {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: content,
        babyContext,
        conversationHistory: messages,
        stream: true,
      }),
      signal: abortController.current?.signal,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to get response');
    }

    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let fullText = '';
    let assistantMessageId = crypto.randomUUID();
    let model: GeminiModel = 'gemini-1.5-flash';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6));

            if (data.type === 'chunk') {
              fullText += data.content;
              setStreamingText(fullText);
            } else if (data.type === 'done') {
              fullText = data.fullText;
              model = data.model;
            } else if (data.type === 'error') {
              throw new Error(data.error);
            }
          }
        }
      }

      // Add final assistant message
      const assistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: fullText,
        timestamp: Date.now(),
        model,
        cached: false,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } finally {
      reader.releaseLock();
    }
  };

  /**
   * Retry the last failed message
   */
  const retryLastMessage = useCallback(async () => {
    if (lastUserMessage.current) {
      await sendMessage(lastUserMessage.current);
    }
  }, [sendMessage]);

  /**
   * Clear all messages
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setStreamingText('');
    lastUserMessage.current = '';
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (abortController.current) {
        abortController.current.abort();
      }
    };
  }, []);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    retryLastMessage,
    streamingText,
  };
}

/**
 * Hook for AI-generated suggestions
 */
export function useAISuggestions(babyContext?: BabyContext) {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchSuggestions = useCallback(async () => {
    if (!babyContext) return;

    setIsLoading(true);
    setError(null);

    try {
      // For now, return mock suggestions
      // TODO: Implement actual API call when backend is ready
      const mockSuggestions = [
        {
          id: '1',
          text: 'Les biberons sont réguliers, continuez comme ça! 👍',
          category: 'feeding',
          priority: 'medium',
          basedOn: 'bottle_patterns',
          timestamp: Date.now(),
        },
        {
          id: '2',
          text: 'Le sommeil s\'améliore. Pensez à maintenir la routine du coucher.',
          category: 'sleep',
          priority: 'high',
          basedOn: 'sleep_trends',
          timestamp: Date.now(),
        },
      ];

      setSuggestions(mockSuggestions);
    } catch (err: any) {
      const error = new Error(err.message || 'Failed to fetch suggestions');
      setError(error);
    } finally {
      setIsLoading(false);
    }
  }, [babyContext]);

  useEffect(() => {
    fetchSuggestions();
  }, [fetchSuggestions]);

  return {
    suggestions,
    isLoading,
    error,
    refetch: fetchSuggestions,
  };
}
