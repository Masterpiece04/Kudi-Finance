import { InterpretedInput, Transaction } from '@/types/financial';

export class TransactionAgent {
  private categoryMapping = {
    food: 'Food',
    transport: 'Transport', 
    rent: 'Rent',
    salary: 'Income',
    utilities: 'Utilities',
    entertainment: 'Entertainment',
    other: 'Other'
  };

  createTransaction(interpretedInput: InterpretedInput): Transaction | null {
    // Don't proceed if amount is missing
    if (interpretedInput.amount === null) {
      return null;
    }

    const type = interpretedInput.intent === 'log_income' ? 'income' : 'expense';
    const category = this.mapCategory(interpretedInput.category_hint);
    const merchant = this.extractMerchant(interpretedInput.description);
    const subcategory = this.determineSubcategory(interpretedInput.description, interpretedInput.category_hint);

    return {
      type,
      amount: interpretedInput.amount,
      category,
      subcategory,
      merchant,
      timestamp: new Date().toISOString(),
      notes: interpretedInput.description,
      confidence: interpretedInput.confidence
    };
  }

  private mapCategory(categoryHint: InterpretedInput['category_hint']): Transaction['category'] {
    if (categoryHint && this.categoryMapping[categoryHint]) {
      return this.categoryMapping[categoryHint] as Transaction['category'];
    }
    return 'Other';
  }

  private extractMerchant(description: string): string | null {
    // Common merchant names to extract
    const merchants = [
      'uber', 'bolt', 'taxify', 'netflix', 'spotify', 'showmax',
      'shoprite', 'pick n pay', 'checkers', 'woolworths',
      'kfc', 'mcdonalds', 'debonairs', 'roman\'s pizza'
    ];

    const lowerDesc = description.toLowerCase();
    for (const merchant of merchants) {
      if (lowerDesc.includes(merchant)) {
        return merchant.charAt(0).toUpperCase() + merchant.slice(1);
      }
    }

    return null;
  }

  private determineSubcategory(description: string, categoryHint: InterpretedInput['category_hint']): string {
    const lowerDesc = description.toLowerCase();

    // Food subcategories
    if (categoryHint === 'food') {
      if (lowerDesc.includes('restaurant') || lowerDesc.includes('eat out')) return 'Restaurant';
      if (lowerDesc.includes('groceries') || lowerDesc.includes('supermarket')) return 'Groceries';
      if (lowerDesc.includes('delivery') || lowerDesc.includes('takeaway')) return 'Takeaway';
      return 'Other Food';
    }

    // Transport subcategories
    if (categoryHint === 'transport') {
      if (lowerDesc.includes('uber') || lowerDesc.includes('bolt') || lowerDesc.includes('taxi')) return 'Ride-hailing';
      if (lowerDesc.includes('fuel') || lowerDesc.includes('gas') || lowerDesc.includes('petrol')) return 'Fuel';
      if (lowerDesc.includes('bus') || lowerDesc.includes('train')) return 'Public Transport';
      return 'Other Transport';
    }

    // Utilities subcategories
    if (categoryHint === 'utilities') {
      if (lowerDesc.includes('electricity') || lowerDesc.includes('power')) return 'Electricity';
      if (lowerDesc.includes('water')) return 'Water';
      if (lowerDesc.includes('internet') || lowerDesc.includes('data')) return 'Internet';
      if (lowerDesc.includes('phone') || lowerDesc.includes('airtime')) return 'Phone';
      return 'Other Utilities';
    }

    // Entertainment subcategories
    if (categoryHint === 'entertainment') {
      if (lowerDesc.includes('movie') || lowerDesc.includes('cinema')) return 'Movies';
      if (lowerDesc.includes('streaming') || lowerDesc.includes('netflix') || lowerDesc.includes('spotify')) return 'Streaming';
      if (lowerDesc.includes('game') || lowerDesc.includes('gaming')) return 'Gaming';
      return 'Other Entertainment';
    }

    return 'General';
  }
}
