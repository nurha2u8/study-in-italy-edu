import { safeChatLink } from "@/lib/safe-links";
import { useState, useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link, useRouterState } from "@tanstack/react-router";
import { askHelpMeBot } from "@/lib/bot.functions";
import { generateSmartEducationalFallback } from "@/lib/bot-knowledge";
import { Bot, Send, X as CloseIcon, RotateCcw, Sparkles, WhatsAppIcon } from "@/components/Icons";
import { useDraggable } from "@/lib/useDraggable";
import { Button } from "@/components/Button";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const STARTER_PROMPTS = [
  "Assess my CGPA & profile for DSU scholarship",
  "Which universities accept MOI without IELTS?",
  "What is the total budget needed to study in Italy?",
  "Which admission calls are closing soon?",
];

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: "welcome-1",
  role: "assistant",
  content:
    "Hello! I am **Help Me Bot**, your AI admissions and profile assessment advisor for studying at Italian public universities. 🇮🇹\n\nI can help you evaluate your CGPA, find English-taught programmes, check DSU 100% scholarship eligibility, and guide you through student visa requirements.\n\nHow can I assist your study plans today?",
  timestamp: "Just now",
};

export function HelpMeBot() {
  const runBot = useServerFn(askHelpMeBot);
  const currentPath = useRouterState({ select: (s) => s.location.pathname });

  // Floating launcher draggable state
  const launcherDrag = useDraggable({
    storageKey: "euro_bot_launcher_pos",
  });

  // Chat window draggable state
  const windowDrag = useDraggable({
    storageKey: "euro_bot_window_pos",
  });

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [historyReady, setHistoryReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("euro_help_bot_messages") || "null");
      if (Array.isArray(saved) && saved.length && saved.every(m =>
        m && typeof m.id === "string" && (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" && typeof m.timestamp === "string")) {
        setMessages(saved);
      }
    } catch { /* Ignore invalid stored history. */ }
    setHistoryReady(true);
  }, []);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync to sessionStorage
  useEffect(() => {
    if (historyReady) {
      try {
        sessionStorage.setItem("euro_help_bot_messages", JSON.stringify(messages));
      } catch {}
    }
  }, [messages, historyReady]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      setHasUnread(false);
    }
  }, [messages, isOpen, isTyping]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  async function handleSend(textToSend?: string) {
    const text = (textToSend || inputValue).trim();
    if (!text || isTyping) return;

    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputValue("");
    setIsTyping(true);

    try {
      // Send conversation history, filtering out welcome & previous error banners
      const historyPayload = newMessages
        .filter((m) => !m.id.startsWith("welcome-") && !m.id.startsWith("err-"))
        .map((m) => ({ role: m.role, content: m.content }));

      const payload = {
        messages: historyPayload.length > 0 ? historyPayload : [{ role: "user", content: text }],
        contextUrl: currentPath,
      };

      // A single supported RPC call prevents duplicate requests and early API aborts.
      const response = await runBot({ data: payload });
      const botReply = response.reply.trim() || "AI replies are temporarily unavailable. Please try again or contact our counselor.";

      const botMsg: ChatMessage = {
        id: "b-" + Date.now(),
        role: "assistant",
        content: botReply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMsg]);
      if (!isOpen) setHasUnread(true);
    } catch {
      // Even in the most extreme edge case, deliver verified educational advice
      const isBengali = /[\u0980-\u09FF]/.test(text);
      const guidanceHeader = isBengali
        ? "📋 **অফিসিয়াল এডমিশন গাইডলাইন:**\n\n"
        : "📋 **Official Admissions Guidance:**\n\n";
      const fallbackReply = guidanceHeader + generateSmartEducationalFallback(text, currentPath, newMessages);
      const botMsg: ChatMessage = {
        id: "b-" + Date.now(),
        role: "assistant",
        content: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsTyping(false);
    }
  }

  function handleClearChat() {
    setMessages([INITIAL_WELCOME_MESSAGE]);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("euro_help_bot_messages");
      } catch {}
    }
  }

  // Simple Markdown parser for bold text, bullet points, headers, and links
  function renderFormattedContent(text: string) {
    const lines = text.split("\n");
    return lines.map((line, lineIdx) => {
      // Check for markdown headers (### or ##)
      const trimmedLine = line.trim();
      if (trimmedLine.startsWith("### ")) {
        return (
          <h4 key={lineIdx} className="font-extrabold text-xs sm:text-sm text-foreground mt-2 mb-1 tracking-tight">
            {parseBold(trimmedLine.replace(/^###\s+/, ""))}
          </h4>
        );
      }
      if (trimmedLine.startsWith("## ")) {
        return (
          <h3 key={lineIdx} className="font-extrabold text-sm sm:text-base text-foreground mt-2.5 mb-1 tracking-tight">
            {parseBold(trimmedLine.replace(/^##\s+/, ""))}
          </h3>
        );
      }

      // Bullet list item
      const isBullet = trimmedLine.startsWith("• ") || trimmedLine.startsWith("- ") || trimmedLine.startsWith("* ");
      const cleanLine = isBullet ? trimmedLine.replace(/^([•\-*]\s+)/, "") : line;

      // Parse bold **text** and markdown links [text](url)
      const parts: React.ReactNode[] = [];
      const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
      let lastIndex = 0;
      let match;

      while ((match = linkRegex.exec(cleanLine)) !== null) {
        if (match.index > lastIndex) {
          parts.push(parseBold(cleanLine.substring(lastIndex, match.index)));
        }
        const linkText = match[1] ?? "Source";
        const linkUrl = match[2] ?? "";
        const safeLink = safeChatLink(linkUrl);
        if (!safeLink) {
          parts.push(linkText);
          lastIndex = match.index + match[0].length;
          continue;
        }
        if (safeLink.internal) {
          parts.push(
            <Link
              key={match.index}
              to={safeLink.href as any}
              onClick={() => setIsOpen(false)}
              className="text-primary font-bold underline hover:opacity-80"
            >
              {linkText}
            </Link>
          );
        } else {
          parts.push(
            <a
              key={match.index}
              href={safeLink.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-bold underline hover:opacity-80"
            >
              {linkText} ↗
            </a>
          );
        }
        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < cleanLine.length) {
        parts.push(parseBold(cleanLine.substring(lastIndex)));
      }

      if (isBullet) {
        return (
          <li key={lineIdx} className="ml-4 list-disc pl-1 leading-relaxed">
            {parts}
          </li>
        );
      }

      return (
        <p key={lineIdx} className="leading-relaxed min-h-[1.2em]">
          {parts}
        </p>
      );
    });
  }

  function parseBold(str: string): React.ReactNode {
    const boldParts = str.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((p, idx) => {
      if (p.startsWith("**") && p.endsWith("**")) {
        return (
          <strong key={idx} className="font-bold text-foreground">
            {p.slice(2, -2)}
          </strong>
        );
      }
      return p;
    });
  }

  return (
    <>
      {/* Floating Messenger Launcher Button (Compact stacked in bottom-5 right-5 dock) */}
      <div
        ref={launcherDrag.ref}
        style={launcherDrag.style}
        {...launcherDrag.dragProps}
        className={`fixed bottom-[68px] right-3 sm:bottom-5 sm:right-5 z-50 flex items-center gap-2 select-none ${
          launcherDrag.isDragging ? "cursor-grabbing opacity-90 scale-105" : "cursor-grab"
        }`}
        title="Ask AI Advisor (Drag to reposition)"
      >
        <Button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? "Close Help Me Bot" : "Open Help Me Bot"}
          className="group relative flex h-11 w-11 items-center justify-center rounded-full bg-[#D96B27] text-white shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-[#D96B27]/20 btn-interactive"
        >
          {/* Active online pulse ring */}
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#10B981] border-2 border-white" />
          </span>

          {isOpen ? (
            <CloseIcon className="h-5 w-5 stroke-[2.5]" />
          ) : (
            <Bot className="h-5 w-5" />
          )}

          {hasUnread && !isOpen && (
            <span className="absolute -top-1 -left-1 flex h-3 w-3 rounded-full bg-amber-500 border-2 border-white" />
          )}

          {!isOpen && (
            <span className="pointer-events-none absolute right-13 hidden sm:group-hover:inline-flex whitespace-nowrap rounded-full bg-[#111827] px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
              Ask AI Advisor
            </span>
          )}
        </Button>
      </div>

      {/* Messenger Popup Chat Window (Movable / Draggable Header) */}
      {isOpen && (
        <div
          ref={windowDrag.ref}
          style={windowDrag.style}
          role="dialog"
          aria-modal="false"
          aria-label="Help Me Bot Chat"
          className="fixed bottom-[68px] right-2 left-2 sm:left-auto sm:right-6 z-50 flex flex-col w-auto sm:w-[420px] max-w-[420px] h-[550px] max-h-[calc(100dvh-78px)] sm:max-h-[82vh] rounded-3xl border border-border/80 bg-card/95 text-card-foreground shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom-5 fade-in duration-200 overflow-hidden"
        >
          {/* Draggable Header */}
          <div
            {...windowDrag.dragProps}
            data-drag-handle="true"
            className={`flex items-center justify-between border-b border-border/70 bg-gradient-to-r from-card via-muted/40 to-card px-4 py-3.5 select-none transition-colors ${
              windowDrag.isDragging ? "cursor-grabbing bg-muted/60" : "cursor-grab hover:bg-muted/30"
            }`}
            title="Drag header to move chat anywhere on screen"
          >
            <div className="flex items-center gap-3 pointer-events-none">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                <Bot className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-card"></span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-extrabold text-sm text-foreground leading-tight">Help Me Bot</h3>
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.2 text-[9px] font-black text-primary">
                    AI ADVISOR
                  </span>
                  <span className="text-[11px] opacity-40 font-mono tracking-tighter" title="Drag window">
                    ⠿
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                  <span>Online · Admissions & Scholarship Counselor</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 pointer-events-auto">
              <Button
                type="button"
                onClick={handleClearChat}
                disabled={isTyping}
                title="Reset conversation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground btn-interactive"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground font-bold btn-interactive"
              >
                <CloseIcon className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Chat Message Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs sm:text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-2.5 shadow-xs ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-xs"
                      : "bg-muted/70 text-foreground border border-border/60 rounded-bl-xs"
                  }`}
                >
                  <div className="space-y-1.5">{renderFormattedContent(m.content)}</div>
                </div>
                <span className="mt-1 text-[10px] text-muted-foreground px-1">{m.timestamp}</span>
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-xs bg-muted/70 px-4 py-3 border border-border/60">
                  <span className="h-2 w-2 rounded-full bg-primary/70 animate-bounce"></span>
                  <span
                    className="h-2 w-2 rounded-full bg-primary/70 animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  ></span>
                  <span
                    className="h-2 w-2 rounded-full bg-primary/70 animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  ></span>
                  <span className="ml-1 text-[11px] font-semibold text-muted-foreground">
                    Analyzing Italian admission criteria…
                  </span>
                </div>
              </div>
            )}

            {/* Quick Starter Chips (shown when only initial message exists) */}
            {messages.length === 1 && !isTyping && (
              <div className="mt-4 space-y-2 border-t border-border/50 pt-3">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span>Suggested Questions:</span>
                </p>
                <div className="flex flex-col gap-1.5">
                  {STARTER_PROMPTS.map((prompt, idx) => (
                    <Button
                      key={idx}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="rounded-xl border border-border/80 bg-background/80 px-3.5 py-2 text-left text-xs font-semibold text-foreground transition hover:border-primary hover:bg-primary/5 hover:text-primary shadow-xs btn-interactive"
                    >
                      {prompt}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input Area */}
          <div className="border-t border-border/70 bg-card p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about universities, CGPA, IELTS, DSU…"
                className="flex-1 rounded-2xl border border-border bg-background px-4 py-2.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-xs"
              />
              <Button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed font-bold btn-interactive"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground px-1">
              <span>Strictly Italian higher education advisor</span>
              <a
                href="https://wa.me/8801410005623"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1.5 transition btn-interactive"
              >
                <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366] fill-current shrink-0" />
                <span>Human Counselor (WhatsApp)</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
