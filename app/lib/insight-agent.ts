// ============================================================
// INSIGHT AGENT — analyzes spending and generates insights
// ============================================================

import { Transaction, Category } from "./transaction-agent";

export type InsightType = "overspending" | "trend" | "opportunity" | "anomaly";

export interface Insight {
  id: string;
  insight_type: InsightType;
  message: string;
  supporting_data: Record<string, unknown>;
  confidence: number;
  actionable: boolean;
  category?: Category;
}

function formatAmount(n: number): string {
  return "₦" + n.toLocaleString("en-NG");
}

export function runInsightAgent(transactions: Transaction[]): Insight[] {
  const expenses = transactions.filter((t) => t.type === "expense");
  if (expenses.length < 2) return [];

  const insights: Insight[] = [];
  const now = new Date();

  // Split into this week vs last week
  const msInWeek = 7 * 24 * 60 * 60 * 1000;
  const thisWeekStart = new Date(now.getTime() - msInWeek);
  const lastWeekStart = new Date(now.getTime() - 2 * msInWeek);

  const thisWeek = expenses.filter((t) => new Date(t.timestamp) >= thisWeekStart);
  const lastWeek = expenses.filter(
    (t) => new Date(t.timestamp) >= lastWeekStart && new Date(t.timestamp) < thisWeekStart
  );

  // Category totals
  const catTotals = (txns: Transaction[]) =>
    txns.reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] ?? 0) + t.amount;
      return acc;
    }, {});

  const thisWeekCats = catTotals(thisWeek);
  const lastWeekCats = catTotals(lastWeek);

  // 1. Overspending trend: category up >20% week-over-week
  for (const [cat, thisAmt] of Object.entries(thisWeekCats)) {
    const lastAmt = lastWeekCats[cat] ?? 0;
    if (lastAmt > 0 && thisAmt > lastAmt * 1.2) {
      const pct = Math.round(((thisAmt - lastAmt) / lastAmt) * 100);
      insights.push({
        id: `insight_${cat}_overspend`,
        insight_type: "overspending",
        message: `You've spent ${pct}% more on ${cat} this week (${formatAmount(thisAmt)} vs ${formatAmount(lastAmt)} last week).`,
        supporting_data: { category: cat, thisWeek: thisAmt, lastWeek: lastAmt, pctChange: pct },
        confidence: 0.88,
        actionable: true,
        category: cat as Category,
      });
    }
  }

  // 2. Top spend category
  const allCats = catTotals(expenses);
  const sorted = Object.entries(allCats).sort((a, b) => b[1] - a[1]);
  if (sorted.length > 0) {
    const [topCat, topAmt] = sorted[0];
    const total = expenses.reduce((s, t) => s + t.amount, 0);
    const pct = Math.round((topAmt / total) * 100);
    if (pct > 35) {
      insights.push({
        id: "insight_top_category",
        insight_type: "trend",
        message: `${topCat} takes up ${pct}% of your total spending (${formatAmount(topAmt)}).`,
        supporting_data: { category: topCat, amount: topAmt, percentage: pct },
        confidence: 0.92,
        actionable: true,
        category: topCat as Category,
      });
    }
  }

  // 3. Opportunity: food consistently high
  const foodTotal = allCats["Food"] ?? 0;
  if (foodTotal > 30000) {
    const saving = Math.round(foodTotal * 0.2);
    insights.push({
      id: "insight_food_opportunity",
      insight_type: "opportunity",
      message: `Cutting food spending by 20% could save you ${formatAmount(saving)}.`,
      supporting_data: { currentFood: foodTotal, potentialSaving: saving },
      confidence: 0.75,
      actionable: true,
      category: "Food",
    });
  }

  return insights.slice(0, 4);
}

export function generateWeeklySummary(transactions: Transaction[]): string {
  const msInWeek = 7 * 24 * 60 * 60 * 1000;
  const weekStart = new Date(Date.now() - msInWeek);
  const thisWeek = transactions.filter(
    (t) => t.type === "expense" && new Date(t.timestamp) >= weekStart
  );
  const lastWeek = transactions.filter(
    (t) => t.type === "expense" &&
      new Date(t.timestamp) < weekStart &&
      new Date(t.timestamp) >= new Date(Date.now() - 2 * msInWeek)
  );

  if (thisWeek.length === 0) return "No expenses logged this week yet.";

  const total = thisWeek.reduce((s, t) => s + t.amount, 0);
  const lastTotal = lastWeek.reduce((s, t) => s + t.amount, 0);

  const byCat = thisWeek.reduce<Record<string, number>>((acc, t) => {
    acc[t.category] = (acc[t.category] ?? 0) + t.amount;
    return acc;
  }, {});
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

  let summary = `You spent ${formatAmount(total)} this week. ${topCat[0]} was your highest at ${formatAmount(topCat[1])}.`;
  if (lastTotal > 0) {
    const diff = total - lastTotal;
    const pct = Math.abs(Math.round((diff / lastTotal) * 100));
    summary += ` That's ${pct}% ${diff > 0 ? "more" : "less"} than last week.`;
  }
  return summary;
}
