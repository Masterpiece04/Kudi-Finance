// ============================================================
// INTERPRETER AGENT — extracts structured intent from raw input
// ============================================================

export type Intent = "log_expense" | "log_income" | "correction" | "query_summary" | "unknown";
export type CategoryHint = "food" | "transport" | "rent" | "salary" | "utilities" | "entertainment" | "other" | null;

export interface InterpretedInput {
  intent: Intent;
  amount: number | null;
  currency: "NGN";
  category_hint: CategoryHint;
  description: string;
  confidence: number;
  needs_clarification: boolean;
  missing_fields: string[];
}

const AMOUNT_PATTERNS = [
  // "5k", "5K", "5,000", "5000", "₦5000"
  /[₦#]?\s*(\d[\d,]*(?:\.\d+)?)\s*k\b/i,
  /[₦#]?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:thousand|k)\b/i,
  /[₦#]?\s*(\d[\d,]*(?:\.\d+)?)(?:m|million)\b/i,
  /[₦#]?\s*(\d[\d,]*(?:\.\d+)?)/,
];

const CATEGORY_MAP: Record<string, CategoryHint> = {
  food: "food", eating: "food", lunch: "food", dinner: "food", breakfast: "food",
  restaurant: "food", groceries: "food", snack: "food", pizza: "food", shawarma: "food",
  suya: "food", rice: "food", bread: "food", market: "food", bukateria: "food",
  uber: "transport", bolt: "transport", taxi: "transport", transport: "transport",
  bus: "transport", okada: "transport", fuel: "transport", petrol: "transport", ride: "transport",
  rent: "rent", apartment: "rent", house: "rent", landlord: "rent",
  salary: "salary", pay: "salary", income: "salary", payment: "salary", stipend: "salary",
  electric: "utilities", nepa: "utilities", phcn: "utilities", water: "utilities",
  internet: "utilities", wifi: "utilities", data: "utilities", airtime: "utilities",
  netflix: "entertainment", cinema: "entertainment", movie: "entertainment",
  game: "entertainment", concert: "entertainment", spotify: "entertainment",
};

function extractAmount(text: string): number | null {
  // Try "5k" → 5000, "2.5m" → 2500000
  const millionMatch = text.match(/[₦#]?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:m|million)\b/i);
  if (millionMatch) return parseFloat(millionMatch[1].replace(/,/g, "")) * 1_000_000;

  const kMatch = text.match(/[₦#]?\s*(\d[\d,]*(?:\.\d+)?)\s*k\b/i);
  if (kMatch) return parseFloat(kMatch[1].replace(/,/g, "")) * 1_000;

  const plain = text.match(/[₦#]?\s*(\d[\d,]*(?:\.\d+)?)/);
  if (plain) {
    const val = parseFloat(plain[1].replace(/,/g, ""));
    return isNaN(val) ? null : val;
  }
  return null;
}

function extractCategory(text: string): CategoryHint {
  const lower = text.toLowerCase();
  for (const [keyword, cat] of Object.entries(CATEGORY_MAP)) {
    if (lower.includes(keyword)) return cat;
  }
  return null;
}

function detectIntent(text: string): Intent {
  const lower = text.toLowerCase();
  if (/summary|review|spent|total|how much|breakdown|overview|report|week|month/.test(lower)) return "query_summary";
  if (/salary|income|received|credited|got paid|earning|revenue/.test(lower)) return "log_income";
  if (/spent|paid|bought|charged|cost|expense|purchased|withdrew/.test(lower)) return "log_expense";
  // If there's a number + category hint without income keywords → likely expense
  if (extractAmount(text) !== null) return "log_expense";
  return "unknown";
}

export function runInterpreterAgent(userInput: string): InterpretedInput {
  const amount = extractAmount(userInput);
  const category_hint = extractCategory(userInput);
  const intent = detectIntent(userInput);

  const missing: string[] = [];
  if (intent === "log_expense" || intent === "log_income") {
    if (amount === null) missing.push("amount");
  }

  const confidence =
    amount !== null && category_hint !== null ? 0.92 :
    amount !== null ? 0.78 :
    category_hint !== null ? 0.55 : 0.3;

  return {
    intent,
    amount,
    currency: "NGN",
    category_hint,
    description: userInput.trim(),
    confidence,
    needs_clarification: missing.length > 0,
    missing_fields: missing,
  };
}
