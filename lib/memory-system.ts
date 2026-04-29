import { UserMemory, Transaction } from '@/types/financial';
import { StorageService } from './storage-service';

export class MemorySystem {
  private storageService: StorageService;

  constructor() {
    this.storageService = new StorageService();
  }

  async getUserMemory(userId: string): Promise<UserMemory> {
    const stored = await this.storageService.getUserMemory(userId);
    
    if (!stored) {
      const defaultMemory: UserMemory = {
        merchantCategoryMap: {},
        spendingPatterns: {},
        repeatedBehaviors: [],
        lastWeeklyReview: null,
        goal: null
      };
      await this.storageService.saveUserMemory(userId, defaultMemory);
      return defaultMemory;
    }

    return stored;
  }

  async learnFromTransaction(transaction: Transaction, userId: string): Promise<void> {
    const memory = await this.getUserMemory(userId);

    // Learn merchant to category mapping
    if (transaction.merchant && transaction.category !== 'Other') {
      memory.merchantCategoryMap[transaction.merchant.toLowerCase()] = transaction.category;
    }

    // Learn spending patterns
    const dayOfWeek = new Date(transaction.timestamp).getDay();
    const category = transaction.category;
    
    if (!memory.spendingPatterns[category]) {
      memory.spendingPatterns[category] = {
        averageAmount: transaction.amount,
        frequency: 1,
        commonDays: [dayOfWeek],
        lastTransaction: transaction.timestamp
      };
    } else {
      const pattern = memory.spendingPatterns[category];
      pattern.averageAmount = (pattern.averageAmount * pattern.frequency + transaction.amount) / (pattern.frequency + 1);
      pattern.frequency += 1;
      
      if (!pattern.commonDays.includes(dayOfWeek)) {
        pattern.commonDays.push(dayOfWeek);
      }
      
      pattern.lastTransaction = transaction.timestamp;
    }

    // Detect repeated behaviors
    await this.detectRepeatedBehaviors(memory, userId);

    await this.storageService.saveUserMemory(userId, memory);
  }

  async setUserGoal(userId: string, goal: 'save' | 'track' | 'reduce_spending'): Promise<void> {
    const memory = await this.getUserMemory(userId);
    memory.goal = goal;
    await this.storageService.saveUserMemory(userId, memory);
  }

  async updateLastWeeklyReview(userId: string): Promise<void> {
    const memory = await this.getUserMemory(userId);
    memory.lastWeeklyReview = new Date().toISOString();
    await this.storageService.saveUserMemory(userId, memory);
  }

  getCategoryForMerchant(merchant: string, userId: string): string | null {
    // This would be called by other agents to use learned mappings
    return null; // Implement async version if needed
  }

  private async detectRepeatedBehaviors(memory: UserMemory, userId: string): Promise<void> {
    // Get recent transactions to detect patterns
    const recentTransactions = await this.storageService.getRecentTransactions(userId, 30);
    
    // Look for frequent merchants
    const merchantFrequency: Record<string, number> = {};
    for (const transaction of recentTransactions) {
      if (transaction.merchant) {
        merchantFrequency[transaction.merchant] = (merchantFrequency[transaction.merchant] || 0) + 1;
      }
    }

    // Add frequent merchants to repeated behaviors
    for (const [merchant, frequency] of Object.entries(merchantFrequency)) {
      if (frequency >= 3 && !memory.repeatedBehaviors.includes(merchant)) {
        memory.repeatedBehaviors.push(merchant);
      }
    }

    // Remove old behaviors that are no longer frequent
    memory.repeatedBehaviors = memory.repeatedBehaviors.filter(
      behavior => merchantFrequency[behavior] >= 2
    );
  }

  async getSpendingPrediction(category: string, userId: string): Promise<number | null> {
    const memory = await this.getUserMemory(userId);
    const pattern = memory.spendingPatterns[category];
    
    if (!pattern || pattern.frequency < 3) {
      return null;
    }

    return pattern.averageAmount;
  }

  async getCommonSpendingDays(category: string, userId: string): Promise<number[]> {
    const memory = await this.getUserMemory(userId);
    const pattern = memory.spendingPatterns[category];
    
    return pattern?.commonDays || [];
  }
}
