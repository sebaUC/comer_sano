"use client";

import { cn } from "@/lib/utils/cn";
import type { MacroRecommendation } from "@/lib/pipeline/types";

interface MacroSummaryProps {
  macros: MacroRecommendation;
  className?: string;
}

const MACRO_COLORS = {
  protein: { bg: "bg-blue-500/10", text: "text-blue-400", bar: "bg-blue-500" },
  carbs: { bg: "bg-amber-500/10", text: "text-amber-400", bar: "bg-amber-500" },
  fat: { bg: "bg-rose-500/10", text: "text-rose-400", bar: "bg-rose-500" },
};

export function MacroSummary({ macros, className }: MacroSummaryProps) {
  return (
    <div
      className={cn(
        "bg-white/[0.03] rounded-2xl p-6 border border-white/[0.04]",
        "animate-in fade-in slide-in-from-bottom-3 duration-500",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-medium text-foreground-secondary">
          Macronutrientes recomendados
        </h3>
        <span className="text-xs text-foreground-muted/60">
          ~{macros.calories} kcal
        </span>
      </div>

      {/* Macro bars */}
      <div className="space-y-4">
        <MacroBar
          label="Proteina"
          grams={macros.protein.grams}
          percentage={macros.protein.percentage}
          colors={MACRO_COLORS.protein}
        />
        <MacroBar
          label="Carbohidratos"
          grams={macros.carbs.grams}
          percentage={macros.carbs.percentage}
          colors={MACRO_COLORS.carbs}
        />
        <MacroBar
          label="Grasa"
          grams={macros.fat.grams}
          percentage={macros.fat.percentage}
          colors={MACRO_COLORS.fat}
        />
      </div>

      {/* Reasoning */}
      {macros.reasoning && (
        <p className="mt-4 text-xs text-foreground-muted/70 leading-relaxed">
          {macros.reasoning}
        </p>
      )}
    </div>
  );
}

function MacroBar({
  label,
  grams,
  percentage,
  colors,
}: {
  label: string;
  grams: number;
  percentage: number;
  colors: { bg: string; text: string; bar: string };
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={cn("text-sm font-medium", colors.text)}>{label}</span>
        <span className="text-xs text-foreground-muted/60">
          {grams}g ({percentage}%)
        </span>
      </div>
      <div className={cn("h-2 rounded-full w-full", colors.bg)}>
        <div
          className={cn("h-2 rounded-full transition-all duration-700", colors.bar)}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}
