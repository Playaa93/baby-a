/**
 * Baby Amalia PWA - Cloudflare Workers API
 *
 * Main entry point for the API with routing, middleware, and error handling
 * Uses Hono framework for lightweight, edge-optimized routing
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import { secureHeaders } from 'hono/secure-headers';

// Environment bindings type definition
type Bindings = {
  DB: D1Database;
  PHOTOS: R2Bucket;
  SESSIONS: KVNamespace;
  RATE_LIMIT_KV: KVNamespace;
  ENVIRONMENT: string;
  API_VERSION: string;
  MAX_FILE_SIZE: string;
  ALLOWED_PHOTO_TYPES: string;
  RATE_LIMIT_PER_MINUTE: string;
  CORS_ORIGINS: string;
  // JWT secret for authentication
  JWT_SECRET: string;
};

// Initialize Hono app with type safety
const app = new Hono<{ Bindings: Bindings }>();

// ============================================================================
// Middleware Configuration
// ============================================================================

// Security headers middleware
app.use('*', secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'blob:'],
    connectSrc: ["'self'"],
    fontSrc: ["'self'"],
    objectSrc: ["'none'"],
    mediaSrc: ["'self'"],
    frameSrc: ["'none'"]
  },
  xFrameOptions: 'DENY',
  xContentTypeOptions: 'nosniff',
  referrerPolicy: 'strict-origin-when-cross-origin',
  strictTransportSecurity: 'max-age=31536000; includeSubDomains'
}));

// CORS middleware with dynamic origin validation
app.use('*', async (c, next) => {
  const allowedOrigins = c.env.CORS_ORIGINS.split(',');
  const origin = c.req.header('origin') || '';

  const corsMiddleware = cors({
    origin: allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['Content-Length', 'X-Request-ID'],
    maxAge: 86400,
    credentials: true
  });

  return corsMiddleware(c, next);
});

// Request logging middleware
app.use('*', logger());

// Pretty JSON responses in development
app.use('*', async (c, next) => {
  if (c.env.ENVIRONMENT === 'development') {
    return prettyJSON()(c, next);
  }
  return next();
});

// Request ID middleware for tracing
app.use('*', async (c, next) => {
  const requestId = crypto.randomUUID();
  c.set('requestId', requestId);
  c.header('X-Request-ID', requestId);
  await next();
});

// Rate limiting middleware (simple in-memory counter per IP)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
app.use('*', async (c, next) => {
  const ip = c.req.header('cf-connecting-ip') || 'unknown';
  const now = Date.now();
  const limit = parseInt(c.env.RATE_LIMIT_PER_MINUTE);
  const windowMs = 60000; // 1 minute

  const rateLimitInfo = rateLimitMap.get(ip);

  if (rateLimitInfo) {
    if (now < rateLimitInfo.resetTime) {
      if (rateLimitInfo.count >= limit) {
        return c.json({
          error: 'Too many requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((rateLimitInfo.resetTime - now) / 1000)
        }, 429);
      }
      rateLimitInfo.count++;
    } else {
      rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    }
  } else {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
  }

  await next();
});

// ============================================================================
// Routes
// ============================================================================

// Health check endpoint
app.get('/health', (c) => {
  return c.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: c.env.ENVIRONMENT,
    version: c.env.API_VERSION,
    services: {
      database: 'connected',
      storage: 'connected',
      sessions: 'connected'
    }
  });
});

// API version info endpoint
app.get('/api/v1', (c) => {
  return c.json({
    name: 'Baby Amalia API',
    version: c.env.API_VERSION,
    environment: c.env.ENVIRONMENT,
    endpoints: {
      health: '/health',
      auth: '/api/v1/auth/*',
      babies: '/api/v1/babies/*',
      photos: '/api/v1/photos/*',
      milestones: '/api/v1/milestones/*',
      measurements: '/api/v1/measurements/*'
    },
    limits: {
      maxFileSize: parseInt(c.env.MAX_FILE_SIZE),
      allowedPhotoTypes: c.env.ALLOWED_PHOTO_TYPES.split(','),
      rateLimitPerMinute: parseInt(c.env.RATE_LIMIT_PER_MINUTE)
    }
  });
});

// Database test endpoint (development only)
app.get('/api/v1/db-test', async (c) => {
  if (c.env.ENVIRONMENT !== 'development') {
    return c.json({ error: 'Not available in production' }, 403);
  }

  try {
    const result = await c.env.DB.prepare('SELECT 1 as test').first();
    return c.json({
      database: 'connected',
      test: result
    });
  } catch (error) {
    return c.json({
      database: 'error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

// R2 storage test endpoint (development only)
app.get('/api/v1/storage-test', async (c) => {
  if (c.env.ENVIRONMENT !== 'development') {
    return c.json({ error: 'Not available in production' }, 403);
  }

  try {
    const testKey = 'test/health-check.txt';
    await c.env.PHOTOS.put(testKey, 'Health check test');
    const object = await c.env.PHOTOS.get(testKey);

    if (object) {
      await c.env.PHOTOS.delete(testKey);
      return c.json({
        storage: 'connected',
        test: 'read/write successful'
      });
    }

    return c.json({
      storage: 'error',
      message: 'Failed to read test object'
    }, 500);
  } catch (error) {
    return c.json({
      storage: 'error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

// ============================================================================
// API Route Groups
// ============================================================================

// Import custom auth router
import authRouter from './auth';

// Mount custom auth routes
app.route('/api/auth', authRouter);
app.route('/api/v1/auth', authRouter);

// Baby profiles routes
const babiesRoutes = new Hono<{ Bindings: Bindings }>();
babiesRoutes.get('/', (c) => c.json({ message: 'List babies - to be implemented' }));
babiesRoutes.post('/', (c) => c.json({ message: 'Create baby - to be implemented' }));
babiesRoutes.get('/:id', (c) => c.json({ message: 'Get baby - to be implemented' }));
babiesRoutes.put('/:id', (c) => c.json({ message: 'Update baby - to be implemented' }));
babiesRoutes.delete('/:id', (c) => c.json({ message: 'Delete baby - to be implemented' }));
app.route('/api/v1/babies', babiesRoutes);

// Photos routes
const photosRoutes = new Hono<{ Bindings: Bindings }>();
photosRoutes.get('/', (c) => c.json({ message: 'List photos - to be implemented' }));
photosRoutes.post('/', (c) => c.json({ message: 'Upload photo - to be implemented' }));
photosRoutes.get('/:id', (c) => c.json({ message: 'Get photo - to be implemented' }));
photosRoutes.delete('/:id', (c) => c.json({ message: 'Delete photo - to be implemented' }));
app.route('/api/v1/photos', photosRoutes);

// Milestones routes
const milestonesRoutes = new Hono<{ Bindings: Bindings }>();
milestonesRoutes.get('/', (c) => c.json({ message: 'List milestones - to be implemented' }));
milestonesRoutes.post('/', (c) => c.json({ message: 'Create milestone - to be implemented' }));
milestonesRoutes.put('/:id', (c) => c.json({ message: 'Update milestone - to be implemented' }));
milestonesRoutes.delete('/:id', (c) => c.json({ message: 'Delete milestone - to be implemented' }));
app.route('/api/v1/milestones', milestonesRoutes);

// Measurements routes
const measurementsRoutes = new Hono<{ Bindings: Bindings }>();
measurementsRoutes.get('/', (c) => c.json({ message: 'List measurements - to be implemented' }));
measurementsRoutes.post('/', (c) => c.json({ message: 'Create measurement - to be implemented' }));
measurementsRoutes.put('/:id', (c) => c.json({ message: 'Update measurement - to be implemented' }));
measurementsRoutes.delete('/:id', (c) => c.json({ message: 'Delete measurement - to be implemented' }));
app.route('/api/v1/measurements', measurementsRoutes);

// ============================================================================
// Error Handling
// ============================================================================

// 404 handler
app.notFound((c) => {
  return c.json({
    error: 'Not Found',
    message: 'The requested resource was not found',
    path: c.req.path,
    requestId: c.get('requestId')
  }, 404);
});

// Global error handler
app.onError((err, c) => {
  console.error('Error:', err);

  // Development: return full error details
  if (c.env.ENVIRONMENT === 'development') {
    return c.json({
      error: 'Internal Server Error',
      message: err.message,
      stack: err.stack,
      requestId: c.get('requestId')
    }, 500);
  }

  // Production: return generic error message
  return c.json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
    requestId: c.get('requestId')
  }, 500);
});

// ============================================================================
// Export
// ============================================================================

export default app;
