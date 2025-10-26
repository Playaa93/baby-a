-- D1 Database Schema for AI Conversations

-- AI Conversations table
CREATE TABLE IF NOT EXISTS ai_conversations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  baby_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  model TEXT CHECK(model IN ('gemini-1.5-flash', 'gemini-1.5-pro')),
  cached BOOLEAN DEFAULT 0,
  timestamp INTEGER NOT NULL,
  created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_baby ON ai_conversations(baby_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_conversation ON ai_conversations(conversation_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_timestamp ON ai_conversations(timestamp DESC);

-- AI Usage Statistics table
CREATE TABLE IF NOT EXISTS ai_usage_stats (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  baby_id TEXT NOT NULL,
  model TEXT NOT NULL,
  prompt_tokens INTEGER DEFAULT 0,
  completion_tokens INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  cached BOOLEAN DEFAULT 0,
  response_time_ms INTEGER,
  timestamp INTEGER NOT NULL,
  created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
);

-- Indexes for usage stats
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON ai_usage_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_baby ON ai_usage_stats(baby_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_model ON ai_usage_stats(model);
CREATE INDEX IF NOT EXISTS idx_ai_usage_timestamp ON ai_usage_stats(timestamp DESC);

-- Rate Limiting table
CREATE TABLE IF NOT EXISTS ai_rate_limits (
  user_id TEXT PRIMARY KEY,
  request_count INTEGER DEFAULT 0,
  window_start INTEGER NOT NULL,
  last_request INTEGER NOT NULL,
  updated_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
);

-- Cached FAQ Answers table (backup to IndexedDB)
CREATE TABLE IF NOT EXISTS ai_faq_cache (
  question_hash TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  model TEXT NOT NULL,
  hits INTEGER DEFAULT 0,
  timestamp INTEGER NOT NULL,
  ttl INTEGER NOT NULL,
  created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
);

-- Index for FAQ cache
CREATE INDEX IF NOT EXISTS idx_ai_faq_timestamp ON ai_faq_cache(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_ai_faq_hits ON ai_faq_cache(hits DESC);
