'use client';

import { Transaction } from "@/app/lib/transaction-agent";
import { Insight } from "@/app/lib/insight-agent";

interface DashboardPanelProps {
  transactions: Transaction[];
  insights: Insight[];
  onWeeklyReview: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#f87171",
  Transport: "#60a5fa",
  Rent: "#a78bfa",
  Utilities: "#34d399",
  Entertainment: "#fbbf24",
  Income: "#22d3a5",
  Other: "#94a3b8",
};

const CATEGORY_ICONS: Record<string, string> = {
  Food: "🍽️", Transport: "🚗", Rent: "🏠",
  Utilities: "💡", Entertainment: "🎮", Income: "💰", Other: "📦",
};

function formatAmount(n: number) {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₦${(n / 1_000).toFixed(1)}k`;
  return `₦${n.toLocaleString()}`;
}

export default function DashboardPanel({ transactions, insights, onWeeklyReview }: DashboardPanelProps) {
  const expenses = transactions.filter((t) => t.type === "expense");
  const income = transactions.filter((t) => t.type === "income");
  const totalSpent = expenses.reduce((s, t) => s + t.amount, 0);
  const totalIncome = income.reduce((s, t) => s + t.amount, 0);

  // Category breakdown
  const byCat = expenses.reduce<Record<string, number>>((acc, t) => {
    acc[t.category] = (acc[t.category] ?? 0) + t.amount;
    return acc;
  }, {});
  const sortedCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

  // Recent transactions (last 5)
  const recent = [...transactions].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  ).slice(0, 5);

  return (
    <aside className="dashboard-panel">
      {/* Header */}
      <div className="dashboard-header">
        <div className="dashboard-logo">
          <span className="logo-icon">₦</span>
          <span className="logo-text">Kudi</span>
        </div>
        <span className="dashboard-badge">AI Beta</span>
      </div>

      {/* Balance Cards */}
      <div className="balance-grid">
        <div className="balance-card balance-card--spent">
          <div className="balance-label">Total Spent</div>
          <div className="balance-amount">{formatAmount(totalSpent)}</div>
          <div className="balance-sub">{expenses.length} transactions</div>
        </div>
        <div className="balance-card balance-card--income">
          <div className="balance-label">Income</div>
          <div className="balance-amount">{formatAmount(totalIncome)}</div>
          <div className="balance-sub">{income.length} entries</div>
        </div>
      </div>

      {/* Category Breakdown */}
      {sortedCats.length > 0 && (
        <div className="section">
          <h3 className="section-title">Spending Breakdown</h3>
          <div className="category-list">
            {sortedCats.slice(0, 5).map(([cat, amt]) => {
              const pct = totalSpent > 0 ? (amt / totalSpent) * 100 : 0;
              return (
                <div key={cat} className="category-row">
                  <div className="category-row-left">
                    <span className="cat-icon">{CATEGORY_ICONS[cat] ?? "📦"}</span>
                    <span className="cat-name">{cat}</span>
                  </div>
                  <div className="category-row-right">
                    <div className="cat-bar-wrap">
                      <div
                        className="cat-bar"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: CATEGORY_COLORS[cat] ?? "#94a3b8",
                        }}
                      />
                    </div>
                    <span className="cat-amount">{formatAmount(amt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Insights */}
      {insights.length > 0 && (
        <div className="section">
          <h3 className="section-title">Insights</h3>
          <div className="insights-list">
            {insights.map((ins) => (
              <div key={ins.id} className={`insight-card insight-card--${ins.insight_type}`}>
                <span className="insight-dot" />
                <p className="insight-msg">{ins.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      {recent.length > 0 && (
        <div className="section">
          <h3 className="section-title">Recent</h3>
          <div className="recent-list">
            {recent.map((t) => (
              <div key={t.id} className="recent-row">
                <span className="recent-icon">{CATEGORY_ICONS[t.category] ?? "📦"}</span>
                <div className="recent-info">
                  <span className="recent-cat">{t.category}</span>
                  <span className="recent-note">{t.notes?.slice(0, 20)}</span>
                </div>
                <span className={`recent-amt recent-amt--${t.type}`}>
                  {t.type === "expense" ? "-" : "+"}{formatAmount(t.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Review Button */}
      <button className="weekly-btn" onClick={onWeeklyReview}>
        📊 Weekly Review
      </button>
    </aside>
  );
}
