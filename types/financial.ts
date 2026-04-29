// Core financial types for the AI assistant

export interface InterpretedInput {
  intent: "log_expense" | "log_income" | "correction" | "unknown";
  amount: number | null;
  currency: "NGN";
  category_hint: "food" | "transport" | "rent" | "salary" | "utilities" | "entertainment" | "other" | null;
  description: string;
  confidence: number;
  needs_clarification: boolean;
  missing_fields: ("amount" | "category")[];
}

export interface Transaction {
  type: "expense" | "income";
  amount: number;
  category: "Food" | "Transport" | "Rent" | "Utilities" | "Entertainment" | "Income" | "Other";
  subcategory: string;
  merchant: string | null;
  timestamp: string; // ISO 8601
  notes: string | null;
  confidence: number;
}

export interface Insight {
  insight_type: "overspending" | "trend" | "opportunity" | "anomaly";
  message: string;
  supporting_data: Record<string, any>;
  confidence: number;
  actionable: boolean;
}

export interface ConversationResponse {
  type: "confirmation" | "clarification" | "insight" | "suggestion" | "onboarding" | "weekly_summary";
  message: string;
  data?: any;
}

export interface UserMemory {
  merchantCategoryMap: Record<string, string>;
  spendingPatterns: Record<string, any>;
  repeatedBehaviors: string[];
  lastWeeklyReview: string | null;
  goal: "save" | "track" | "reduce_spending" | null;
}

export interface WeeklySummary {
  totalSpent: number;
  highestCategory: {
    name: string;
    amount: number;
  };
  weekOverWeekChange: {
    percentage: number;
    amount: number;
  };
  insights: Insight[];
}
