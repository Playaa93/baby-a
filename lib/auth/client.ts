/**
 * Custom Auth Client for Next.js
 * Interfaces avec notre API d'authentification personnalisée
 */

'use client';

import { useState, useEffect, useCallback } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://baby-amalia-api.hzukic.workers.dev';

// Types
export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface Session {
  user: User;
  accessToken: string;
}

// Storage keys
const TOKEN_KEY = 'baby_amalia_token';
const REFRESH_TOKEN_KEY = 'baby_amalia_refresh';
const USER_KEY = 'baby_amalia_user';

/**
 * Cookie utilities
 */
function setCookie(name: string, value: string, days: number = 7): void {
  if (typeof window === 'undefined') return;

  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  const expiresStr = `expires=${expires.toUTCString()}`;

  document.cookie = `${name}=${value};${expiresStr};path=/;SameSite=Lax;Secure`;
}

function getCookie(name: string): string | null {
  if (typeof window === 'undefined') return null;

  const nameEQ = `${name}=`;
  const ca = document.cookie.split(';');

  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
}

function deleteCookie(name: string): void {
  if (typeof window === 'undefined') return;
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:01 GMT;path=/`;
}

/**
 * Get stored token - essaie localStorage puis cookies
 */
function getToken(): string | null {
  if (typeof window === 'undefined') return null;

  // Essayer d'abord localStorage
  let token = localStorage.getItem(TOKEN_KEY);
  if (token) return token;

  // Fallback sur cookies
  token = getCookie(TOKEN_KEY);
  if (token) {
    // Restaurer dans localStorage pour les prochaines fois
    localStorage.setItem(TOKEN_KEY, token);
    return token;
  }

  return null;
}

/**
 * Get refresh token
 */
function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;

  // Essayer localStorage
  let token = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (token) return token;

  // Fallback sur cookies
  token = getCookie(REFRESH_TOKEN_KEY);
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
    return token;
  }

  return null;
}

/**
 * Store tokens - dans localStorage ET cookies pour double sécurité
 */
function storeTokens(tokens: AuthTokens): void {
  // Stocker dans localStorage
  localStorage.setItem(TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);

  // Stocker aussi dans cookies (7 jours)
  setCookie(TOKEN_KEY, tokens.accessToken, 7);
  setCookie(REFRESH_TOKEN_KEY, tokens.refreshToken, 7);
}

/**
 * Store user info
 */
function storeUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/**
 * Get stored user
 */
function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;

  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) return null;

  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

/**
 * Clear tokens - de localStorage ET cookies
 */
function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  deleteCookie(TOKEN_KEY);
  deleteCookie(REFRESH_TOKEN_KEY);
}

/**
 * Refresh access token
 */
async function refreshAccessToken(): Promise<AuthTokens | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      clearTokens();
      return null;
    }

    const data = await response.json();
    storeTokens(data.tokens);
    return data.tokens;
  } catch (error) {
    clearTokens();
    return null;
  }
}

/**
 * Sign in with email and password
 */
export async function signIn(email: string, password: string): Promise<{ user: User; tokens: AuthTokens }> {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Erreur de connexion');
  }

  const data = await response.json();
  storeTokens(data.tokens);
  storeUser(data.user);
  return data;
}

/**
 * Sign up with email and password
 */
export async function signUp(name: string, email: string, password: string): Promise<{ user: User; tokens: AuthTokens }> {
  const response = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Erreur lors de l\'inscription');
  }

  const data = await response.json();
  storeTokens(data.tokens);
  storeUser(data.user);
  return data;
}

/**
 * Sign out
 */
export async function signOut(): Promise<void> {
  clearTokens();

  // Optional: call server logout endpoint
  try {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`,
      },
    });
  } catch (error) {
    // Ignore logout errors
  }
}

/**
 * Get current user
 */
export async function getCurrentUser(): Promise<User | null> {
  let token = getToken();
  if (!token) return null;

  try {
    const response = await fetch(`${API_URL}/api/auth/me`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    // Si le token a expiré, essayer de le rafraîchir
    if (response.status === 401) {
      const newTokens = await refreshAccessToken();
      if (!newTokens) {
        clearTokens();
        return null;
      }

      // Réessayer avec le nouveau token
      const retryResponse = await fetch(`${API_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${newTokens.accessToken}`,
        },
      });

      if (!retryResponse.ok) {
        clearTokens();
        return null;
      }

      const data = await retryResponse.json();
      storeUser(data.user);
      return data.user;
    }

    if (!response.ok) {
      clearTokens();
      return null;
    }

    const data = await response.json();
    storeUser(data.user);
    return data.user;
  } catch (error) {
    clearTokens();
    return null;
  }
}

/**
 * useSession hook - compatible avec le frontend existant
 */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    async function loadSession() {
      try {
        // Essayer d'abord de restaurer depuis le cache
        const cachedUser = getStoredUser();
        const token = getToken();

        if (cachedUser && token) {
          // Restauration rapide depuis le cache
          setSession({ user: cachedUser, accessToken: token });
          setIsPending(false);

          // Vérifier en arrière-plan que le token est toujours valide
          const user = await getCurrentUser();
          if (user) {
            setSession({ user, accessToken: getToken() || token });
          } else {
            setSession(null);
          }
        } else {
          // Pas de cache, charger normalement
          const user = await getCurrentUser();
          const newToken = getToken();

          if (user && newToken) {
            setSession({ user, accessToken: newToken });
          } else {
            setSession(null);
          }
          setIsPending(false);
        }
      } catch (error) {
        setSession(null);
        setIsPending(false);
      }
    }

    loadSession();

    // Configurer un refresh automatique toutes les 5 minutes
    const refreshInterval = setInterval(async () => {
      const token = getToken();
      if (token) {
        const user = await getCurrentUser();
        const newToken = getToken();
        if (user && newToken) {
          setSession({ user, accessToken: newToken });
        }
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(refreshInterval);
  }, []);

  const refresh = useCallback(async () => {
    const user = await getCurrentUser();
    const token = getToken();

    if (user && token) {
      setSession({ user, accessToken: token });
    } else {
      setSession(null);
    }
  }, []);

  return {
    data: session,
    isPending,
    refresh,
  };
}
