"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { SearchResult } from "@/lib/rag/types";

interface EvidenceSectionProps {
  sources: SearchResult[];
}

export function EvidenceSection({ sources }: EvidenceSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (sources.length === 0) return null;

  return (
    <div className="mt-6 pt-4 border-t border-white/[0.04]">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-sm text-foreground-muted hover:text-foreground-secondary transition-colors"
      >
        <ChevronIcon
          className={cn(
            "w-4 h-4 transition-transform duration-200",
            isExpanded && "rotate-90"
          )}
        />
        <span>Ver evidencia ({sources.length} fuentes)</span>
      </button>

      {isExpanded && (
        <div className="mt-4 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
          {sources.map((source, index) => (
            <SourceCard key={source.chunk_id} source={source} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}

interface SourceCardProps {
  source: SearchResult;
  index: number;
}

function SourceCard({ source, index }: SourceCardProps) {
  const relevance = Math.round((source.similarity || 0) * 100);

  return (
    <div className="flex items-start gap-3 p-3 bg-white/[0.02] rounded-xl">
      {/* Index badge */}
      <span className="flex items-center justify-center w-6 h-6 shrink-0 text-[10px] font-medium bg-accent/15 text-accent rounded">
        {index + 1}
      </span>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground/90 truncate">
          {source.paper_title}
        </p>
        <div className="flex items-center gap-2 mt-1 text-xs text-foreground-muted">
          {source.paper_year && <span>{source.paper_year}</span>}
          {source.section && (
            <>
              <span className="opacity-40">•</span>
              <span className="truncate">{source.section}</span>
            </>
          )}
        </div>
      </div>

      {/* Relevance */}
      <div className="shrink-0">
        <RelevanceBar value={relevance} />
      </div>
    </div>
  );
}

function RelevanceBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-12 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
        <div
          className="h-full bg-accent/60 rounded-full transition-all"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-[10px] text-foreground-muted w-8">
        {value}%
      </span>
    </div>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
  );
}
