'use client';

import { useState, useEffect, useCallback } from "react";
import ChatWindow from "./components/ChatWindow";
import DashboardPanel from "./components/DashboardPanel";
import { Transaction } from "./lib/transaction-agent";
import { runInsightAgent, generateWeeklySummary, Insight } from "./lib/insight-agent";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const STORAGE_KEY = "kudi_transactions";

function loadTransactions(): Transaction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTransactions(txns: Transaction[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(txns));
}

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = loadTransactions();
    setTransactions(saved);
    setInsights(runInsightAgent(saved));
  }, []);

  const addTransaction = useCallback((txn: Transaction) => {
    setTransactions((prev) => {
      const updated = [txn, ...prev];
      saveTransactions(updated);
      setInsights(runInsightAgent(updated));
      return updated;
    });
  }, []);

  const handleSend = useCallback(async (text: string) => {
    const userMsg: Message = {
      id: `msg_${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, transactions }),
      });
      const data = await res.json();

      if (data.transaction) {
        addTransaction(data.transaction);
      }

      const aiMsg: Message = {
        id: `msg_${Date.now()}_ai`,
        role: "assistant",
        content: data.response?.message ?? "Something went wrong.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_${Date.now()}_err`,
          role: "assistant",
          content: "Oops, something went wrong. Try again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [transactions, addTransaction]);

  const handleWeeklyReview = useCallback(() => {
    const summary = generateWeeklySummary(transactions);
    const msg: Message = {
      id: `msg_${Date.now()}_weekly`,
      role: "assistant",
      content: "📊 Weekly Review\n\n" + summary,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, msg]);
  }, [transactions]);

  return (
    <div className="app-shell">
      {/* Mobile sidebar toggle */}
      <button
        className="sidebar-toggle"
        onClick={() => setSidebarOpen((v) => !v)}
        aria-label="Toggle sidebar"
        id="sidebar-toggle"
      >
        {sidebarOpen ? "✕" : "☰"}
      </button>

      {/* Sidebar overlay on mobile */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dashboard Sidebar */}
      <div className={`sidebar-wrap ${sidebarOpen ? "sidebar-wrap--open" : ""}`}>
        <DashboardPanel
          transactions={transactions}
          insights={insights}
          onWeeklyReview={handleWeeklyReview}
        />
      </div>

      {/* Chat Area */}
      <main className="chat-main">
        <ChatWindow
          messages={messages}
          onSend={handleSend}
          isLoading={isLoading}
        />
      </main>
    </div>
  );
}
