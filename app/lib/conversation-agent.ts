// ============================================================
// CONVERSATION AGENT — generates natural user-facing responses
// ============================================================

import { InterpretedInput } from "./interpreter-agent";
import { Transaction } from "./transaction-agent";

const CATEGORY_EMOJI: Record<string, string> = {
  Food: "🍽️", Transport: "🚗", Rent: "🏠", Utilities: "💡",
  Entertainment: "🎮", Income: "💰", Other: "📦",
};

function formatAmount(n: number): string {
  return "₦" + n.toLocaleString("en-NG");
}

export type ConversationResponse = {
  message: string;
  clarification_needed: boolean;
  clarification_field: string | null;
};

export function runConversationAgent(
  interpreted: InterpretedInput,
  transaction: Transaction | null,
  transactions: Transaction[]
): ConversationResponse {
  // Clarification needed
  if (interpreted.needs_clarification && interpreted.missing_fields.includes("amount")) {
    return {
      message: "Got it! How much did you spend?",
      clarification_needed: true,
      clarification_field: "amount",
    };
  }

  // Summary / query intent
  if (interpreted.intent === "query_summary") {
    return buildSummaryResponse(transactions);
  }

  // Unknown with no data
  if (!transaction && interpreted.intent === "unknown") {
    return {
      message: "I'm not sure what you mean. Try something like \"spent 5k on food\" or \"Uber 3200\".",
      clarification_needed: false,
      clarification_field: null,
    };
  }

  if (!transaction) {
    return {
      message: "I couldn't log that — I need an amount. How much was it?",
      clarification_needed: true,
      clarification_field: "amount",
    };
  }

  // Log confirmation
  const emoji = CATEGORY_EMOJI[transaction.category] ?? "📦";
  const amount = formatAmount(transaction.amount);
  const verb = transaction.type === "income" ? "Logged income" : "Got it 👍";

  // Add insight if available
  const insight = buildQuickInsight(transaction, transactions);
  const base = `${verb} ${amount} → ${transaction.category} ${emoji}`;

  return {
    message: insight ? `${base}\n${insight}` : base,
    clarification_needed: false,
    clarification_field: null,
  };
}

function buildSummaryResponse(transactions: Transaction[]): ConversationResponse {
  const expenses = transactions.filter((t) => t.type === "expense");
  if (expenses.length === 0) {
    return {
      message: "No expenses logged yet. Start by telling me what you spent — like \"5k on food\".",
      clarification_needed: false,
      clarification_field: null,
    };
  }

  const total = expenses.reduce((s, t) => s + t.amount, 0);

  // Category totals
  const byCategory: Record<string, number> = {};
  for (const t of expenses) {
    byCategory[t.category] = (byCategory[t.category] ?? 0) + t.amount;
  }
  const topCat = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  const emoji = CATEGORY_EMOJI[topCat[0]] ?? "📦";

  return {
    message: `You've spent ${formatAmount(total)} total.\n${topCat[0]} is your top category at ${formatAmount(topCat[1])} ${emoji}`,
    clarification_needed: false,
    clarification_field: null,
  };
}

function buildQuickInsight(current: Transaction, all: Transaction[]): string | null {
  if (current.type === "income") return null;
  const sameCategory = all.filter(
    (t) => t.type === "expense" && t.category === current.category && t.id !== current.id
  );
  if (sameCategory.length < 2) return null;

  const total = sameCategory.reduce((s, t) => s + t.amount, 0) + current.amount;
  if (total > 50000) {
    return `You've spent ${formatAmount(total)} on ${current.category} so far.`;
  }
  return null;
}
