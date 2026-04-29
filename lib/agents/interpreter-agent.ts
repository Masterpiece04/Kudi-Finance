import { InterpretedInput } from '@/types/financial';

export class InterpreterAgent {
  private categoryKeywords = {
    food: ['food', 'eat', 'restaurant', 'groceries', 'lunch', 'dinner', 'breakfast', 'snack', 'cooking'],
    transport: ['uber', 'taxi', 'bus', 'train', 'car', 'fuel', 'gas', 'transport', 'travel', 'commute'],
    rent: ['rent', 'housing', 'apartment', 'house', 'accommodation'],
    salary: ['salary', 'income', 'pay', 'wage', 'earnings', 'salary came in'],
    utilities: ['electricity', 'water', 'internet', 'phone', 'bill', 'utilities'],
    entertainment: ['movie', 'netflix', 'spotify', 'game', 'fun', 'entertainment', 'cinema']
  };

  private amountPatterns = [
    /(\d+(?:\.\d+)?)\s*k/i,  // "5k", "3.5k"
    /(\d+(?:,\d+)*)/i,       // "1,200", "5000"
    /₦?\s*(\d+(?:\.\d+)?)/i  // "₦5000", "5000"
  ];

  interpret(input: string): InterpretedInput {
    const normalizedInput = input.toLowerCase().trim();
    
    // Determine intent
    const intent = this.detectIntent(normalizedInput);
    
    // Extract amount
    const amount = this.extractAmount(normalizedInput);
    
    // Detect category
    const categoryHint = this.detectCategory(normalizedInput);
    
    // Calculate confidence
    const confidence = this.calculateConfidence(amount, categoryHint, intent);
    
    // Determine if clarification is needed
    const needsClarification = this.needsClarification(amount, categoryHint, confidence);
    const missingFields = this.getMissingFields(amount, categoryHint);

    return {
      intent,
      amount,
      currency: "NGN",
      category_hint: categoryHint,
      description: input,
      confidence,
      needs_clarification: needsClarification,
      missing_fields: missingFields
    };
  }

  private detectIntent(input: string): InterpretedInput['intent'] {
    if (input.includes('spent') || input.includes('paid') || input.includes('bought')) {
      return 'log_expense';
    }
    if (input.includes('salary') || input.includes('income') || input.includes('earned') || input.includes('came in')) {
      return 'log_income';
    }
    if (input.includes('wrong') || input.includes('correct') || input.includes('fix')) {
      return 'correction';
    }
    
    // Default to expense for most cases
    if (this.extractAmount(input) !== null) {
      return 'log_expense';
    }
    
    return 'unknown';
  }

  private extractAmount(input: string): number | null {
    for (const pattern of this.amountPatterns) {
      const match = input.match(pattern);
      if (match) {
        let amount = parseFloat(match[1].replace(',', ''));
        
        // Handle 'k' notation (thousands)
        if (input.includes('k') && amount < 1000) {
          amount *= 1000;
        }
        
        return amount;
      }
    }
    return null;
  }

  private detectCategory(input: string): InterpretedInput['category_hint'] {
    for (const [category, keywords] of Object.entries(this.categoryKeywords)) {
      for (const keyword of keywords) {
        if (input.includes(keyword)) {
          return category as InterpretedInput['category_hint'];
        }
      }
    }
    return null;
  }

  private calculateConfidence(
    amount: number | null, 
    categoryHint: InterpretedInput['category_hint'],
    intent: InterpretedInput['intent']
  ): number {
    let confidence = 0.5;
    
    if (amount !== null) confidence += 0.3;
    if (categoryHint !== null) confidence += 0.2;
    if (intent !== 'unknown') confidence += 0.2;
    
    return Math.min(confidence, 1.0);
  }

  private needsClarification(
    amount: number | null,
    categoryHint: InterpretedInput['category_hint'],
    confidence: number
  ): boolean {
    return amount === null || categoryHint === null || confidence < 0.7;
  }

  private getMissingFields(
    amount: number | null,
    categoryHint: InterpretedInput['category_hint']
  ): InterpretedInput['missing_fields'] {
    const missing: InterpretedInput['missing_fields'] = [];
    if (amount === null) missing.push('amount');
    if (categoryHint === null) missing.push('category');
    return missing;
  }
}
