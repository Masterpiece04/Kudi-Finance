import { ConversationResponse, Transaction, Insight, WeeklySummary } from '@/types/financial';

export class ConversationAgent {
  generateConfirmation(transaction: Transaction): ConversationResponse {
    const formattedAmount = this.formatCurrency(transaction.amount);
    const emoji = transaction.type === 'expense' ? '💸' : '💰';
    
    return {
      type: 'confirmation',
      message: `${emoji} ${formattedAmount} → ${transaction.category}`
    };
  }

  generateClarification(missingFields: string[]): ConversationResponse {
    if (missingFields.includes('amount')) {
      return {
        type: 'clarification',
        message: 'How much was this?'
      };
    }
    
    if (missingFields.includes('category')) {
      return {
        type: 'clarification',
        message: 'What was this for?'
      };
    }

    return {
      type: 'clarification',
      message: 'Can you provide more details?'
    };
  }

  generateInsight(insight: Insight): ConversationResponse {
    return {
      type: 'insight',
      message: insight.message
    };
  }

  generateSuggestion(message: string): ConversationResponse {
    return {
      type: 'suggestion',
      message
    };
  }

  generateOnboarding(): ConversationResponse {
    return {
      type: 'onboarding',
      message: 'Hi! I\'m your financial companion. Just tell me what you spend or earn naturally, like "I spent 5k on food" or "Salary came in 120k". What\'s your goal - save, track spending, or reduce expenses?'
    };
  }

  generateWeeklySummary(summary: WeeklySummary): ConversationResponse {
    const totalFormatted = this.formatCurrency(summary.totalSpent);
    const highestFormatted = this.formatCurrency(summary.highestCategory.amount);
    const changeText = summary.weekOverWeekChange.percentage > 0 
      ? `That's ${summary.weekOverWeekChange.percentage}% higher than last week.`
      : `That's ${Math.abs(summary.weekOverWeekChange.percentage)}% lower than last week.`;

    return {
      type: 'weekly_summary',
      message: `You spent ${totalFormatted} this week.\n${summary.highestCategory.name} was your highest category at ${highestFormatted}.\n${changeText}`
    };
  }

  private formatCurrency(amount: number): string {
    return `₦${amount.toLocaleString()}`;
  }

  generateCorrectionConfirmation(original: Transaction, corrected: Transaction): ConversationResponse {
    return {
      type: 'confirmation',
      message: `✅ Updated: ${this.formatCurrency(original.amount)} → ${this.formatCurrency(corrected.amount)} (${corrected.category})`
    };
  }
}
