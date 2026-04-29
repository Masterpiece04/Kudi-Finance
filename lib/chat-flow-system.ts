import { InterpretedInput, Transaction, ConversationResponse, WeeklySummary, UserMemory } from '@/types/financial';
import { InterpreterAgent } from './agents/interpreter-agent';
import { TransactionAgent } from './agents/transaction-agent';
import { ConversationAgent } from './agents/conversation-agent';
import { InsightAgent } from './agents/insight-agent';
import { MemorySystem } from './memory-system';
import { StorageService } from './storage-service';

export class ChatFlowSystem {
  private interpreterAgent: InterpreterAgent;
  private transactionAgent: TransactionAgent;
  private conversationAgent: ConversationAgent;
  private insightAgent: InsightAgent;
  private memorySystem: MemorySystem;
  private storageService: StorageService;

  constructor() {
    this.interpreterAgent = new InterpreterAgent();
    this.transactionAgent = new TransactionAgent();
    this.conversationAgent = new ConversationAgent();
    this.insightAgent = new InsightAgent();
    this.memorySystem = new MemorySystem();
    this.storageService = new StorageService();
  }

  async processUserInput(input: string, userId: string): Promise<ConversationResponse> {
    // Check if user needs onboarding
    const userMemory = await this.memorySystem.getUserMemory(userId);
    if (!userMemory.goal) {
      return this.conversationAgent.generateOnboarding();
    }

    // Interpret the user input
    const interpretedInput = this.interpreterAgent.interpret(input);

    // Handle different intents
    switch (interpretedInput.intent) {
      case 'log_expense':
      case 'log_income':
        return this.handleLogging(interpretedInput, userId);
      
      case 'correction':
        return this.handleCorrection(input, userId);
      
      case 'unknown':
        return this.handleUnknownInput(input, userId);
      
      default:
        return this.conversationAgent.generateClarification(['amount', 'category']);
    }
  }

  private async handleLogging(interpretedInput: InterpretedInput, userId: string): Promise<ConversationResponse> {
    // Check if clarification is needed
    if (interpretedInput.needs_clarification) {
      return this.conversationAgent.generateClarification(interpretedInput.missing_fields);
    }

    // Create transaction
    const transaction = this.transactionAgent.createTransaction(interpretedInput);
    if (!transaction) {
      return this.conversationAgent.generateClarification(['amount']);
    }

    // Learn from this transaction
    await this.memorySystem.learnFromTransaction(transaction, userId);

    // Save transaction
    await this.storageService.saveTransaction(transaction, userId);

    // Generate confirmation
    const response = this.conversationAgent.generateConfirmation(transaction);

    // Check if we should provide insights
    const insights = await this.checkForInsights(userId);
    if (insights.length > 0 && Math.random() < 0.3) { // 30% chance to show insight
      const insight = insights[0];
      return this.conversationAgent.generateInsight(insight);
    }

    return response;
  }

  private async handleCorrection(input: string, userId: string): Promise<ConversationResponse> {
    // For now, return a simple confirmation
    // In a real implementation, this would parse the correction and update the transaction
    return {
      type: 'confirmation',
      message: '✅ Transaction corrected'
    };
  }

  private async handleUnknownInput(input: string, userId: string): Promise<ConversationResponse> {
    // Try to extract any amount or category information
    const interpretedInput = this.interpreterAgent.interpret(input);
    
    if (interpretedInput.amount !== null || interpretedInput.category_hint !== null) {
      return this.handleLogging(interpretedInput, userId);
    }

    return {
      type: 'clarification',
      message: 'Could you tell me more about this transaction?'
    };
  }

  async setGoal(userId: string, goal: 'save' | 'track' | 'reduce_spending'): Promise<ConversationResponse> {
    await this.memorySystem.setUserGoal(userId, goal);
    
    const goalMessages = {
      save: 'Great! I\'ll help you save money by tracking your spending and finding opportunities.',
      track: 'Perfect! I\'ll help you keep track of your finances without the hassle.',
      reduce_spending: 'Good choice! I\'ll help you identify areas where you can cut back.'
    };

    return {
      type: 'confirmation',
      message: goalMessages[goal]
    };
  }

  async generateWeeklySummary(userId: string): Promise<ConversationResponse> {
    const transactions = await this.storageService.getWeeklyTransactions(userId);
    const lastWeekTransactions = await this.storageService.getLastWeekTransactions(userId);
    
    if (transactions.length === 0) {
      return {
        type: 'weekly_summary',
        message: 'No transactions recorded this week. Start logging your expenses to see your summary!'
      };
    }

    const summary = this.calculateWeeklySummary(transactions, lastWeekTransactions);
    const response = this.conversationAgent.generateWeeklySummary(summary);

    // Update last weekly review date
    await this.memorySystem.updateLastWeeklyReview(userId);

    return response;
  }

  private async checkForInsights(userId: string): Promise<any[]> {
    const transactions = await this.storageService.getWeeklyTransactions(userId);
    const historicalTransactions = await this.storageService.getLastWeekTransactions(userId);
    
    return this.insightAgent.generateInsights(transactions, historicalTransactions);
  }

  private calculateWeeklySummary(
    currentTransactions: Transaction[], 
    lastWeekTransactions: Transaction[]
  ): WeeklySummary {
    const totalSpent = currentTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const categorySpending: Record<string, number> = {};
    for (const transaction of currentTransactions) {
      if (transaction.type === 'expense') {
        categorySpending[transaction.category] = (categorySpending[transaction.category] || 0) + transaction.amount;
      }
    }

    const highestCategory = Object.entries(categorySpending)
      .sort(([, a], [, b]) => b - a)[0] || ['Other', 0];

    const lastWeekTotal = lastWeekTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const weekOverWeekChange = lastWeekTotal > 0 ? {
      percentage: Math.round(((totalSpent - lastWeekTotal) / lastWeekTotal) * 100),
      amount: totalSpent - lastWeekTotal
    } : { percentage: 0, amount: 0 };

    return {
      totalSpent,
      highestCategory: {
        name: highestCategory[0],
        amount: highestCategory[1]
      },
      weekOverWeekChange,
      insights: []
    };
  }

  async shouldPromptWeeklyReview(userId: string): Promise<boolean> {
    const userMemory = await this.memorySystem.getUserMemory(userId);
    const lastReview = userMemory.lastWeeklyReview;
    
    if (!lastReview) return true;
    
    const daysSinceLastReview = Math.floor(
      (Date.now() - new Date(lastReview).getTime()) / (1000 * 60 * 60 * 24)
    );
    
    return daysSinceLastReview >= 7;
  }
}
