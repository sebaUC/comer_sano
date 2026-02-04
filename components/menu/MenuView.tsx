"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { MealCard, SunriseIcon, SunIcon, MoonIcon, SnackIcon, MidMorningIcon } from "./MealCard";
import { MacroSummary } from "./MacroSummary";
import { Button } from "@/components/ui/Button";
import type {
  MenuGenerationRequest,
  MenuGenerationResponse,
  MacroRecommendation,
  GeneratedMeal,
  MenuSafetyRejection,
} from "@/lib/pipeline/types";
import type { NutritionGoal } from "@/lib/layers/types";

// =============================================================================
// Types & Constants
// =============================================================================

type DietStyle = "mediterranean_strict" | "mediterranean_hybrid" | "general_healthy";
type Complexity = "simple" | "moderate" | "elaborate";

interface MenuViewProps {
  onGenerate?: (request: MenuGenerationRequest) => void;
  isLoading?: boolean;
  result?: MenuGenerationResponse | null;
  rejection?: MenuSafetyRejection | null;
  onReset?: () => void;
}

const GOALS: { id: NutritionGoal; label: string; icon: string }[] = [
  { id: "general_health", label: "Salud general", icon: "+" },
  { id: "fat_loss", label: "Perdida de grasa", icon: "-" },
  { id: "muscle_gain", label: "Ganancia muscular", icon: "^" },
  { id: "energy_performance", label: "Energia / Rendimiento", icon: "~" },
  { id: "digestion", label: "Digestion", icon: "*" },
];

const DIET_STYLES: { id: DietStyle; label: string; description: string }[] = [
  {
    id: "mediterranean_strict",
    label: "Mediterranea estricta",
    description: "Patron mediterraneo clasico",
  },
  {
    id: "mediterranean_hybrid",
    label: "Mediterranea hibrida",
    description: "Base mediterranea, mas flexible",
  },
  {
    id: "general_healthy",
    label: "Saludable general",
    description: "Principios OMS/FAO",
  },
];

const COMPLEXITIES: { id: Complexity; label: string; description: string }[] = [
  { id: "simple", label: "Simple", description: "Pocos ingredientes, facil" },
  { id: "moderate", label: "Moderada", description: "Variedad equilibrada" },
  { id: "elaborate", label: "Elaborada", description: "Recetas detalladas" },
];

const MEAL_COUNTS = [3, 4, 5] as const;

// =============================================================================
// MenuView Component
// =============================================================================

export function MenuView({
  onGenerate,
  isLoading = false,
  result = null,
  rejection = null,
  onReset,
}: MenuViewProps) {
  // Form state
  const [primaryGoal, setPrimaryGoal] = useState<NutritionGoal>("general_health");
  const [secondaryGoals, setSecondaryGoals] = useState<NutritionGoal[]>([]);
  const [dietStyle, setDietStyle] = useState<DietStyle>("mediterranean_hybrid");
  const [complexity, setComplexity] = useState<Complexity>("simple");
  const [excludedFoods, setExcludedFoods] = useState("");
  const [mealsPerDay, setMealsPerDay] = useState<3 | 4 | 5>(3);
  const [includeSnacks, setIncludeSnacks] = useState(false);

  const toggleSecondaryGoal = (goal: NutritionGoal) => {
    if (goal === primaryGoal) return;
    setSecondaryGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const handleGenerate = () => {
    const request: MenuGenerationRequest = {
      primaryGoal,
      secondaryGoals,
      dietStyle,
      complexity,
      excludedFoods: excludedFoods
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean),
      mealsPerDay,
      includeSnacks,
    };
    onGenerate?.(request);
  };

  const handleReset = () => {
    onReset?.();
  };

  // Show rejection
  if (rejection) {
    return (
      <div className="h-full overflow-y-auto px-8 py-6">
        <RejectionView rejection={rejection} onReset={handleReset} />
      </div>
    );
  }

  // Show result
  if (result) {
    return (
      <div className="h-full overflow-y-auto px-8 py-6">
        <MenuResultView result={result} onReset={handleReset} />
      </div>
    );
  }

  // Show form
  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
        {/* Header */}
        <div className="text-center">
          <h2 className="text-xl font-medium text-foreground/90 mb-2">
            Crear menu personalizado
          </h2>
          <p className="text-foreground-muted/70 text-[15px]">
            Genera un menu basado en principios nutricionales cientificos
          </p>
        </div>

        {/* Section 1: Primary Goal */}
        <FormSection title="Objetivo principal">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GOALS.map((g) => (
              <button
                key={g.id}
                onClick={() => {
                  setPrimaryGoal(g.id);
                  setSecondaryGoals((prev) => prev.filter((s) => s !== g.id));
                }}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 text-left",
                  primaryGoal === g.id
                    ? "bg-accent/10 border-accent/30 text-foreground"
                    : "bg-white/[0.02] border-white/[0.04] text-foreground-secondary hover:bg-white/[0.04]"
                )}
              >
                <span className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center text-accent text-xs font-bold">
                  {g.icon}
                </span>
                <span className="text-sm font-medium">{g.label}</span>
              </button>
            ))}
          </div>
        </FormSection>

        {/* Section 2: Secondary Goals */}
        <FormSection title="Objetivos secundarios" subtitle="(opcional, selecciona varios)">
          <div className="flex flex-wrap gap-2">
            {GOALS.filter((g) => g.id !== primaryGoal).map((g) => (
              <button
                key={g.id}
                onClick={() => toggleSecondaryGoal(g.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-200",
                  secondaryGoals.includes(g.id)
                    ? "bg-accent/10 border-accent/30 text-accent"
                    : "bg-white/[0.02] border-white/[0.04] text-foreground-muted hover:bg-white/[0.04]"
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </FormSection>

        {/* Section 3: Diet Style */}
        <FormSection title="Estilo de dieta">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {DIET_STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => setDietStyle(s.id)}
                className={cn(
                  "px-4 py-3 rounded-xl border transition-all duration-200 text-left",
                  dietStyle === s.id
                    ? "bg-accent/10 border-accent/30 text-foreground"
                    : "bg-white/[0.02] border-white/[0.04] text-foreground-secondary hover:bg-white/[0.04]"
                )}
              >
                <span className="text-sm font-medium block">{s.label}</span>
                <span className="text-xs text-foreground-muted/60 block mt-0.5">
                  {s.description}
                </span>
              </button>
            ))}
          </div>
        </FormSection>

        {/* Section 4: Complexity */}
        <FormSection title="Complejidad">
          <div className="flex gap-2">
            {COMPLEXITIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setComplexity(c.id)}
                className={cn(
                  "flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                  complexity === c.id
                    ? "bg-accent/10 text-accent"
                    : "bg-white/[0.02] text-foreground-muted hover:text-foreground-secondary hover:bg-white/[0.04]"
                )}
                title={c.description}
              >
                {c.label}
              </button>
            ))}
          </div>
        </FormSection>

        {/* Section 5: Meals & Snacks */}
        <FormSection title="Comidas por dia">
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              {MEAL_COUNTS.map((n) => (
                <button
                  key={n}
                  onClick={() => setMealsPerDay(n)}
                  className={cn(
                    "w-12 h-10 rounded-xl text-sm font-medium transition-all duration-200",
                    mealsPerDay === n
                      ? "bg-accent/10 text-accent border border-accent/30"
                      : "bg-white/[0.02] text-foreground-muted border border-white/[0.04] hover:bg-white/[0.04]"
                  )}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 ml-4">
              <button
                onClick={() => setIncludeSnacks(!includeSnacks)}
                className={cn(
                  "relative w-10 h-6 rounded-full transition-colors duration-200",
                  includeSnacks ? "bg-accent" : "bg-white/[0.08]"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform duration-200",
                    includeSnacks ? "translate-x-[18px]" : "translate-x-0.5"
                  )}
                />
              </button>
              <span className="text-sm text-foreground-secondary">Snacks</span>
            </div>
          </div>
        </FormSection>

        {/* Section 6: Excluded Foods */}
        <FormSection title="Alimentos excluidos" subtitle="(opcional, separados por coma)">
          <input
            type="text"
            value={excludedFoods}
            onChange={(e) => setExcludedFoods(e.target.value)}
            placeholder="ej: mariscos, cerdo, lacteos"
            className="w-full px-4 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04] text-foreground text-sm placeholder:text-foreground-muted/40 focus:outline-none focus:border-accent/30 focus:bg-white/[0.04] transition-all duration-200"
          />
        </FormSection>

        {/* Generate Button */}
        <div className="pt-2 pb-8">
          <Button
            onClick={handleGenerate}
            disabled={isLoading}
            className="w-full h-12"
          >
            {isLoading ? "Generando menu..." : "Generar menu"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Form Section
// =============================================================================

function FormSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-sm font-medium text-foreground-secondary">
          {title}
        </label>
        {subtitle && (
          <span className="text-xs text-foreground-muted/50 ml-2">{subtitle}</span>
        )}
      </div>
      {children}
    </div>
  );
}

// =============================================================================
// Results View
// =============================================================================

function getMealIcon(name: string): React.ReactNode {
  const lower = name.toLowerCase();
  if (lower.includes("desayuno")) return <SunriseIcon />;
  if (lower.includes("media manana") || lower.includes("media mañana")) return <MidMorningIcon />;
  if (lower.includes("almuerzo")) return <SunIcon />;
  if (lower.includes("merienda")) return <SunIcon />;
  if (lower.includes("cena")) return <MoonIcon />;
  if (lower.includes("snack")) return <SnackIcon />;
  return <SunIcon />;
}

function MenuResultView({
  result,
  onReset,
}: {
  result: MenuGenerationResponse;
  onReset: () => void;
}) {
  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      {/* Macro Summary */}
      <MacroSummary macros={result.macros} />

      {/* Principles */}
      {result.principles.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-foreground-secondary">
            Principios aplicados
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.principles.map((principle, index) => (
              <span
                key={index}
                className="px-3 py-1.5 text-xs font-medium bg-accent/10 text-accent rounded-full"
              >
                {principle}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Meals grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {result.meals.map((meal, index) => (
          <MealCard
            key={index}
            title={meal.name}
            icon={getMealIcon(meal.name)}
            items={meal.items}
            description={meal.description}
            isSnack={meal.name.toLowerCase().includes("snack")}
            delay={100 * (index + 1)}
          />
        ))}
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-foreground-muted/60 text-center pt-4">
        {result.disclaimer}
      </p>

      {/* Reset button */}
      <div className="flex justify-center pb-8">
        <Button variant="ghost" onClick={onReset}>
          Generar otro menu
        </Button>
      </div>
    </div>
  );
}

// =============================================================================
// Rejection View
// =============================================================================

function RejectionView({
  rejection,
  onReset,
}: {
  rejection: MenuSafetyRejection;
  onReset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto space-y-6 animate-in fade-in duration-500 pt-8">
      <div className="bg-error/10 border border-error/20 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-medium text-error">
          No es posible generar este menu
        </h3>
        <div className="text-sm text-foreground-secondary whitespace-pre-line">
          {rejection.answer}
        </div>
        {rejection.suggestions.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-medium text-foreground-muted">Sugerencias:</p>
            <ul className="space-y-1">
              {rejection.suggestions.map((s, i) => (
                <li key={i} className="text-xs text-foreground-muted/80 flex items-start gap-2">
                  <span className="text-accent/60 mt-0.5">-</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="flex justify-center">
        <Button variant="ghost" onClick={onReset}>
          Volver al formulario
        </Button>
      </div>
    </div>
  );
}
