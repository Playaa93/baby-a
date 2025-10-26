// Global type definitions for Baby Amalia

// Cloudflare Workers types
declare global {
  interface Env {
    DB: D1Database;
    PHOTOS: R2Bucket;
    RATE_LIMITER: KVNamespace;
    JWT_SECRET: string;
    GEMINI_API_KEY: string;
    ALLOWED_ORIGINS: string;
  }
}

export {};
