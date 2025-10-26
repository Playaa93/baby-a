/**
 * Authentication Service
 * Core authentication logic for Cloudflare Workers
 */

import { hashPassword, verifyPassword, validatePassword } from './password';
import { generateTokens, TokenPayload, TokenPair } from './jwt';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  tokens: TokenPair;
}

/**
 * Register a new user
 */
export async function registerUser(
  data: RegisterData,
  db: D1Database,
  jwtSecret: string
): Promise<AuthResponse> {
  const { name, email, password } = data;

  // Validate password
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) {
    throw new Error(passwordValidation.message);
  }

  // Check if user already exists
  const existingUser = await db
    .prepare('SELECT id FROM users WHERE email = ?')
    .bind(email.toLowerCase())
    .first();

  if (existingUser) {
    throw new Error('Un compte existe déjà avec cette adresse email');
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Generate user ID
  const userId = crypto.randomUUID();
  const now = new Date().toISOString();

  // Insert user
  await db
    .prepare(`
      INSERT INTO users (id, name, email, email_verified, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .bind(userId, name, email.toLowerCase(), 0, 'Viewer', now, now)
    .run();

  // Insert account with password
  await db
    .prepare(`
      INSERT INTO accounts (id, account_id, provider_id, user_id, password, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .bind(
      crypto.randomUUID(),
      email.toLowerCase(),
      'email',
      userId,
      passwordHash,
      now,
      now
    )
    .run();

  // Create user object
  const user: User = {
    id: userId,
    name,
    email: email.toLowerCase(),
    role: 'Viewer',
    createdAt: now,
    updatedAt: now,
  };

  // Generate tokens
  const tokens = generateTokens(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    jwtSecret
  );

  return { user, tokens };
}

/**
 * Login a user
 */
export async function loginUser(
  data: LoginData,
  db: D1Database,
  jwtSecret: string
): Promise<AuthResponse> {
  const { email, password } = data;

  // Find user
  const user = await db
    .prepare(`
      SELECT u.id, u.name, u.email, u.role, u.created_at, u.updated_at
      FROM users u
      WHERE u.email = ?
    `)
    .bind(email.toLowerCase())
    .first<User>();

  if (!user) {
    throw new Error('Email ou mot de passe incorrect');
  }

  // Get password hash from accounts table
  const account = await db
    .prepare(`
      SELECT password
      FROM accounts
      WHERE user_id = ? AND provider_id = 'email'
    `)
    .bind(user.id)
    .first<{ password: string }>();

  if (!account || !account.password) {
    throw new Error('Email ou mot de passe incorrect');
  }

  // Verify password
  const isValid = await verifyPassword(password, account.password);
  if (!isValid) {
    throw new Error('Email ou mot de passe incorrect');
  }

  // Generate tokens
  const tokens = generateTokens(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    jwtSecret
  );

  return { user, tokens };
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string, db: D1Database): Promise<User | null> {
  return db
    .prepare(`
      SELECT id, name, email, role, created_at, updated_at
      FROM users
      WHERE id = ?
    `)
    .bind(userId)
    .first<User>();
}
