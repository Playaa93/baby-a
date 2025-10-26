// Question Classifier for Intelligent Routing

import type { QuestionClassification, QuestionComplexity, GeminiModel } from './types';

export class QuestionClassifier {
  private simpleKeywords: string[];
  private complexKeywords: string[];
  private medicalKeywords: string[];
  private categoryPatterns: Map<string, RegExp[]>;

  constructor() {
    this.simpleKeywords = this.getSimpleKeywords();
    this.complexKeywords = this.getComplexKeywords();
    this.medicalKeywords = this.getMedicalKeywords();
    this.categoryPatterns = this.getCategoryPatterns();
  }

  /**
   * Classify a question and determine routing
   */
  classify(question: string): QuestionClassification {
    const normalizedQuestion = question.toLowerCase().trim();

    // Calculate complexity scores
    const scores = {
      simple: this.calculateSimpleScore(normalizedQuestion),
      complex: this.calculateComplexScore(normalizedQuestion),
      medical: this.calculateMedicalScore(normalizedQuestion),
    };

    // Determine complexity and model
    const complexity = this.determineComplexity(scores);
    const suggestedModel = this.selectModel(complexity, scores);
    const confidence = this.calculateConfidence(scores, complexity);
    const category = this.detectCategory(normalizedQuestion);
    const requiresContext = this.needsContext(normalizedQuestion);

    return {
      complexity,
      suggestedModel,
      confidence,
      category,
      requiresContext,
    };
  }

  /**
   * Calculate simple question score (0-100)
   */
  private calculateSimpleScore(question: string): number {
    let score = 0;

    // Short questions are often simple
    if (question.length < 50) score += 30;
    if (question.length < 30) score += 20;

    // Simple keywords
    this.simpleKeywords.forEach(keyword => {
      if (question.includes(keyword)) score += 10;
    });

    // Question starts with simple patterns
    const simpleStarts = ['combien', 'quelle heure', 'quand', 'où'];
    if (simpleStarts.some(start => question.startsWith(start))) {
      score += 20;
    }

    return Math.min(score, 100);
  }

  /**
   * Calculate complex question score (0-100)
   */
  private calculateComplexScore(question: string): number {
    let score = 0;

    // Long questions tend to be complex
    if (question.length > 100) score += 20;
    if (question.length > 150) score += 15;

    // Complex keywords
    this.complexKeywords.forEach(keyword => {
      if (question.includes(keyword)) score += 15;
    });

    // Multiple questions or parts
    const questionMarks = (question.match(/\?/g) || []).length;
    if (questionMarks > 1) score += 20;

    // Contains "pourquoi" or "comment" (deeper reasoning needed)
    if (question.includes('pourquoi') || question.includes('comment faire')) {
      score += 25;
    }

    return Math.min(score, 100);
  }

  /**
   * Calculate medical question score (0-100)
   */
  private calculateMedicalScore(question: string): number {
    let score = 0;

    // Medical keywords
    this.medicalKeywords.forEach(keyword => {
      if (question.includes(keyword)) score += 20;
    });

    // Urgent indicators
    const urgentWords = ['urgent', 'aide', 'inquiet', 'peur', 'grave'];
    if (urgentWords.some(word => question.includes(word))) {
      score += 25;
    }

    // Symptoms mentioned
    const symptoms = ['fièvre', 'vomit', 'diarrhée', 'pleure', 'refuse', 'saigne'];
    const symptomCount = symptoms.filter(s => question.includes(s)).length;
    score += symptomCount * 15;

    return Math.min(score, 100);
  }

  /**
   * Determine overall complexity
   */
  private determineComplexity(scores: {
    simple: number;
    complex: number;
    medical: number;
  }): QuestionComplexity {
    // Medical questions take priority
    if (scores.medical > 50) {
      return 'medical';
    }

    // Complex vs simple
    if (scores.complex > scores.simple) {
      return 'complex';
    }

    return 'simple';
  }

  /**
   * Select appropriate model based on complexity
   */
  private selectModel(
    complexity: QuestionComplexity,
    scores: { simple: number; complex: number; medical: number }
  ): GeminiModel {
    // Use Flash for simple questions (faster, cheaper)
    if (complexity === 'simple' && scores.simple > 60) {
      return 'gemini-1.5-flash';
    }

    // Use Pro for complex or medical questions (better reasoning)
    if (complexity === 'medical' || complexity === 'complex') {
      return 'gemini-1.5-pro';
    }

    // Default to Flash for edge cases
    return 'gemini-1.5-flash';
  }

  /**
   * Calculate confidence score (0-1)
   */
  private calculateConfidence(
    scores: { simple: number; complex: number; medical: number },
    complexity: QuestionComplexity
  ): number {
    const maxScore = Math.max(scores.simple, scores.complex, scores.medical);
    const scoreSum = scores.simple + scores.complex + scores.medical;

    // High confidence if one score dominates
    if (maxScore > 70 && scoreSum > 0) {
      return Math.min(maxScore / 100, 0.95);
    }

    // Medium confidence
    if (maxScore > 50) {
      return 0.6 + (maxScore - 50) / 100;
    }

    // Low confidence
    return 0.5;
  }

  /**
   * Detect question category
   */
  private detectCategory(question: string): string {
    for (const [category, patterns] of this.categoryPatterns.entries()) {
      if (patterns.some(pattern => pattern.test(question))) {
        return category;
      }
    }

    return 'general';
  }

  /**
   * Check if question needs baby context
   */
  private needsContext(question: string): boolean {
    const contextKeywords = [
      'mon bébé', 'son', 'sa', 'ses',
      'habitude', 'normal', 'd\'habitude',
      'récent', 'dernièrement', 'ces derniers',
      'biberon', 'sommeil', 'poids', 'courbe',
    ];

    return contextKeywords.some(kw => question.includes(kw));
  }

  /**
   * Get simple question keywords
   */
  private getSimpleKeywords(): string[] {
    return [
      'combien de',
      'quelle quantité',
      'quel âge',
      'à quelle heure',
      'oui ou non',
      'c\'est normal',
      'est-ce que',
      'peut-on',
      'faut-il',
    ];
  }

  /**
   * Get complex question keywords
   */
  private getComplexKeywords(): string[] {
    return [
      'pourquoi',
      'comment faire pour',
      'quelle est la meilleure',
      'expliquer',
      'différence entre',
      'alternatives',
      'stratégie',
      'méthode',
      'progression',
      'développement',
    ];
  }

  /**
   * Get medical question keywords
   */
  private getMedicalKeywords(): string[] {
    return [
      'fièvre',
      'température',
      'malade',
      'symptôme',
      'vomit',
      'régurgit',
      'diarrhée',
      'constipation',
      'colique',
      'reflux',
      'allergie',
      'éruption',
      'rougeur',
      'pleure beaucoup',
      'ne mange pas',
      'déshydrat',
      'respiration',
      'toux',
      'nez bouché',
      'oreille',
      'infection',
    ];
  }

  /**
   * Get category detection patterns
   */
  private getCategoryPatterns(): Map<string, RegExp[]> {
    return new Map([
      ['feeding', [
        /biberon/i,
        /allaitement/i,
        /lait/i,
        /tét(ée|ine)/i,
        /diversification/i,
        /alimentation/i,
        /manger/i,
        /appétit/i,
      ]],
      ['sleep', [
        /sommeil/i,
        /dort/i,
        /sieste/i,
        /r(é|e)veil/i,
        /nuit/i,
        /endormir/i,
        /coucher/i,
      ]],
      ['health', [
        /santé/i,
        /malade/i,
        /fièvre/i,
        /symptôme/i,
        /médecin/i,
        /pédiatre/i,
        /médicament/i,
      ]],
      ['development', [
        /développement/i,
        /moteur/i,
        /cognitif/i,
        /éveil/i,
        /progrès/i,
        /acquisition/i,
        /apprentissage/i,
      ]],
    ]);
  }

  /**
   * Batch classify multiple questions
   */
  batchClassify(questions: string[]): QuestionClassification[] {
    return questions.map(q => this.classify(q));
  }
}

// Singleton instance
let classifierInstance: QuestionClassifier | null = null;

export function getQuestionClassifier(): QuestionClassifier {
  if (!classifierInstance) {
    classifierInstance = new QuestionClassifier();
  }
  return classifierInstance;
}
