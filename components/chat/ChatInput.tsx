"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils/cn";

interface ChatInputProps {
  onSubmit: (message: string) => void;
  isLoading?: boolean;
  placeholder?: string;
  mode?: "chat" | "menu";
}

export function ChatInput({
  onSubmit,
  isLoading = false,
  placeholder = "Escribe tu pregunta sobre nutricion...",
  mode = "chat",
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea — batched in rAF to avoid layout thrashing
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const id = requestAnimationFrame(() => {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    });
    return () => cancelAnimationFrame(id);
  }, [value]);

  const handleSubmit = () => {
    if (!value.trim() || isLoading) return;
    onSubmit(value.trim());
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const isTeal = mode === "menu";

  return (
    <div
      className={cn(
        "relative rounded-2xl transition-all duration-300",
        isFocused && (isTeal
          ? "shadow-[0_0_20px_-5px_rgba(45,212,191,0.08)]"
          : "shadow-[0_0_20px_-5px_rgba(107,255,240,0.08)]")
      )}
    >
      {/* Glow border effect */}
      <div
        className={cn(
          "absolute inset-0 rounded-2xl transition-opacity duration-300",
          isTeal
            ? "bg-gradient-to-r from-teal-400/15 via-teal-400/5 to-teal-400/15"
            : "bg-gradient-to-r from-accent/15 via-accent/5 to-accent/15",
          isFocused ? "opacity-100" : "opacity-0"
        )}
        style={{ padding: "1px" }}
      >
        <div className="w-full h-full bg-[#080b0a] rounded-2xl" />
      </div>

      {/* Input container */}
      <div className="relative bg-white/[0.03] rounded-2xl">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isLoading}
          rows={1}
          className={cn(
            "w-full px-5 py-4 bg-transparent text-foreground text-[15px] leading-relaxed",
            "placeholder:text-foreground-muted/50",
            "resize-none outline-none",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        />

        {/* Submit button */}
        <div className="absolute right-3 bottom-3">
          <button
            onClick={handleSubmit}
            disabled={!value.trim() || isLoading}
            className={cn(
              "flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200",
              value.trim() && !isLoading
                ? "bg-accent text-accent-foreground hover:shadow-[0_0_25px_-5px_rgba(107,255,240,0.45)]"
                : "bg-white/[0.04] text-foreground-muted cursor-not-allowed"
            )}
          >
            {isLoading ? (
              <LoadingSpinner />
            ) : (
              <SendIcon />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
    </svg>
  );
}

function LoadingSpinner() {
  return (
    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
