// ============================================================
// TRANSACTION AGENT — converts interpreted data into records
// ============================================================

import { InterpretedInput } from "./interpreter-agent";

export type TransactionType = "expense" | "income";
export type Category = "Food" | "Transport" | "Rent" | "Utilities" | "Entertainment" | "Income" | "Other";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category;
  subcategory: string;
  merchant: string | null;
  timestamp: string;
  notes: string | null;
  confidence: number;
}

const CATEGORY_HINT_MAP: Record<string, Category> = {
  food: "Food",
  transport: "Transport",
  rent: "Rent",
  salary: "Income",
  utilities: "Utilities",
  entertainment: "Entertainment",
  other: "Other",
};

const MERCHANT_PATTERNS: Record<string, string> = {
  uber: "Uber",
  bolt: "Bolt",
  netflix: "Netflix",
  spotify: "Spotify",
  shoprite: "Shoprite",
  dominos: "Domino's",
};

function extractMerchant(description: string): string | null {
  const lower = description.toLowerCase();
  for (const [key, merchant] of Object.entries(MERCHANT_PATTERNS)) {
    if (lower.includes(key)) return merchant;
  }
  return null;
}

function resolveCategory(hint: string | null, type: TransactionType): Category {
  if (type === "income") return "Income";
  if (hint && CATEGORY_HINT_MAP[hint]) return CATEGORY_HINT_MAP[hint];
  return "Other";
}

export function runTransactionAgent(interpreted: InterpretedInput): Transaction | null {
  if (interpreted.amount === null || interpreted.amount <= 0) return null;
  if (interpreted.intent === "unknown" || interpreted.intent === "query_summary") return null;

  const type: TransactionType = interpreted.intent === "log_income" ? "income" : "expense";
  const category = resolveCategory(interpreted.category_hint, type);
  const merchant = extractMerchant(interpreted.description);

  return {
    id: `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    amount: interpreted.amount,
    category,
    subcategory: interpreted.category_hint ?? "general",
    merchant,
    timestamp: new Date().toISOString(),
    notes: interpreted.description,
    confidence: interpreted.confidence,
  };
}
