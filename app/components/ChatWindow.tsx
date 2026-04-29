'use client';

import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface ChatWindowProps {
  messages: Message[];
  onSend: (text: string) => void;
  isLoading: boolean;
}

const SUGGESTIONS = [
  "I spent 5k on food",
  "Uber 3200",
  "Salary came in 120k",
  "Paid rent 80k",
  "Summary",
];

export default function ChatWindow({ messages, onSend, isLoading }: ChatWindowProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isLoading) return;
    onSend(text);
    setInput("");
    inputRef.current?.focus();
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (d: Date) =>
    d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="chat-window">
      {/* Messages */}
      <div className="messages-area">
        {messages.length === 0 && (
          <div className="empty-state animate-fade-in">
            <div className="empty-orb">₦</div>
            <h2 className="empty-title">Hi, I&apos;m Kudi 👋</h2>
            <p className="empty-sub">
              Your AI money companion. Tell me what you spend — no forms, no stress.
            </p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  className="suggestion-chip"
                  onClick={() => onSend(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`message-row message-row--${msg.role} animate-fade-in`}
          >
            {msg.role === "assistant" && (
              <div className="avatar avatar--ai">₦</div>
            )}
            <div className={`bubble bubble--${msg.role}`}>
              {msg.content.split("\n").map((line, i) => (
                <span key={i}>
                  {line}
                  {i < msg.content.split("\n").length - 1 && <br />}
                </span>
              ))}
              <span className="bubble-time">{formatTime(msg.timestamp)}</span>
            </div>
            {msg.role === "user" && (
              <div className="avatar avatar--user">U</div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="message-row message-row--assistant animate-fade-in">
            <div className="avatar avatar--ai">₦</div>
            <div className="bubble bubble--assistant typing-bubble">
              <span className="typing-dot" style={{ animationDelay: "0ms" }} />
              <span className="typing-dot" style={{ animationDelay: "150ms" }} />
              <span className="typing-dot" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="input-area">
        <div className="input-wrap">
          <textarea
            ref={inputRef}
            className="chat-input"
            placeholder="Tell me what you spent... &quot;Uber 3200&quot;"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            id="chat-input"
          />
          <button
            className={`send-btn ${input.trim() && !isLoading ? "send-btn--active" : ""}`}
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            id="send-button"
            aria-label="Send message"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <p className="input-hint">Press Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
}
