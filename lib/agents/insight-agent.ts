import { Transaction, Insight } from '@/types/financial';

export class InsightAgent {
  generateInsights(transactions: Transaction[], historicalData: Transaction[] = []): Insight[] {
    const insights: Insight[] = [];
    
    // Only analyze if we have enough data
    if (transactions.length < 3) {
      return insights;
    }

    // Category spending analysis
    const categoryInsights = this.analyzeCategorySpending(transactions, historicalData);
    insights.push(...categoryInsights);

    // Trend analysis
    const trendInsights = this.analyzeSpendingTrends(transactions, historicalData);
    insights.push(...trendInsights);

    // Anomaly detection
    const anomalyInsights = this.detectAnomalies(transactions);
    insights.push(...anomalyInsights);

    // Opportunity detection
    const opportunityInsights = this.identifyOpportunities(transactions);
    insights.push(...opportunityInsights);

    return insights.filter(insight => insight.confidence >= 0.7);
  }

  private analyzeCategorySpending(currentTransactions: Transaction[], historicalTransactions: Transaction[]): Insight[] {
    const insights: Insight[] = [];
    
    // Calculate current week spending by category
    const currentSpending = this.calculateCategorySpending(currentTransactions);
    const historicalSpending = this.calculateCategorySpending(historicalTransactions);

    for (const [category, amount] of Object.entries(currentSpending)) {
      if (amount > 20000) { // High spending threshold
        insights.push({
          insight_type: 'overspending',
          message: `You've spent ₦${amount.toLocaleString()} on ${category} this week`,
          supporting_data: { category, amount },
          confidence: 0.8,
          actionable: true
        });
      }

      // Compare with historical data
      if (historicalSpending[category]) {
        const change = ((amount - historicalSpending[category]) / historicalSpending[category]) * 100;
        if (Math.abs(change) > 25) { // Significant change threshold
          const direction = change > 0 ? 'more' : 'less';
          insights.push({
            insight_type: 'trend',
            message: `You're spending ${Math.abs(Math.round(change))}% ${direction} on ${category} than usual`,
            supporting_data: { category, change: Math.round(change), currentAmount: amount },
            confidence: 0.75,
            actionable: true
          });
        }
      }
    }

    return insights;
  }

  private analyzeSpendingTrends(currentTransactions: Transaction[], historicalTransactions: Transaction[]): Insight[] {
    const insights: Insight[] = [];
    
    const currentTotal = currentTransactions.reduce((sum, t) => sum + t.amount, 0);
    const historicalTotal = historicalTransactions.reduce((sum, t) => sum + t.amount, 0);

    if (historicalTotal > 0) {
      const overallChange = ((currentTotal - historicalTotal) / historicalTotal) * 100;
      
      if (overallChange > 30) {
        insights.push({
          insight_type: 'overspending',
          message: `Your overall spending is ${Math.round(overallChange)}% higher than last week`,
          supporting_data: { currentTotal, historicalTotal, change: Math.round(overallChange) },
          confidence: 0.85,
          actionable: true
        });
      }
    }

    return insights;
  }

  private detectAnomalies(transactions: Transaction[]): Insight[] {
    const insights: Insight[] = [];
    
    // Look for unusually large transactions
    const amounts = transactions.map(t => t.amount);
    const average = amounts.reduce((sum, a) => sum + a, 0) / amounts.length;
    const threshold = average * 3; // 3x the average

    for (const transaction of transactions) {
      if (transaction.amount > threshold && transaction.type === 'expense') {
        insights.push({
          insight_type: 'anomaly',
          message: `Unusually large expense: ₦${transaction.amount.toLocaleString()} on ${transaction.category}`,
          supporting_data: { transaction, average, threshold },
          confidence: 0.9,
          actionable: false
        });
      }
    }

    return insights;
  }

  private identifyOpportunities(transactions: Transaction[]): Insight[] {
    const insights: Insight[] = [];
    
    // Calculate spending by category
    const categorySpending = this.calculateCategorySpending(transactions);
    
    // Look for high-frequency, low-cost categories that could be optimized
    const transportSpending = categorySpending['Transport'] || 0;
    const foodSpending = categorySpending['Food'] || 0;
    const entertainmentSpending = categorySpending['Entertainment'] || 0;

    if (transportSpending > 10000) {
      insights.push({
        insight_type: 'opportunity',
        message: `You could save ₦${Math.round(transportSpending * 0.2).toLocaleString()} weekly by using public transport more`,
        supporting_data: { category: 'Transport', currentSpending: transportSpending, potentialSavings: Math.round(transportSpending * 0.2) },
        confidence: 0.7,
        actionable: true
      });
    }

    if (foodSpending > 15000) {
      insights.push({
        insight_type: 'opportunity',
        message: `You could save ₦${Math.round(foodSpending * 0.25).toLocaleString()} weekly by reducing eating out`,
        supporting_data: { category: 'Food', currentSpending: foodSpending, potentialSavings: Math.round(foodSpending * 0.25) },
        confidence: 0.75,
        actionable: true
      });
    }

    if (entertainmentSpending > 8000) {
      insights.push({
        insight_type: 'opportunity',
        message: `Consider reviewing your subscriptions to save ₦${Math.round(entertainmentSpending * 0.3).toLocaleString()} monthly`,
        supporting_data: { category: 'Entertainment', currentSpending: entertainmentSpending, potentialSavings: Math.round(entertainmentSpending * 0.3) },
        confidence: 0.7,
        actionable: true
      });
    }

    return insights;
  }

  private calculateCategorySpending(transactions: Transaction[]): Record<string, number> {
    const spending: Record<string, number> = {};
    
    for (const transaction of transactions) {
      if (transaction.type === 'expense') {
        spending[transaction.category] = (spending[transaction.category] || 0) + transaction.amount;
      }
    }
    
    return spending;
  }
}
