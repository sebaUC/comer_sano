"use client";

import { cn } from "@/lib/utils/cn";

interface MessageBlockProps {
  variant: "user" | "assistant";
  children: React.ReactNode;
  className?: string;
}

export function MessageBlock({ variant, children, className }: MessageBlockProps) {
  return (
    <div
      className={cn(
        "animate-in fade-in slide-in-from-bottom-2 duration-300",
        variant === "user" ? "flex justify-end" : "",
        className
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl",
          variant === "user"
            ? "bg-accent/10 text-foreground px-5 py-3"
            : "bg-transparent"
        )}
      >
        {children}
      </div>
    </div>
  );
}
