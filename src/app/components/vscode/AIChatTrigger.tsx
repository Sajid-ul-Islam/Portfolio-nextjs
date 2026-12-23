"use client";

import React from "react";
import { useIconTheme } from "../../lib/iconContext";
import { cn } from "../../lib/cn";

type AIChatTriggerProps = {
  isOpen: boolean;
  onClick: () => void;
};

export default function AIChatTrigger({ isOpen, onClick }: AIChatTriggerProps) {
  const { iconTheme } = useIconTheme();

  if (isOpen) return null;

  return (
    <div className="fixed bottom-16 md:bottom-10 right-5 z-[2500]">
      <button
        onClick={onClick}
        aria-label="Open AI Assistant"
        title="Ask AI Assistant"
        className={cn(
          "flex items-center justify-center w-11 h-11 rounded-full",
          "bg-[var(--vscode-sideBar-background)] border border-[var(--vscode-border)]",
          "text-[var(--vscode-accent)] shadow-lg shadow-black/40",
          "hover:border-[var(--vscode-accent)]/60 hover:bg-[var(--vscode-list-hoverBackground)]",
          "active:scale-95 transition-[background-color,border-color,transform] duration-150"
        )}
      >
        {React.createElement(iconTheme.icons.chat, { size: 19, strokeWidth: 2 })}
      </button>
    </div>
  );
}
