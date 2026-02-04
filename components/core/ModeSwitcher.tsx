"use client";

import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

type Mode = "chat" | "menu";

interface ModeSwitcherProps {
  mode?: Mode;
  onModeChange?: (mode: Mode) => void;
}

export function ModeSwitcher({ mode, onModeChange }: ModeSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Derive active mode from pathname if not explicitly provided
  const activeMode: Mode = mode ?? (pathname === "/menu" ? "menu" : "chat");

  const handleChange = (newMode: Mode) => {
    // If the parent controls mode, let it handle the change
    if (onModeChange) {
      onModeChange(newMode);
    }
    // Always navigate to the correct route
    const target = newMode === "menu" ? "/menu" : "/chat";
    if (pathname !== target) {
      router.push(target);
    }
  };

  return (
    <div className="relative flex items-center gap-1 p-1 bg-white/[0.03] rounded-full">
      {/* Sliding indicator */}
      <div
        className={cn(
          "absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-accent/15 transition-all duration-300",
          activeMode === "chat" ? "left-1" : "left-[calc(50%+2px)]"
        )}
      />
      <ModeButton
        active={activeMode === "chat"}
        onClick={() => handleChange("chat")}
      >
        <ChatIcon className="w-4 h-4" />
        <span>Chat</span>
      </ModeButton>
      <ModeButton
        active={activeMode === "menu"}
        onClick={() => handleChange("menu")}
      >
        <MenuIcon className="w-4 h-4" />
        <span>Menu</span>
      </ModeButton>
    </div>
  );
}

interface ModeButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function ModeButton({ active, onClick, children }: ModeButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative z-10 flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200",
        active
          ? "text-accent"
          : "text-foreground-muted hover:text-foreground-secondary"
      )}
    >
      {children}
    </button>
  );
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
    </svg>
  );
}

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
    </svg>
  );
}
