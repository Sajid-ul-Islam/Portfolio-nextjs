"use client";

import { useState, useRef, useEffect } from "react";
import React from "react";
import {
  LuArrowRight,
  LuCheck,
  LuChevronDown,
  LuChevronRight,
  LuCopy,
  LuMove,
  LuPanelRight,
  LuPlus,
  LuX,
} from "react-icons/lu";
import { getLocalIntel } from "../../lib/intelEngine";
import { cn } from "@/lib/cn";
import { soundFx } from "@/app/lib/soundFx";

type ChatMessage = {
  id: string;
  role: "system" | "bot" | "user";
  content: string;
  thoughts?: string[];
  timestamp?: string;
};

type ToolingMode = "portfolio" | "website" | "combined";

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "bot-1",
    role: "bot",
    content:
      "Ask anything about Sajid's experience, projects, or tech stack.",
    timestamp: "now",
  },
];

const QUICK_PROMPTS = [
  { label: "About Sajid", prompt: "Who is Sajid Islam and what is his background?" },
  { label: "Agentic RAG Pipeline", prompt: "Detail the Agentic RAG Pipeline built by Sajid." },
  { label: "Tech Stack", prompt: "What are Sajid's primary technical skills and tools?" },
  { label: "Contact", prompt: "How can I contact Sajid Islam?" },
];

function renderFormattedText(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-white/[0.08] text-[var(--vscode-text-primary)] font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function AIChat({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [toolingMode, setToolingMode] = useState<ToolingMode>("portfolio");
  const [showPrompts, setShowPrompts] = useState(false);
  const [expandedThoughts, setExpandedThoughts] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [siteSnapshot, setSiteSnapshot] = useState<string>("");
  const [isDocked, setIsDocked] = useState(true);
  const [panelWidth, setPanelWidth] = useState(400);
  const [floatPos, setFloatPos] = useState({ x: 0, y: 56 });
  const [floatSize, setFloatSize] = useState({ width: 420, height: 600 });
  const [isMobileView, setIsMobileView] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    type: "move" | "resize-left" | "resize-se";
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state) return;

      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;

      if (state.type === "move") {
        const maxX = Math.max(0, window.innerWidth - state.origW);
        const maxY = Math.max(0, window.innerHeight - 60);
        setFloatPos({
          x: Math.min(Math.max(0, state.origX + dx), maxX),
          y: Math.min(Math.max(0, state.origY + dy), maxY),
        });
      } else if (state.type === "resize-left") {
        const maxW = Math.min(780, Math.floor(window.innerWidth * 0.75));
        const nextW = Math.min(Math.max(300, state.origW - dx), maxW);
        setPanelWidth(nextW);
      } else if (state.type === "resize-se") {
        const maxW = Math.min(780, window.innerWidth - state.origX);
        const maxH = window.innerHeight - state.origY - 12;
        setFloatSize({
          width: Math.min(Math.max(320, state.origW + dx), maxW),
          height: Math.min(Math.max(360, state.origH + dy), maxH),
        });
      }
    };

    const onPointerUp = () => {
      dragStateRef.current = null;
      document.body.style.userSelect = "";
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const toggleDockMode = () => {
    soundFx.playClick();
    if (isDocked) {
      const w = Math.min(Math.max(380, panelWidth), window.innerWidth - 32);
      const h = Math.min(620, window.innerHeight - 100);
      setFloatSize({ width: w, height: h });
      setFloatPos({
        x: Math.max(16, window.innerWidth - w - 24),
        y: Math.max(48, Math.floor((window.innerHeight - h) / 2)),
      });
      setIsDocked(false);
    } else {
      setIsDocked(true);
    }
  };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobileView || (e.target as HTMLElement).closest("button")) return;

    if (isDocked) {
      // Detach into floating mode on drag
      const rect = e.currentTarget.parentElement?.getBoundingClientRect();
      const w = rect ? rect.width : panelWidth;
      const h = Math.min(620, window.innerHeight - 100);
      const x = rect ? rect.left : window.innerWidth - w;
      const y = rect ? rect.top : 48;
      setFloatSize({ width: w, height: h });
      setFloatPos({ x, y });
      setIsDocked(false);
      dragStateRef.current = {
        type: "move",
        startX: e.clientX,
        startY: e.clientY,
        origX: x,
        origY: y,
        origW: w,
        origH: h,
      };
    } else {
      dragStateRef.current = {
        type: "move",
        startX: e.clientX,
        startY: e.clientY,
        origX: floatPos.x,
        origY: floatPos.y,
        origW: floatSize.width,
        origH: floatSize.height,
      };
    }
    document.body.style.userSelect = "none";
  };

  const handleResizeLeftDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStateRef.current = {
      type: "resize-left",
      startX: e.clientX,
      startY: e.clientY,
      origX: 0,
      origY: 0,
      origW: panelWidth,
      origH: 0,
    };
    document.body.style.userSelect = "none";
  };

  const handleResizeSeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStateRef.current = {
      type: "resize-se",
      startX: e.clientX,
      startY: e.clientY,
      origX: floatPos.x,
      origY: floatPos.y,
      origW: floatSize.width,
      origH: floatSize.height,
    };
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowPrompts(false);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleThoughts = (id: string) => {
    soundFx.playClick();
    setExpandedThoughts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (text: string, id: string) => {
    soundFx.playClick();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleClear = () => {
    soundFx.playClick();
    setMessages(INITIAL_MESSAGES);
    setShowPrompts(false);
  };

  const submitMessage = async (rawText: string) => {
    const userText = rawText.trim();
    if (!userText || isTyping) return;

    soundFx.playCommandPing();
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: userText,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setShowPrompts(false);
    setIsTyping(true);

    const thoughts = [
      `Parsed prompt: "${userText.slice(0, 48)}${userText.length > 48 ? "..." : ""}"`,
      `Source: ${toolingMode}`,
      "Retrieved matching portfolio context.",
    ];

    const localMatch = getLocalIntel(userText);
    if (localMatch) {
      setTimeout(() => {
        soundFx.playTabSwitch();
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            role: "bot",
            content: localMatch,
            thoughts,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
        setIsTyping(false);
      }, 450);
      return;
    }

    try {
      let siteContext = siteSnapshot;
      if ((toolingMode === "website" || toolingMode === "combined") && !siteContext) {
        const siteResp = await fetch("/api/site");
        const siteData = await siteResp.json();
        siteContext = siteData.data || "";
        setSiteSnapshot(siteContext);
      }

      const promptContext =
        (toolingMode === "website" || toolingMode === "combined") && siteContext
          ? `SITE_CONTENT:\n${siteContext}\n\n`
          : "";

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messages
            .concat(userMsg)
            .filter((m) => m.role === "user" || m.role === "bot")
            .map((m) => ({
              role: m.role === "bot" ? "assistant" : "user",
              content: m.content,
            })),
          siteContext: promptContext,
          sourceMode: toolingMode,
        }),
      });

      const data = await response.json();
      const botContent =
        data.content ||
        "Let me know if you need more details on Sajid's experience, projects, or skills.";

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: "bot",
          content: botContent,
          thoughts,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-err-${Date.now()}`,
          role: "system",
          content: "Network error. Please try again.",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage(input);
  };

  const containerStyle: React.CSSProperties | undefined = isMobileView
    ? undefined
    : isDocked
    ? {
        top: "var(--vscode-titlebar-height, 38px)",
        bottom: "var(--vscode-statusbar-height, 24px)",
        right: 0,
        width: `${panelWidth}px`,
      }
    : {
        left: `${floatPos.x}px`,
        top: `${floatPos.y}px`,
        width: `${floatSize.width}px`,
        height: `${floatSize.height}px`,
      };

  return (
    <div
      style={containerStyle}
      className={cn(
        "flex flex-col font-sans overflow-hidden bg-[var(--vscode-editor-background)]",
        isMobileView
          ? "w-full h-[85dvh] rounded-t-xl border border-[var(--vscode-border)] relative"
          : isDocked
          ? "fixed z-[2000] border-l border-[var(--vscode-border)] shadow-[-8px_0_32px_rgba(0,0,0,0.4)]"
          : "fixed z-[2000] rounded-xl border border-[var(--vscode-border)] shadow-2xl shadow-black/70"
      )}
    >
      {/* Docked Left-Edge Resize Handle */}
      {!isMobileView && isDocked && (
        <div
          onPointerDown={handleResizeLeftDown}
          title="Drag to resize width"
          className="absolute left-0 top-0 bottom-0 w-1.5 -translate-x-1/2 cursor-col-resize z-40 hover:bg-[var(--vscode-focusBorder)]/60 transition-colors"
        />
      )}

      {/* Draggable IDE Header */}
      <div
        onPointerDown={handleHeaderPointerDown}
        className={cn(
          "h-10 px-3 border-b border-[var(--vscode-border)] bg-[var(--vscode-sideBar-background)] flex items-center justify-between flex-shrink-0 select-none",
          !isMobileView && "cursor-grab active:cursor-grabbing"
        )}
        title={isMobileView ? undefined : "Drag header to move"}
      >
        <div className="flex items-center gap-2 min-w-0">
          {!isMobileView && (
            <LuMove size={13} className="text-[var(--vscode-text-muted)] flex-shrink-0" />
          )}
          <span className="text-[12px] font-medium text-[var(--vscode-text-primary)] truncate">
            Portfolio Assistant
          </span>
        </div>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          {!isMobileView && (
            <button
              onClick={toggleDockMode}
              className={cn(
                "p-1.5 rounded-md transition-colors",
                isDocked
                  ? "text-[var(--vscode-text-primary)] bg-white/[0.06] hover:bg-white/[0.1]"
                  : "text-[var(--vscode-text-secondary)] hover:text-[var(--vscode-text-primary)] hover:bg-white/[0.06]"
              )}
              title={isDocked ? "Detach to floating window" : "Dock full-height right"}
              aria-label={isDocked ? "Float window" : "Dock right"}
            >
              <LuPanelRight size={14} />
            </button>
          )}
          <button
            onClick={handleClear}
            className="p-1.5 rounded-md text-[var(--vscode-text-secondary)] hover:text-[var(--vscode-text-primary)] hover:bg-white/[0.06] transition-colors"
            title="New chat"
            aria-label="New chat"
          >
            <LuPlus size={15} />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-[var(--vscode-text-secondary)] hover:text-[var(--vscode-text-primary)] hover:bg-white/[0.06] transition-colors"
            title="Close"
            aria-label="Close assistant"
          >
            <LuX size={15} />
          </button>
        </div>
      </div>

      {/* Open Message Stream */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-5 custom-chat-scroll">
        {messages.map((m) => {
          if (m.role === "system") {
            return (
              <div
                key={m.id}
                className="text-[11px] font-mono text-[var(--vscode-text-secondary)] py-1"
              >
                {m.content}
              </div>
            );
          }

          if (m.role === "user") {
            return (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-lg bg-white/[0.07] border border-white/[0.08] px-3 py-2 text-[13px] leading-relaxed text-[var(--vscode-text-primary)] whitespace-pre-wrap">
                  {m.content}
                </div>
              </div>
            );
          }

          return (
            <div key={m.id} className="space-y-2 text-[13px] leading-relaxed text-[var(--vscode-text-body)]">
              {/* Subtle collapsible thought line */}
              {m.thoughts && m.thoughts.length > 0 && (
                <div>
                  <button
                    onClick={() => toggleThoughts(m.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--vscode-text-secondary)] hover:text-[var(--vscode-text-primary)] transition-colors"
                  >
                    <span>Thought ({m.thoughts.length} steps)</span>
                    {expandedThoughts[m.id] ? (
                      <LuChevronDown size={12} />
                    ) : (
                      <LuChevronRight size={12} />
                    )}
                  </button>
                  {expandedThoughts[m.id] && (
                    <div className="mt-1.5 pl-3 border-l border-white/10 space-y-1 text-[11px] font-mono text-[var(--vscode-text-secondary)]">
                      {m.thoughts.map((step, idx) => (
                        <div key={idx}>{step}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Open text reply — no heavy bubble */}
              <div className="whitespace-pre-wrap text-[var(--vscode-text-primary)]">
                {renderFormattedText(m.content)}
              </div>

              {/* Quiet footer actions */}
              <div className="flex items-center gap-2.5 pt-0.5 text-[11px] text-[var(--vscode-text-muted)]">
                <button
                  onClick={() => handleCopy(m.content, m.id)}
                  className="hover:text-[var(--vscode-text-primary)] transition-colors inline-flex items-center gap-1"
                  title="Copy response"
                >
                  {copiedId === m.id ? <LuCheck size={12} className="text-[var(--vscode-accent)]" /> : <LuCopy size={12} />}
                </button>
                {m.timestamp && <span className="tabular-nums">{m.timestamp}</span>}
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="text-[12px] text-[var(--vscode-text-secondary)] inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--vscode-accent)] animate-pulse" />
            <span>Thinking...</span>
          </div>
        )}
      </div>

      {/* Bottom Composer Card (Antigravity / IDE style) */}
      <div className="p-3 pt-2 flex-shrink-0 relative">
        {/* Quick prompts popover */}
        {showPrompts && (
          <div className="absolute bottom-[calc(100%-2px)] left-3 right-3 mb-2 rounded-xl border border-white/10 bg-[var(--vscode-sideBar-background)] shadow-2xl p-1.5 z-30">
            <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--vscode-text-muted)]">
              Quick prompts
            </div>
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => submitMessage(item.prompt)}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-[12px] text-[var(--vscode-text-primary)] hover:bg-white/[0.06] transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="rounded-xl border border-white/10 bg-[var(--vscode-sideBar-background)] focus-within:border-white/25 transition-colors px-3 pt-2.5 pb-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isTyping}
            placeholder={isTyping ? "Thinking..." : "Ask anything about Sajid..."}
            className="w-full bg-transparent border-none outline-none text-[13px] text-[var(--vscode-text-primary)] placeholder:text-[var(--vscode-text-muted)] disabled:opacity-50 pb-2"
            aria-label="Message assistant"
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setShowPrompts((p) => !p)}
                className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--vscode-text-secondary)] hover:text-[var(--vscode-text-primary)] hover:bg-white/[0.06] transition-colors"
                title="Quick prompts"
                aria-label="Toggle quick prompts"
              >
                <LuPlus size={14} />
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={() =>
                  setToolingMode((m) => (m === "portfolio" ? "website" : "portfolio"))
                }
                className="px-2 py-1 rounded-md text-[11px] text-[var(--vscode-text-secondary)] hover:text-[var(--vscode-text-primary)] hover:bg-white/[0.06] transition-colors capitalize"
                title="Switch context source"
              >
                {toolingMode === "website" ? "Web" : "Portfolio"}
              </button>

              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center transition-[background-color,color,opacity] duration-150",
                  input.trim() && !isTyping
                    ? "bg-[var(--vscode-text-primary)] text-[var(--vscode-editor-background)] hover:opacity-90"
                    : "bg-white/[0.08] text-[var(--vscode-text-muted)] cursor-not-allowed"
                )}
                title="Send"
                aria-label="Send message"
              >
                <LuArrowRight size={14} />
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Floating Bottom-Right Corner Resize Handle */}
      {!isMobileView && !isDocked && (
        <div
          onPointerDown={handleResizeSeDown}
          title="Drag to resize"
          className="absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize z-40"
        />
      )}

      <style jsx>{`
        .custom-chat-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .custom-chat-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-chat-scroll::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
}
