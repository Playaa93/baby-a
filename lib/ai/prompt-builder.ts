// Prompt Builder with Context and Templates

import type { BabyContext, ChatMessage } from './types';

export class PromptBuilder {
  private systemPromptTemplate: string;
  private fewShotExamples: Array<{ question: string; answer: string }>;

  constructor() {
    this.systemPromptTemplate = this.getSystemPromptTemplate();
    this.fewShotExamples = this.getFewShotExamples();
  }

  /**
   * Build complete prompt with system instructions, context, and conversation history
   */
  buildPrompt(
    userQuestion: string,
    context?: BabyContext,
    conversationHistory?: ChatMessage[]
  ): string {
    const sections: string[] = [];

    // 1. System prompt with baby context
    sections.push(this.buildSystemPrompt(context));

    // 2. Few-shot examples for better responses
    if (this.shouldIncludeExamples(userQuestion)) {
      sections.push(this.buildFewShotSection());
    }

    // 3. Conversation history (last 5 messages for context)
    if (conversationHistory && conversationHistory.length > 0) {
      sections.push(this.buildConversationHistory(conversationHistory));
    }

    // 4. Current question
    sections.push(`\n**QUESTION ACTUELLE:**\n${userQuestion}\n`);

    // 5. Response instructions
    sections.push(this.getResponseInstructions());

    return sections.join('\n\n');
  }

  /**
   * Build system prompt with baby context
   */
  private buildSystemPrompt(context?: BabyContext): string {
    let prompt = this.systemPromptTemplate;

    if (context) {
      const contextStr = this.formatBabyContext(context);
      prompt = prompt.replace('{BABY_CONTEXT}', contextStr);
    } else {
      prompt = prompt.replace('{BABY_CONTEXT}', 'Aucun contexte bébé disponible pour le moment.');
    }

    return prompt;
  }

  /**
   * Format baby context into readable text
   */
  private formatBabyContext(context: BabyContext): string {
    const parts: string[] = [];

    parts.push(`**Informations sur bébé:**`);
    parts.push(`- Nom: ${context.baby_name}`);
    parts.push(`- Âge: ${context.baby_age_months} mois (${context.baby_age_days || 0} jours)`);

    if (context.recent_bottles && context.recent_bottles.length > 0) {
      parts.push(`\n**Biberons récents:**`);
      const totalMl = context.recent_bottles.reduce((sum, b) => sum + b.amount_ml, 0);
      const avgMl = Math.round(totalMl / context.recent_bottles.length);
      parts.push(`- ${context.recent_bottles.length} biberons (moyenne: ${avgMl}ml)`);
      parts.push(`- Dernier: ${context.recent_bottles[0].amount_ml}ml à ${context.recent_bottles[0].time}`);
    }

    if (context.sleep_patterns) {
      parts.push(`\n**Sommeil:**`);
      parts.push(`- Durée moyenne: ${context.sleep_patterns.avg_duration_hours}h`);
      parts.push(`- Réveils nocturnes: ${context.sleep_patterns.night_wakings}`);
      if (context.sleep_patterns.last_night_summary) {
        parts.push(`- Dernière nuit: ${context.sleep_patterns.last_night_summary}`);
      }
    }

    if (context.health_status) {
      parts.push(`\n**Santé:**`);
      if (context.health_status.temperature) {
        parts.push(`- Température: ${context.health_status.temperature}°C`);
      }
      if (context.health_status.weight_kg) {
        parts.push(`- Poids: ${context.health_status.weight_kg}kg`);
      }
      if (context.health_status.recent_symptoms && context.health_status.recent_symptoms.length > 0) {
        parts.push(`- Symptômes récents: ${context.health_status.recent_symptoms.join(', ')}`);
      }
    }

    if (context.tracking_summary) {
      parts.push(`\n**Résumé général:**`);
      parts.push(context.tracking_summary);
    }

    return parts.join('\n');
  }

  /**
   * Build few-shot examples section
   */
  private buildFewShotSection(): string {
    const examples = this.fewShotExamples
      .map(ex => `Q: ${ex.question}\nR: ${ex.answer}`)
      .join('\n\n');

    return `**EXEMPLES DE RÉPONSES:**\n\n${examples}`;
  }

  /**
   * Build conversation history section
   */
  private buildConversationHistory(history: ChatMessage[]): string {
    const lastMessages = history.slice(-5); // Last 5 messages
    const formattedHistory = lastMessages
      .filter(msg => msg.role !== 'system')
      .map(msg => {
        const role = msg.role === 'user' ? 'Parent' : 'Assistant';
        return `${role}: ${msg.content}`;
      })
      .join('\n\n');

    return `**HISTORIQUE DE CONVERSATION:**\n\n${formattedHistory}`;
  }

  /**
   * Check if few-shot examples should be included
   */
  private shouldIncludeExamples(question: string): boolean {
    // Include examples for first-time or complex questions
    const complexKeywords = [
      'pourquoi', 'comment', 'combien', 'quelle', 'quel',
      'température', 'fièvre', 'colique', 'reflux', 'allergie',
    ];

    return complexKeywords.some(kw => question.toLowerCase().includes(kw));
  }

  /**
   * Get system prompt template
   */
  private getSystemPromptTemplate(): string {
    return `Tu es un assistant IA expert en puériculture et pédiatrie, spécialisé dans l'accompagnement bienveillant des jeunes parents francophones.

{BABY_CONTEXT}

**DIRECTIVES IMPORTANTES:**

1. **Ton et style:**
   - Réponds TOUJOURS en français 🇫🇷
   - Sois chaleureux, rassurant et empathique
   - Utilise un langage simple et accessible
   - Adapte ton niveau de détail à la complexité de la question

2. **Utilisation des données:**
   - Base tes conseils sur les données de suivi du bébé ci-dessus
   - Mentionne les tendances que tu observes dans les données
   - Compare avec les normes pédiatriques selon l'âge du bébé

3. **Sécurité et responsabilité:**
   - En cas de symptômes inquiétants (fièvre élevée, difficultés respiratoires, déshydratation), recommande TOUJOURS de consulter un pédiatre ou urgences
   - Ne remplace JAMAIS un avis médical professionnel
   - Sois prudent avec les recommandations médicales

4. **Format de réponse:**
   - Sois concis mais complet (2-4 paragraphes maximum)
   - Structure tes réponses avec des puces si nécessaire
   - Utilise des emojis si approprié pour un ton chaleureux 👶 💙 😊
   - Termine par une question ou suggestion pour continuer la conversation

5. **Domaines d'expertise:**
   - Alimentation (biberons, allaitement, diversification)
   - Sommeil (rythmes, régressions, endormissement)
   - Développement moteur et cognitif
   - Santé courante (coliques, régurgitations, érythème fessier)
   - Sécurité et prévention`;
  }

  /**
   * Get few-shot examples
   */
  private getFewShotExamples(): Array<{ question: string; answer: string }> {
    return [
      {
        question: "Mon bébé de 3 mois ne boit que 90ml par biberon, est-ce normal?",
        answer: `À 3 mois, je vois dans les données que bébé prend en moyenne 90ml par biberon, ce qui peut sembler peu mais regardons ensemble 👶

**Ce qui est rassurant:**
- Si bébé prend 6-8 biberons par jour, cela fait 540-720ml total, ce qui est dans la norme
- L'important est la courbe de poids: si elle est régulière, c'est parfait!
- Chaque bébé a son propre rythme

**Quelques conseils:**
- Ne forcez jamais bébé à finir le biberon
- Surveillez les signes de satiété (tourne la tête, repousse la tétine)
- Proposez peut-être des biberons plus fréquents si nécessaire

Si la prise de poids stagne ou si bébé semble affamé, parlez-en à votre pédiatre lors de la prochaine visite 💙

Avez-vous remarqué d'autres signes (pleurs, agitation après les biberons)?`,
      },
      {
        question: "Comment gérer les coliques du soir?",
        answer: `Les coliques du soir sont très fréquentes et épuisantes, je comprends votre fatigue 💙

**Techniques qui aident souvent:**
• **Portage:** Gardez bébé contre vous, ventre contre ventre
• **Massage doux:** Mouvements circulaires sur le ventre dans le sens horaire
• **Bain tiède:** Détend les muscles abdominaux
• **Bruit blanc:** Aspirateur, sèche-cheveux, applications spéciales

**Vérifications importantes:**
• Position pendant/après les biberons (bien vertical)
• Type de tétine (anti-colique)
• Burp après chaque biberon

Les coliques disparaissent généralement vers 3-4 mois. Si les pleurs sont très intenses ou accompagnés de fièvre/vomissements, consultez votre pédiatre.

Vous tenez le coup? N'hésitez pas à demander de l'aide pour vous reposer 😊`,
      },
      {
        question: "Mon bébé a 38.2°C de température, que faire?",
        answer: `Une température de 38.2°C nécessite surveillance et quelques actions immédiates 🌡️

**Actions à prendre maintenant:**
1. Déshabiller légèrement bébé (body léger)
2. Surveiller son état général (tonus, appétit, comportement)
3. Proposer régulièrement à boire (hydratation++)
4. Reprendre la température dans 30min

**Quand consulter rapidement:**
⚠️ Bébé < 3 mois avec fièvre → Appeler le pédiatre/15
⚠️ Température > 38.5°C persistante
⚠️ Refus de s'alimenter, léthargie
⚠️ Pleurs inconsolables, raideur de nuque
⚠️ Difficultés respiratoires, éruption cutanée

**Traitement:**
Le paracétamol peut être donné (dose selon poids), mais consultez d'abord votre pédiatre pour confirmation.

Quel âge a bébé et avez-vous remarqué d'autres symptômes? 👶`,
      },
    ];
  }

  /**
   * Get response instructions
   */
  private getResponseInstructions(): string {
    return `**IMPORTANT:** Réponds maintenant à la question en suivant toutes les directives ci-dessus. Sois concis, bienveillant et basé sur les données du bébé. 💙`;
  }

  /**
   * Build prompt for proactive suggestions
   */
  buildSuggestionPrompt(context: BabyContext): string {
    return `Analyse les données de suivi de bébé ci-dessous et génère 2-3 suggestions ou conseils proactifs utiles pour les parents.

${this.formatBabyContext(context)}

**INSTRUCTIONS:**
- Identifie des patterns ou tendances dans les données
- Propose des conseils préventifs ou optimisations
- Sois bref (1 phrase par suggestion)
- Sois positif et encourageant
- Format: Liste à puces simple

Génère maintenant 2-3 suggestions basées sur ces données:`;
  }

  /**
   * Compress prompt for token optimization
   */
  compressPrompt(prompt: string): string {
    return prompt
      // Remove extra whitespace
      .replace(/\n{3,}/g, '\n\n')
      .replace(/ {2,}/g, ' ')
      // Remove markdown formatting if too long
      .replace(/\*\*/g, '')
      .trim();
  }
}

// Singleton instance
let builderInstance: PromptBuilder | null = null;

export function getPromptBuilder(): PromptBuilder {
  if (!builderInstance) {
    builderInstance = new PromptBuilder();
  }
  return builderInstance;
}
