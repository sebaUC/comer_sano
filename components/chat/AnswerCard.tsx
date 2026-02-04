"use client";

import { Card } from "@/components/ui/Card";
import { ConfidenceBadge } from "@/components/ui/Badge";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/Accordion";
import type { SearchResult } from "@/lib/rag/types";

interface AnswerCardProps {
  answer: string;
  confidence: "high" | "medium" | "low";
  sources?: SearchResult[];
  notes?: string;
}

export function AnswerCard({
  answer,
  confidence,
  sources = [],
  notes,
}: AnswerCardProps) {
  const hasSources = sources.length > 0;

  return (
    <Card className="space-y-5">
      {/* Confidence badge */}
      <div>
        <ConfidenceBadge level={confidence} className="opacity-80" />
      </div>

      {/* Response text */}
      <div className="text-foreground leading-7 whitespace-pre-wrap">
        <FormattedResponse text={answer} />
      </div>

      {/* Notes (if any) */}
      {notes && (
        <p className="text-sm text-foreground-muted italic">{notes}</p>
      )}

      {/* Evidence accordion */}
      {hasSources && (
        <Accordion type="single" collapsible className="border-t border-border pt-2">
          <AccordionItem value="evidence" className="border-b-0">
            <AccordionTrigger className="py-3 text-sm">
              <span className="flex items-center gap-2">
                <EvidenceIcon className="w-4 h-4" />
                <span>Ver evidencia ({sources.length} fuentes)</span>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-3">
                {sources.map((source, index) => (
                  <SourceItem key={source.chunk_id} source={source} index={index} />
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}
    </Card>
  );
}

function FormattedResponse({ text }: { text: string }) {
  // Split by citation markers [N] and highlight them
  const parts = text.split(/(\[\d+\])/g);

  return (
    <>
      {parts.map((part, i) => {
        if (/^\[\d+\]$/.test(part)) {
          return (
            <span
              key={i}
              className="inline-flex items-center justify-center w-5 h-5 mx-0.5 text-xs font-medium bg-accent/20 text-accent rounded"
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

interface SourceItemProps {
  source: SearchResult;
  index: number;
}

function SourceItem({ source, index }: SourceItemProps) {
  const similarity = Math.round((source.similarity || 0) * 100);

  return (
    <li className="flex gap-3 p-3 bg-surface-subtle rounded-input">
      {/* Citation number */}
      <span className="flex items-center justify-center w-6 h-6 shrink-0 text-xs font-medium bg-accent/20 text-accent rounded">
        {index + 1}
      </span>

      {/* Source info */}
      <div className="flex-1 min-w-0 space-y-1">
        <p className="text-sm font-medium text-foreground truncate">
          {source.paper_title}
        </p>
        <div className="flex items-center gap-3 text-xs text-foreground-muted">
          {source.paper_year && <span>{source.paper_year}</span>}
          {source.section && (
            <>
              <span className="text-border">•</span>
              <span>{source.section}</span>
            </>
          )}
          <span className="text-border">•</span>
          <span className="text-accent">{similarity}% relevancia</span>
        </div>
      </div>
    </li>
  );
}

function EvidenceIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
      />
    </svg>
  );
}
