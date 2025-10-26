// Next.js API Route for AI Chat with Streaming Support

import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient } from '@/lib/ai/gemini-client';
import { getPromptBuilder } from '@/lib/ai/prompt-builder';
import { getQuestionClassifier } from '@/lib/ai/question-classifier';
import { getFAQCache } from '@/lib/ai/faq-cache';
import type { BabyContext, ChatMessage } from '@/lib/ai/types';

// Configuration
const ENABLE_CACHE = true;
const ENABLE_STREAMING = true;

/**
 * POST /api/ai/chat - Send question and get AI response
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      question,
      babyContext,
      conversationHistory,
      stream = ENABLE_STREAMING,
    } = body as {
      question: string;
      babyContext?: BabyContext;
      conversationHistory?: ChatMessage[];
      stream?: boolean;
    };

    // Validate input
    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: 'Invalid question parameter' },
        { status: 400 }
      );
    }

    // Check cache first (if enabled and not streaming)
    if (ENABLE_CACHE && !stream) {
      const cache = getFAQCache();
      const cachedAnswer = await cache.get(question);

      if (cachedAnswer) {
        return NextResponse.json({
          answer: cachedAnswer.answer,
          model: cachedAnswer.model,
          cached: true,
          usage: {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            model: cachedAnswer.model,
          },
        });
      }
    }

    // Classify question to determine best model
    const classifier = getQuestionClassifier();
    const classification = classifier.classify(question);

    // Build prompt with context
    const promptBuilder = getPromptBuilder();
    const prompt = promptBuilder.buildPrompt(
      question,
      babyContext,
      conversationHistory
    );

    // Generate response
    const geminiClient = getGeminiClient();

    if (stream) {
      // Streaming response
      return handleStreamingResponse(
        geminiClient,
        prompt,
        classification.suggestedModel,
        question
      );
    } else {
      // Non-streaming response
      const response = await geminiClient.generate(
        prompt,
        classification.suggestedModel,
        false
      );

      // Cache the response
      if (ENABLE_CACHE) {
        const cache = getFAQCache();
        await cache.set(
          question,
          response.text,
          response.model,
          7 * 24 * 60 * 60 * 1000 // 7 days
        );
      }

      return NextResponse.json({
        answer: response.text,
        model: response.model,
        cached: false,
        usage: response.usage,
        classification,
      });
    }
  } catch (error: any) {
    console.error('AI Chat API Error:', error);

    // Handle specific error types
    if (error.message.includes('API key')) {
      return NextResponse.json(
        { error: 'AI service configuration error. Please contact support.' },
        { status: 500 }
      );
    }

    if (error.message.includes('quota')) {
      return NextResponse.json(
        { error: 'AI service temporarily unavailable. Please try again later.' },
        { status: 503 }
      );
    }

    if (error.message.includes('safety')) {
      return NextResponse.json(
        { error: 'Your question could not be processed due to content filtering. Please rephrase.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to generate AI response. Please try again.' },
      { status: 500 }
    );
  }
}

/**
 * Handle streaming response using Server-Sent Events
 */
async function handleStreamingResponse(
  geminiClient: any,
  prompt: string,
  model: string,
  originalQuestion: string
): Promise<Response> {
  const encoder = new TextEncoder();

  // Create a readable stream
  const stream = new ReadableStream({
    async start(controller) {
      try {
        let fullText = '';

        // Stream chunks from Gemini
        for await (const chunk of geminiClient.generateStream(prompt, model)) {
          fullText += chunk;

          // Send chunk as Server-Sent Event
          const data = JSON.stringify({
            type: 'chunk',
            content: chunk,
          });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        }

        // Send completion event
        const completionData = JSON.stringify({
          type: 'done',
          fullText,
          model,
        });
        controller.enqueue(encoder.encode(`data: ${completionData}\n\n`));

        // Cache the complete response
        if (ENABLE_CACHE) {
          const cache = getFAQCache();
          await cache.set(
            originalQuestion,
            fullText,
            model as any,
            7 * 24 * 60 * 60 * 1000
          );
        }

        controller.close();
      } catch (error: any) {
        // Send error event
        const errorData = JSON.stringify({
          type: 'error',
          error: error.message || 'Stream error',
        });
        controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

/**
 * GET /api/ai/chat/stats - Get AI usage statistics
 */
export async function GET(request: NextRequest) {
  try {
    const geminiClient = getGeminiClient();
    const cache = getFAQCache();

    // Get token usage stats (last 24 hours)
    const tokenStats = geminiClient.getTokenUsageStats(24 * 60 * 60 * 1000);

    // Get cache stats
    const cacheStats = await cache.getStats();

    return NextResponse.json({
      tokenUsage: tokenStats,
      cache: cacheStats,
      timestamp: Date.now(),
    });
  } catch (error: any) {
    console.error('Stats API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch statistics' },
      { status: 500 }
    );
  }
}
