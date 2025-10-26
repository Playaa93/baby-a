// FAQ Cache with IndexedDB and Semantic Search

import type { CachedAnswer, GeminiModel } from './types';

const DB_NAME = 'baby-amalia-ai-cache';
const DB_VERSION = 1;
const STORE_NAME = 'faq-answers';

export class FAQCache {
  private db: IDBDatabase | null = null;
  private dbReady: Promise<void>;
  private cacheHits = 0;
  private cacheMisses = 0;

  constructor() {
    this.dbReady = this.initDB();
  }

  /**
   * Initialize IndexedDB
   */
  private async initDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object store for FAQ cache
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'question' });

          // Create indexes for efficient searching
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('model', 'model', { unique: false });
          store.createIndex('hits', 'hits', { unique: false });
        }
      };
    });
  }

  /**
   * Get cached answer for a question
   */
  async get(question: string): Promise<CachedAnswer | null> {
    await this.dbReady;
    if (!this.db) return null;

    try {
      // Try exact match first
      const exactMatch = await this.getExact(question);
      if (exactMatch && this.isValid(exactMatch)) {
        this.cacheHits++;
        await this.incrementHits(question);
        return exactMatch;
      }

      // Try semantic similarity search
      const similarMatch = await this.findSimilar(question);
      if (similarMatch && this.isValid(similarMatch)) {
        this.cacheHits++;
        await this.incrementHits(similarMatch.question);
        return similarMatch;
      }

      this.cacheMisses++;
      return null;
    } catch (error) {
      console.error('Cache get error:', error);
      this.cacheMisses++;
      return null;
    }
  }

  /**
   * Get exact match from cache
   */
  private getExact(question: string): Promise<CachedAnswer | null> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve(null);
        return;
      }

      const normalizedQuestion = this.normalizeQuestion(question);
      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(normalizedQuestion);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Store answer in cache
   */
  async set(
    question: string,
    answer: string,
    model: GeminiModel,
    ttl: number = 7 * 24 * 60 * 60 * 1000 // 7 days default
  ): Promise<void> {
    await this.dbReady;
    if (!this.db) return;

    const normalizedQuestion = this.normalizeQuestion(question);
    const cached: CachedAnswer = {
      question: normalizedQuestion,
      answer,
      model,
      timestamp: Date.now(),
      ttl,
      hits: 0,
    };

    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve();
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(cached);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Find similar questions using semantic matching
   */
  private async findSimilar(question: string, threshold: number = 0.75): Promise<CachedAnswer | null> {
    if (!this.db) return null;

    const allCached = await this.getAll();
    const normalizedQuestion = this.normalizeQuestion(question);

    let bestMatch: CachedAnswer | null = null;
    let bestScore = 0;

    for (const cached of allCached) {
      const score = this.calculateSimilarity(normalizedQuestion, cached.question);
      if (score > threshold && score > bestScore) {
        bestScore = score;
        bestMatch = cached;
      }
    }

    return bestMatch;
  }

  /**
   * Calculate similarity between two questions (0-1)
   */
  private calculateSimilarity(q1: string, q2: string): number {
    // Normalize both questions
    const words1 = this.tokenize(q1);
    const words2 = this.tokenize(q2);

    if (words1.length === 0 || words2.length === 0) return 0;

    // Calculate Jaccard similarity
    const intersection = words1.filter(w => words2.includes(w)).length;
    const union = new Set([...words1, ...words2]).size;

    const jaccardScore = intersection / union;

    // Bonus for exact phrase matches
    const phraseBonus = q1.includes(q2) || q2.includes(q1) ? 0.2 : 0;

    return Math.min(jaccardScore + phraseBonus, 1);
  }

  /**
   * Tokenize question into meaningful words
   */
  private tokenize(text: string): string[] {
    // Remove common French stop words
    const stopWords = new Set([
      'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du',
      'et', 'ou', 'mais', 'donc', 'or', 'ni', 'car',
      'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles',
      'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses',
      'ce', 'cette', 'ces', 'à', 'au', 'aux', 'dans', 'par', 'pour',
      'est', 'a', 'ai', 'as', 'sont', 'ont',
    ]);

    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w));
  }

  /**
   * Normalize question for comparison
   */
  private normalizeQuestion(question: string): string {
    return question
      .toLowerCase()
      .trim()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ');
  }

  /**
   * Check if cached answer is still valid
   */
  private isValid(cached: CachedAnswer): boolean {
    const age = Date.now() - cached.timestamp;
    return age < cached.ttl;
  }

  /**
   * Increment hit counter for cached answer
   */
  private async incrementHits(question: string): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve();
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const getRequest = store.get(question);

      getRequest.onsuccess = () => {
        const cached = getRequest.result;
        if (cached) {
          cached.hits++;
          store.put(cached);
        }
        resolve();
      };

      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  /**
   * Get all cached answers
   */
  private getAll(): Promise<CachedAnswer[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve([]);
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Clean expired entries
   */
  async cleanExpired(): Promise<number> {
    await this.dbReady;
    if (!this.db) return 0;

    const all = await this.getAll();
    const expired = all.filter(c => !this.isValid(c));

    for (const entry of expired) {
      await this.delete(entry.question);
    }

    return expired.length;
  }

  /**
   * Delete cached answer
   */
  async delete(question: string): Promise<void> {
    await this.dbReady;
    if (!this.db) return;

    const normalizedQuestion = this.normalizeQuestion(question);

    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve();
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(normalizedQuestion);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Clear entire cache
   */
  async clear(): Promise<void> {
    await this.dbReady;
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve();
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        this.cacheHits = 0;
        this.cacheMisses = 0;
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalEntries: number;
    cacheHits: number;
    cacheMisses: number;
    hitRate: number;
    topQuestions: Array<{ question: string; hits: number }>;
  }> {
    const all = await this.getAll();
    const totalRequests = this.cacheHits + this.cacheMisses;
    const hitRate = totalRequests > 0 ? this.cacheHits / totalRequests : 0;

    // Get top 10 most hit questions
    const topQuestions = all
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 10)
      .map(c => ({ question: c.question, hits: c.hits }));

    return {
      totalEntries: all.length,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      hitRate: Math.round(hitRate * 100) / 100,
      topQuestions,
    };
  }

  /**
   * Prefill cache with common FAQs
   */
  async prefillCommonFAQs(): Promise<void> {
    const commonFAQs = [
      {
        question: "Combien de biberons par jour pour un bébé de 2 mois?",
        answer: "À 2 mois, un bébé prend généralement 6-7 biberons par jour, espacés de 3-4 heures. La quantité varie entre 120-150ml par biberon, soit environ 750-900ml par jour. Chaque bébé a son propre rythme - l'important est que la courbe de poids soit régulière! 👶💙",
        model: 'gemini-1.5-flash' as GeminiModel,
      },
      {
        question: "C'est normal que mon bébé régurgite après les biberons?",
        answer: "Oui, les régurgitations sont très fréquentes et généralement normales! La plupart des bébés régurgitent car leur système digestif est immature. Quelques conseils: gardez bébé vertical 20-30min après le biberon, faites des pauses pour le rot, utilisez une tétine anti-colique. Si les régurgitations sont très abondantes ou contiennent du sang, consultez votre pédiatre.",
        model: 'gemini-1.5-flash' as GeminiModel,
      },
      {
        question: "Quand commencer la diversification alimentaire?",
        answer: "La diversification alimentaire commence généralement entre 4 et 6 mois, selon les recommandations de votre pédiatre et le développement de votre bébé. Signes qu'il est prêt: tient sa tête, s'intéresse à votre nourriture, peut s'asseoir avec support. Commencez par des purées lisses de légumes, un aliment à la fois.",
        model: 'gemini-1.5-flash' as GeminiModel,
      },
    ];

    for (const faq of commonFAQs) {
      await this.set(faq.question, faq.answer, faq.model, 30 * 24 * 60 * 60 * 1000); // 30 days
    }
  }
}

// Singleton instance
let cacheInstance: FAQCache | null = null;

export function getFAQCache(): FAQCache {
  if (!cacheInstance) {
    cacheInstance = new FAQCache();
  }
  return cacheInstance;
}

export function resetFAQCache(): void {
  cacheInstance = null;
}
