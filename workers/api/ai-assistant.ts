// Cloudflare Workers API for AI Assistant

import { GoogleGenerativeAI } from '@google/generative-ai';

// Types for Cloudflare Workers
interface Env {
  DB: D1Database;
  GEMINI_API_KEY: string;
  RATE_LIMIT_KV: KVNamespace;
}

interface ChatRequest {
  userId: string;
  babyId: string;
  question: string;
  conversationId?: string;
  includeContext?: boolean;
}

interface SuggestionsRequest {
  userId: string;
  babyId: string;
}

// Rate limiting configuration
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX_REQUESTS = 50; // 50 requests per hour

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      const url = new URL(request.url);
      const path = url.pathname;

      // Route requests
      if (path === '/api/ai/chat' && request.method === 'POST') {
        return await handleChat(request, env, corsHeaders);
      }

      if (path === '/api/ai/suggestions' && request.method === 'GET') {
        return await handleSuggestions(request, env, corsHeaders);
      }

      return new Response('Not Found', { status: 404, headers: corsHeaders });
    } catch (error) {
      console.error('Worker error:', error);
      return new Response(
        JSON.stringify({ error: 'Internal server error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  },
};

/**
 * Handle chat endpoint
 */
async function handleChat(request: Request, env: Env, corsHeaders: Record<string, string>): Promise<Response> {
  try {
    const body = await request.json() as ChatRequest;
    const { userId, babyId, question, conversationId, includeContext } = body;

    // Validate input
    if (!userId || !babyId || !question) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(env, userId);
    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Rate limit exceeded',
          retryAfter: rateLimitResult.retryAfter
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get baby context if requested
    let babyContext = null;
    if (includeContext) {
      babyContext = await getBabyContext(env, babyId);
    }

    // Classify question
    const classification = classifyQuestion(question);

    // Generate AI response
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: classification.model });

    const prompt = buildPrompt(question, babyContext);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const answer = response.text();

    // Store conversation in D1
    const messageId = crypto.randomUUID();
    const timestamp = Date.now();

    await env.DB.prepare(`
      INSERT INTO ai_conversations (id, user_id, baby_id, conversation_id, role, content, model, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      messageId,
      userId,
      babyId,
      conversationId || crypto.randomUUID(),
      'user',
      question,
      classification.model,
      timestamp
    ).run();

    await env.DB.prepare(`
      INSERT INTO ai_conversations (id, user_id, baby_id, conversation_id, role, content, model, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      crypto.randomUUID(),
      userId,
      babyId,
      conversationId || messageId,
      'assistant',
      answer,
      classification.model,
      timestamp + 1
    ).run();

    return new Response(
      JSON.stringify({
        answer,
        model: classification.model,
        conversationId: conversationId || messageId,
        classification,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Chat error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to generate response' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Handle suggestions endpoint
 */
async function handleSuggestions(request: Request, env: Env, corsHeaders: Record<string, string>): Promise<Response> {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const babyId = url.searchParams.get('babyId');

    if (!userId || !babyId) {
      return new Response(
        JSON.stringify({ error: 'Missing userId or babyId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get baby context
    const babyContext = await getBabyContext(env, babyId);

    // Generate proactive suggestions using AI
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = buildSuggestionPrompt(babyContext);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const suggestionsText = response.text();

    // Parse suggestions (assuming bullet point format)
    const suggestions = suggestionsText
      .split('\n')
      .filter(line => line.trim().startsWith('-') || line.trim().startsWith('•'))
      .map(line => line.replace(/^[-•]\s*/, '').trim())
      .filter(s => s.length > 0)
      .map((text, index) => ({
        id: crypto.randomUUID(),
        text,
        category: detectCategory(text),
        priority: index === 0 ? 'high' : 'medium',
        basedOn: 'tracking_data',
        timestamp: Date.now(),
      }));

    return new Response(
      JSON.stringify({ suggestions }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Suggestions error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to generate suggestions' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Check rate limit for user
 */
async function checkRateLimit(env: Env, userId: string): Promise<{ allowed: boolean; retryAfter?: number }> {
  const key = `ratelimit:${userId}`;
  const now = Date.now();

  const data = await env.RATE_LIMIT_KV.get(key, { type: 'json' }) as { count: number; windowStart: number } | null;

  if (!data) {
    // First request
    await env.RATE_LIMIT_KV.put(key, JSON.stringify({ count: 1, windowStart: now }), { expirationTtl: 3600 });
    return { allowed: true };
  }

  const windowAge = now - data.windowStart;

  if (windowAge > RATE_LIMIT_WINDOW) {
    // New window
    await env.RATE_LIMIT_KV.put(key, JSON.stringify({ count: 1, windowStart: now }), { expirationTtl: 3600 });
    return { allowed: true };
  }

  if (data.count >= RATE_LIMIT_MAX_REQUESTS) {
    // Rate limit exceeded
    const retryAfter = Math.ceil((RATE_LIMIT_WINDOW - windowAge) / 1000);
    return { allowed: false, retryAfter };
  }

  // Increment counter
  await env.RATE_LIMIT_KV.put(
    key,
    JSON.stringify({ count: data.count + 1, windowStart: data.windowStart }),
    { expirationTtl: 3600 }
  );

  return { allowed: true };
}

/**
 * Get baby context from database
 */
async function getBabyContext(env: Env, babyId: string): Promise<any> {
  // Get baby info
  const baby = await env.DB.prepare('SELECT * FROM babies WHERE id = ?').bind(babyId).first();

  if (!baby) return null;

  // Get recent bottles (last 24h)
  const bottles = await env.DB.prepare(`
    SELECT * FROM bottles
    WHERE baby_id = ? AND timestamp > ?
    ORDER BY timestamp DESC LIMIT 10
  `).bind(babyId, Date.now() - 24 * 60 * 60 * 1000).all();

  // Get recent sleep (last 7 days)
  const sleep = await env.DB.prepare(`
    SELECT * FROM sleep
    WHERE baby_id = ? AND timestamp > ?
    ORDER BY timestamp DESC LIMIT 20
  `).bind(babyId, Date.now() - 7 * 24 * 60 * 60 * 1000).all();

  return {
    baby_name: baby.name,
    baby_age_months: Math.floor((Date.now() - new Date(baby.birth_date as string).getTime()) / (30 * 24 * 60 * 60 * 1000)),
    recent_bottles: bottles.results?.map((b: any) => ({
      time: new Date(b.timestamp).toLocaleTimeString('fr-FR'),
      amount_ml: b.amount_ml,
      type: b.type,
    })),
    sleep_patterns: sleep.results ? {
      avg_duration_hours: sleep.results.reduce((sum: number, s: any) => sum + (s.duration_minutes || 0), 0) / sleep.results.length / 60,
      night_wakings: sleep.results.filter((s: any) => s.night_waking).length,
    } : null,
  };
}

/**
 * Simple question classification
 */
function classifyQuestion(question: string): { complexity: string; model: string } {
  const medicalKeywords = ['fièvre', 'température', 'malade', 'vomit', 'diarrhée', 'symptôme'];
  const complexKeywords = ['pourquoi', 'comment', 'expliquer', 'différence'];

  const lowerQuestion = question.toLowerCase();

  if (medicalKeywords.some(kw => lowerQuestion.includes(kw))) {
    return { complexity: 'medical', model: 'gemini-1.5-pro' };
  }

  if (complexKeywords.some(kw => lowerQuestion.includes(kw)) || question.length > 100) {
    return { complexity: 'complex', model: 'gemini-1.5-pro' };
  }

  return { complexity: 'simple', model: 'gemini-1.5-flash' };
}

/**
 * Build prompt with context
 */
function buildPrompt(question: string, context: any): string {
  let prompt = `Tu es un assistant IA expert en puériculture, bienveillant et rassurant. Réponds en français.\n\n`;

  if (context) {
    prompt += `CONTEXTE BÉBÉ:\n`;
    prompt += `- Nom: ${context.baby_name}\n`;
    prompt += `- Âge: ${context.baby_age_months} mois\n`;
    if (context.recent_bottles) {
      prompt += `- Biberons récents: ${context.recent_bottles.length} biberons dans les dernières 24h\n`;
    }
    prompt += `\n`;
  }

  prompt += `QUESTION: ${question}\n\n`;
  prompt += `Réponds de manière concise (2-3 paragraphes), chaleureuse et basée sur les données si disponibles. En cas de symptômes inquiétants, recommande de consulter un pédiatre.`;

  return prompt;
}

/**
 * Build suggestion prompt
 */
function buildSuggestionPrompt(context: any): string {
  return `Analyse les données de suivi de bébé et génère 2-3 suggestions utiles.

Contexte: ${JSON.stringify(context)}

Génère des suggestions courtes (1 phrase chacune) et positives. Format: liste à puces.`;
}

/**
 * Detect suggestion category
 */
function detectCategory(text: string): string {
  const lowerText = text.toLowerCase();
  if (lowerText.includes('biberon') || lowerText.includes('alimentation')) return 'feeding';
  if (lowerText.includes('sommeil') || lowerText.includes('sieste')) return 'sleep';
  if (lowerText.includes('santé') || lowerText.includes('poids')) return 'health';
  if (lowerText.includes('développement') || lowerText.includes('éveil')) return 'development';
  return 'general';
}
