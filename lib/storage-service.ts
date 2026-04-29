import { Transaction, UserMemory } from '@/types/financial';

// Simple in-memory storage for development
// In production, this would be replaced with a proper database
class InMemoryStorage {
  private transactions: Record<string, Transaction[]> = {};
  private userMemories: Record<string, UserMemory> = {};

  getTransactions(userId: string): Transaction[] {
    return this.transactions[userId] || [];
  }

  saveTransaction(userId: string, transaction: Transaction): void {
    if (!this.transactions[userId]) {
      this.transactions[userId] = [];
    }
    this.transactions[userId].push(transaction);
  }

  getUserMemory(userId: string): UserMemory | null {
    return this.userMemories[userId] || null;
  }

  saveUserMemory(userId: string, memory: UserMemory): void {
    this.userMemories[userId] = memory;
  }

  getTransactionsByDateRange(userId: string, startDate: Date, endDate: Date): Transaction[] {
    const transactions = this.getTransactions(userId);
    return transactions.filter(t => {
      const transactionDate = new Date(t.timestamp);
      return transactionDate >= startDate && transactionDate <= endDate;
    });
  }
}

export class StorageService {
  private storage = new InMemoryStorage();

  async saveTransaction(transaction: Transaction, userId: string): Promise<void> {
    this.storage.saveTransaction(userId, transaction);
  }

  async getTransactions(userId: string): Promise<Transaction[]> {
    return this.storage.getTransactions(userId);
  }

  async getWeeklyTransactions(userId: string): Promise<Transaction[]> {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return this.storage.getTransactionsByDateRange(userId, startOfWeek, endOfWeek);
  }

  async getLastWeekTransactions(userId: string): Promise<Transaction[]> {
    const now = new Date();
    const startOfLastWeek = new Date(now);
    startOfLastWeek.setDate(now.getDate() - now.getDay() - 7);
    startOfLastWeek.setHours(0, 0, 0, 0);

    const endOfLastWeek = new Date(startOfLastWeek);
    endOfLastWeek.setDate(startOfLastWeek.getDate() + 6);
    endOfLastWeek.setHours(23, 59, 59, 999);

    return this.storage.getTransactionsByDateRange(userId, startOfLastWeek, endOfLastWeek);
  }

  async getRecentTransactions(userId: string, days: number): Promise<Transaction[]> {
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(now.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    return this.storage.getTransactionsByDateRange(userId, startDate, now);
  }

  async getTransactionsByCategory(userId: string, category: string): Promise<Transaction[]> {
    const transactions = await this.getTransactions(userId);
    return transactions.filter(t => t.category === category);
  }

  async getUserMemory(userId: string): Promise<UserMemory | null> {
    return this.storage.getUserMemory(userId);
  }

  async saveUserMemory(userId: string, memory: UserMemory): Promise<void> {
    this.storage.saveUserMemory(userId, memory);
  }

  async deleteTransaction(userId: string, transactionId: string): Promise<boolean> {
    const transactions = this.storage.getTransactions(userId);
    const index = transactions.findIndex(t => t.timestamp === transactionId);
    
    if (index !== -1) {
      transactions.splice(index, 1);
      return true;
    }
    
    return false;
  }

  async updateTransaction(userId: string, transactionId: string, updates: Partial<Transaction>): Promise<boolean> {
    const transactions = this.storage.getTransactions(userId);
    const transaction = transactions.find(t => t.timestamp === transactionId);
    
    if (transaction) {
      Object.assign(transaction, updates);
      return true;
    }
    
    return false;
  }

  async getMonthlyTransactions(userId: string, year: number, month: number): Promise<Transaction[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    return this.storage.getTransactionsByDateRange(userId, startDate, endDate);
  }

  async getSpendingByCategory(userId: string, startDate?: Date, endDate?: Date): Promise<Record<string, number>> {
    let transactions: Transaction[];
    
    if (startDate && endDate) {
      transactions = this.storage.getTransactionsByDateRange(userId, startDate, endDate);
    } else {
      transactions = await this.getTransactions(userId);
    }

    const spending: Record<string, number> = {};
    
    for (const transaction of transactions) {
      if (transaction.type === 'expense') {
        spending[transaction.category] = (spending[transaction.category] || 0) + transaction.amount;
      }
    }
    
    return spending;
  }
}
