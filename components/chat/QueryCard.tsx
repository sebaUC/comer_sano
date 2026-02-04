"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

interface QueryCardProps {
  onSubmit: (question: string, filters: FilterState) => void;
  isLoading?: boolean;
}

interface FilterState {
  onlyFromReviews: boolean;
  excludeObservational: boolean;
  requireRCT: boolean;
}

const FILTERS = [
  { key: "onlyFromReviews" as const, label: "Solo revisiones" },
  { key: "excludeObservational" as const, label: "Excluir observacionales" },
  { key: "requireRCT" as const, label: "Solo RCT" },
];

export function QueryCard({ onSubmit, isLoading = false }: QueryCardProps) {
  const [question, setQuestion] = useState("");
  const [filters, setFilters] = useState<FilterState>({
    onlyFromReviews: false,
    excludeObservational: false,
    requireRCT: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isLoading) return;
    onSubmit(question.trim(), filters);
  };

  const toggleFilter = (key: keyof FilterState) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Card className="p-0">
      <form onSubmit={handleSubmit}>
        {/* Textarea area */}
        <div className="p-6 pb-0">
          <Textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Escribe tu pregunta sobre nutricion..."
            disabled={isLoading}
            className="min-h-[120px] text-[15px] leading-relaxed"
          />
        </div>

        {/* Footer with filters and button */}
        <div className="flex items-center justify-between gap-4 px-6 py-4">
          {/* Filter toggles */}
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => {
              const isActive = filters[filter.key];
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => toggleFilter(filter.key)}
                  disabled={isLoading}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-full transition-all",
                    "focus:outline-none focus:ring-1 focus:ring-accent/50",
                    isActive
                      ? "bg-accent/10 text-accent"
                      : "text-foreground-muted hover:text-foreground-secondary hover:bg-white/[0.03]",
                    isLoading && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {/* Submit button */}
          <Button
            type="submit"
            disabled={!question.trim() || isLoading}
            className="px-5"
          >
            {isLoading ? (
              <>
                <LoadingSpinner />
                <span>Consultando</span>
              </>
            ) : (
              <span>Consultar</span>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function LoadingSpinner() {
  return (
    <svg
      className="w-4 h-4 animate-spin"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}
