/**
 * Authentication Routes
 * Simple, robust authentication for Cloudflare Workers
 */

import { Hono } from 'hono';
import { registerUser, loginUser, getUserById } from '../src/auth/service';
import { verifyToken, extractToken } from '../src/auth/jwt';

interface Env {
  DB: D1Database;
  JWT_SECRET: string;
}

const authRouter = new Hono<{ Bindings: Env }>();

/**
 * POST /api/auth/register
 * Register a new user
 */
authRouter.post('/register', async (c) => {
  try {
    const body = await c.req.json();
    const { name, email, password } = body;

    // Validate input
    if (!name || !email || !password) {
      return c.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Tous les champs sont requis',
          },
        },
        400
      );
    }

    // Register user
    const result = await registerUser(
      { name, email, password },
      c.env.DB,
      c.env.JWT_SECRET || 'default-secret-change-in-production'
    );

    return c.json(result, 201);
  } catch (error) {
    console.error('Registration error:', error);
    return c.json(
      {
        error: {
          code: 'REGISTRATION_ERROR',
          message: error instanceof Error ? error.message : 'Erreur lors de l\'inscription',
        },
      },
      400
    );
  }
});

/**
 * POST /api/auth/login
 * Login a user
 */
authRouter.post('/login', async (c) => {
  try {
    const body = await c.req.json();
    const { email, password } = body;

    // Validate input
    if (!email || !password) {
      return c.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Email et mot de passe requis',
          },
        },
        400
      );
    }

    // Login user
    const result = await loginUser(
      { email, password },
      c.env.DB,
      c.env.JWT_SECRET || 'default-secret-change-in-production'
    );

    return c.json(result);
  } catch (error) {
    console.error('Login error:', error);
    return c.json(
      {
        error: {
          code: 'LOGIN_ERROR',
          message: error instanceof Error ? error.message : 'Erreur de connexion',
        },
      },
      401
    );
  }
});

/**
 * GET /api/auth/me
 * Get current user
 */
authRouter.get('/me', async (c) => {
  try {
    const authHeader = c.req.header('Authorization');
    const token = extractToken(authHeader);

    if (!token) {
      return c.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Token manquant',
          },
        },
        401
      );
    }

    // Verify token
    const payload = verifyToken(token, c.env.JWT_SECRET || 'default-secret-change-in-production');
    if (!payload) {
      return c.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Token invalide ou expiré',
          },
        },
        401
      );
    }

    // Get user
    const user = await getUserById(payload.userId, c.env.DB);
    if (!user) {
      return c.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Utilisateur non trouvé',
          },
        },
        404
      );
    }

    return c.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    return c.json(
      {
        error: {
          code: 'SERVER_ERROR',
          message: 'Erreur serveur',
        },
      },
      500
    );
  }
});

/**
 * POST /api/auth/logout
 * Logout (client-side token removal)
 */
authRouter.post('/logout', async (c) => {
  // With JWT, logout is handled client-side by removing the token
  // Server-side logout would require token blacklisting in KV
  return c.json({ message: 'Déconnexion réussie' });
});

/**
 * Middleware to require authentication
 */
export async function requireAuth(c: any, next: any) {
  try {
    const authHeader = c.req.header('Authorization');
    const token = extractToken(authHeader);

    if (!token) {
      return c.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication requise',
          },
        },
        401
      );
    }

    const payload = verifyToken(token, c.env.JWT_SECRET || 'default-secret-change-in-production');
    if (!payload) {
      return c.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Token invalide',
          },
        },
        401
      );
    }

    // Attach user info to context
    c.set('userId', payload.userId);
    c.set('userEmail', payload.email);
    c.set('userRole', payload.role);

    await next();
  } catch (error) {
    return c.json(
      {
        error: {
          code: 'AUTH_ERROR',
          message: 'Erreur d\'authentification',
        },
      },
      401
    );
  }
}

/**
 * Middleware to require specific role
 */
export function requireRole(allowedRoles: string[]) {
  return async (c: any, next: any) => {
    const userRole = c.get('userRole');

    if (!userRole || !allowedRoles.includes(userRole)) {
      return c.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: 'Permissions insuffisantes',
          },
        },
        403
      );
    }

    await next();
  };
}

export default authRouter;
