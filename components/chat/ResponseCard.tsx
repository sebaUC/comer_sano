"use client";

import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils/cn";
import { ConfidenceBadge } from "@/components/ui/Badge";
import { EvidenceSection } from "./EvidenceSection";
import type { SearchResult } from "@/lib/rag/types";

interface ResponseCardProps {
  answer: string;
  confidence: "high" | "medium" | "low";
  sources?: SearchResult[];
  notes?: string;
  isLoading?: boolean;
}

export function ResponseCard({
  answer,
  confidence,
  sources = [],
  notes,
  isLoading = false,
}: ResponseCardProps) {
  const [visibleParagraphs, setVisibleParagraphs] = useState(0);
  const paragraphs = useMemo(
    () => answer.split("\n\n").filter(Boolean),
    [answer]
  );
  const paragraphCount = paragraphs.length;

  useEffect(() => {
    if (isLoading || !answer) {
      setVisibleParagraphs(0);
      return;
    }

    // Reveal paragraphs progressively
    setVisibleParagraphs(0);
    let current = 0;
    const timer = setInterval(() => {
      current += 1;
      if (current >= paragraphCount) {
        clearInterval(timer);
        setVisibleParagraphs(paragraphCount);
      } else {
        setVisibleParagraphs(current);
      }
    }, 150);

    return () => clearInterval(timer);
  }, [answer, isLoading, paragraphCount]);

  return (
    <div className="space-y-4">
      {/* Loading state */}
      {isLoading && <LoadingIndicator />}

      {/* Response content */}
      {!isLoading && answer && (
        <div className="space-y-4 animate-in fade-in duration-300">
          {/* Confidence - subtle */}
          <div className="opacity-70">
            <ConfidenceBadge level={confidence} />
          </div>

          {/* Answer paragraphs with staggered reveal */}
          <div className="space-y-4 text-[15px] leading-7 text-foreground/90">
            {paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className={cn(
                  "transition-all duration-500",
                  index < visibleParagraphs
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-2"
                )}
              >
                <FormattedText text={paragraph} />
              </p>
            ))}
          </div>

          {/* Notes */}
          {notes && visibleParagraphs >= paragraphCount && (
            <p className="text-sm text-foreground-muted/70 italic animate-in fade-in duration-500 delay-200">
              {notes}
            </p>
          )}

          {/* Evidence section */}
          {sources.length > 0 && visibleParagraphs >= paragraphCount && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 delay-300">
              <EvidenceSection sources={sources} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LoadingIndicator() {
  return (
    <div className="flex items-center gap-3 py-4">
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-accent/60 animate-pulse"
            style={{
              animationDelay: `${i * 150}ms`,
              animationDuration: "1s",
            }}
          />
        ))}
      </div>
      <span className="text-sm text-foreground-muted">
        Consultando evidencia...
      </span>
    </div>
  );
}

function FormattedText({ text }: { text: string }) {
  // Highlight citations [N]
  const parts = text.split(/(\[\d+\])/g);

  return (
    <>
      {parts.map((part, i) => {
        if (/^\[\d+\]$/.test(part)) {
          return (
            <span
              key={i}
              className="inline-flex items-center justify-center w-5 h-5 mx-0.5 text-[10px] font-medium bg-accent/15 text-accent rounded align-middle"
            >
              {part.slice(1, -1)}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}
