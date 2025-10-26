# AI Assistant Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
npm install @google/generative-ai
```

### 2. Configure Environment Variables

Create or update `.env.local`:

```env
# Gemini API Key (get from https://makersuite.google.com/app/apikey)
GEMINI_API_KEY=your_api_key_here
NEXT_PUBLIC_GEMINI_API_KEY=your_api_key_here
```

### 3. Initialize D1 Database

```bash
# Create D1 database
wrangler d1 create baby-amalia

# Apply schema
wrangler d1 execute baby-amalia --file=./workers/schema/ai-conversations.sql
```

Update `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "baby-amalia"
database_id = "your-database-id"
```

### 4. Create KV Namespace for Rate Limiting

```bash
# Create KV namespace
wrangler kv:namespace create "RATE_LIMIT"

# Update wrangler.toml
```

Add to `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "RATE_LIMIT_KV"
id = "your-kv-id"
```

### 5. Deploy Workers (Optional)

```bash
wrangler deploy workers/api/ai-assistant.ts
```

### 6. Test Locally

```bash
npm run dev
```

Navigate to: `http://localhost:3000/ai-assistant`

## API Endpoints

### POST /api/ai/chat

**Request:**
```json
{
  "question": "Mon bébé régurgite souvent, est-ce normal?",
  "babyContext": {
    "baby_name": "Amalia",
    "baby_age_months": 3,
    "recent_bottles": [...]
  },
  "conversationHistory": [],
  "stream": true
}
```

**Response (Non-streaming):**
```json
{
  "answer": "Oui, les régurgitations sont très fréquentes...",
  "model": "gemini-1.5-flash",
  "cached": false,
  "usage": {
    "promptTokens": 250,
    "completionTokens": 180,
    "totalTokens": 430
  },
  "classification": {
    "complexity": "simple",
    "suggestedModel": "gemini-1.5-flash",
    "confidence": 0.85
  }
}
```

**Response (Streaming):**
```
data: {"type":"chunk","content":"Oui, les "}
data: {"type":"chunk","content":"régurgitations "}
data: {"type":"chunk","content":"sont très "}
data: {"type":"done","fullText":"...","model":"gemini-1.5-flash"}
```

### GET /api/ai/chat/stats

**Response:**
```json
{
  "tokenUsage": {
    "totalTokens": 12500,
    "byModel": {
      "gemini-1.5-flash": 11200,
      "gemini-1.5-pro": 1300
    },
    "averagePerRequest": 285,
    "requestCount": 44
  },
  "cache": {
    "totalEntries": 18,
    "cacheHits": 35,
    "cacheMisses": 9,
    "hitRate": 0.80,
    "topQuestions": [...]
  }
}
```

## React Integration

### Basic Chat Example

```typescript
'use client';

import { useAIChat } from '@/hooks/use-ai-chat';

export default function ChatPage() {
  const {
    messages,
    isLoading,
    error,
    sendMessage,
    streamingText,
  } = useAIChat({
    babyContext: {
      baby_name: 'Amalia',
      baby_age_months: 3,
    },
    enableStreaming: true,
  });

  return (
    <div>
      {messages.map(msg => (
        <div key={msg.id}>
          <strong>{msg.role}:</strong> {msg.content}
        </div>
      ))}

      {streamingText && <div>Streaming: {streamingText}</div>}

      <button onClick={() => sendMessage('Hello!')}>
        Send
      </button>
    </div>
  );
}
```

### Suggestions Example

```typescript
import { useAISuggestions } from '@/hooks/use-ai-chat';

export default function SuggestionsWidget() {
  const { suggestions, isLoading } = useAISuggestions({
    baby_name: 'Amalia',
    baby_age_months: 3,
  });

  return (
    <div>
      {suggestions.map(s => (
        <div key={s.id}>
          <span>{s.text}</span>
          <span>{s.category}</span>
        </div>
      ))}
    </div>
  );
}
```

## Client-Side Utilities

### Direct API Calls

```typescript
import { getGeminiClient } from '@/lib/ai/gemini-client';
import { getPromptBuilder } from '@/lib/ai/prompt-builder';

// Generate response
const client = getGeminiClient();
const builder = getPromptBuilder();

const prompt = builder.buildPrompt('Question here', babyContext);
const response = await client.generate(prompt, 'gemini-1.5-flash');

console.log(response.text);
```

### Classification

```typescript
import { getQuestionClassifier } from '@/lib/ai/question-classifier';

const classifier = getQuestionClassifier();
const classification = classifier.classify('Mon bébé a de la fièvre');

// { complexity: 'medical', suggestedModel: 'gemini-1.5-pro', ... }
```

### Cache Management

```typescript
import { getFAQCache } from '@/lib/ai/faq-cache';

const cache = getFAQCache();

// Get cached answer
const cached = await cache.get('Question');

// Set answer
await cache.set('Question', 'Answer', 'gemini-1.5-flash');

// Get stats
const stats = await cache.getStats();

// Clean expired entries
await cache.cleanExpired();
```

## Performance Optimization

### 1. Enable Caching

```typescript
const { messages, sendMessage } = useAIChat({
  enableCaching: true, // Cache responses
});
```

### 2. Optimize Context

Only include relevant tracking data:

```typescript
const babyContext = {
  baby_name: baby.name,
  baby_age_months: calculateAge(baby.birthDate),
  recent_bottles: bottles.slice(-5), // Last 5 only
};
```

### 3. Use Flash Model for Simple Questions

The classifier automatically routes to Flash for:
- Short questions (<50 chars)
- Simple keywords (combien, quelle heure)
- FAQ-type questions

### 4. Prefill Common FAQs

```typescript
import { getFAQCache } from '@/lib/ai/faq-cache';

const cache = getFAQCache();
await cache.prefillCommonFAQs();
```

## Rate Limiting

Default limits:
- **50 requests per hour** per user
- Sliding window
- Returns 429 with `retryAfter` on limit

Override in `workers/api/ai-assistant.ts`:

```typescript
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX_REQUESTS = 100; // Increase to 100
```

## Security

### API Key Protection

- Never expose API key in client code
- Use environment variables
- Workers handle API calls server-side

### Input Validation

- All inputs sanitized
- Question length limits
- SQL injection prevention

### Content Filtering

Gemini has built-in safety filters for:
- Hate speech
- Dangerous content
- Medical misinformation

## Monitoring

### Token Usage

```typescript
const client = getGeminiClient();
const stats = client.getTokenUsageStats(24 * 60 * 60 * 1000); // Last 24h

console.log(`Total tokens: ${stats.totalTokens}`);
console.log(`Average per request: ${stats.averagePerRequest}`);
```

### Cache Performance

```typescript
const cache = getFAQCache();
const stats = await cache.getStats();

console.log(`Hit rate: ${stats.hitRate * 100}%`);
console.log(`Total entries: ${stats.totalEntries}`);
```

## Troubleshooting

### "Invalid API key" Error

1. Check `.env.local` has correct key
2. Restart dev server: `npm run dev`
3. Verify key at https://makersuite.google.com/app/apikey

### "Quota exceeded" Error

- Free tier: 1500 Flash requests/day, 50 Pro requests/day
- Enable caching to reduce API calls
- Consider upgrading to paid tier

### Streaming Not Working

1. Check `enableStreaming: true` in useAIChat
2. Verify browser supports Server-Sent Events
3. Check network tab for event-stream content-type

### Cache Not Working

1. Check IndexedDB is enabled in browser
2. Clear browser storage and retry
3. Check console for IndexedDB errors

## Best Practices

1. **Always include baby context** for personalized answers
2. **Use streaming** for better UX on long responses
3. **Monitor token usage** to stay within free tier limits
4. **Prefill FAQs** at app initialization
5. **Handle errors gracefully** with retry mechanisms
6. **Test classification** to ensure proper routing

## Costs (Paid Tier)

If you exceed free tier:

- **Flash**: $0.00025 per 1K chars (~$0.10 per 1M tokens)
- **Pro**: $0.00125 per 1K chars (~$0.50 per 1M tokens)

With 80% cache hit rate:
- 1000 questions/day × 0.2 × 500 tokens = ~3.3M tokens/month
- Flash cost: ~$0.33/month
- Pro cost: ~$1.65/month

**Recommendation**: Use Flash for 90% of questions to minimize costs.
