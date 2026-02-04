"use client";

import { useState } from "react";
import type { MenuResponse, SafetyRejectionResponse } from "@/lib/rag/types";
import type { NutritionGoal } from "@/lib/layers/types";

interface MenuPanelProps {
  onClose: () => void;
  onResponse: (response: MenuResponse | SafetyRejectionResponse) => void;
}

type MenuStep = "goal" | "preferences" | "generating" | "complete";

const GOALS: { id: NutritionGoal; label: string; description: string }[] = [
  { id: "general_health", label: "Salud general", description: "Menu equilibrado para bienestar general" },
  { id: "digestion", label: "Mejorar digestion", description: "Enfocado en fibra y salud intestinal" },
  { id: "muscle_gain", label: "Ganar musculo", description: "Alto en proteina para desarrollo muscular" },
  { id: "fat_loss", label: "Perder grasa", description: "Calidad nutricional para composicion corporal" },
  { id: "energy_performance", label: "Energia y rendimiento", description: "Optimizado para actividad fisica" },
];

const STYLES = [
  { id: "simple", label: "Simple", description: "Pocos ingredientes, preparacion facil" },
  { id: "varied", label: "Variado", description: "Diversidad de alimentos y sabores" },
  { id: "economical", label: "Economico", description: "Ingredientes accesibles" },
  { id: "quick", label: "Rapido", description: "Menos de 30 minutos de preparacion" },
];

export default function MenuPanel({ onClose, onResponse }: MenuPanelProps) {
  const [step, setStep] = useState<MenuStep>("goal");
  const [selectedGoal, setSelectedGoal] = useState<NutritionGoal>("general_health");
  const [selectedStyle, setSelectedStyle] = useState<string>("varied");
  const [excludedIngredients, setExcludedIngredients] = useState("");
  const [includeSnacks, setIncludeSnacks] = useState(false);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const handleStartMenu = async () => {
    setIsLoading(true);
    setError(null);
    setStep("generating");

    try {
      // Build the message from user selections
      const message = buildMenuMessage();

      const res = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          goal: selectedGoal,
          message,
          preferences: {
            style: selectedStyle,
            excludedIngredients: excludedIngredients
              .split(",")
              .map((s) => s.trim())
              .filter((s) => s.length > 0),
            includeSnacks,
          },
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Error al generar el menu");
      }

      const data = await res.json();

      if (data.isRejection) {
        onResponse(data as SafetyRejectionResponse);
        onClose();
        return;
      }

      setSessionId(data.sessionId);

      if (data.pipelineStage === "complete" || !data.needsUserInput) {
        onResponse(data as MenuResponse);
        setStep("complete");
      } else {
        // If pipeline needs more input, we could handle it here
        // For now, we'll just show the response
        onResponse(data as MenuResponse);
        setStep("complete");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
      setStep("preferences");
    } finally {
      setIsLoading(false);
    }
  };

  const buildMenuMessage = () => {
    const parts: string[] = [];

    const goalLabel = GOALS.find((g) => g.id === selectedGoal)?.label || selectedGoal;
    parts.push(`Quiero un menu para: ${goalLabel}.`);

    const styleLabel = STYLES.find((s) => s.id === selectedStyle)?.label || selectedStyle;
    parts.push(`Preferencia: ${styleLabel}.`);

    if (excludedIngredients.trim()) {
      parts.push(`Sin: ${excludedIngredients}.`);
    }

    if (includeSnacks) {
      parts.push("Incluir snacks.");
    }

    if (additionalNotes.trim()) {
      parts.push(additionalNotes);
    }

    return parts.join(" ");
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
            <svg
              className="w-6 h-6 text-emerald-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Crear Menu</h2>
            <p className="text-sm text-gray-500">Basado en evidencia cientifica</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Step 1: Goal Selection */}
      {step === "goal" && (
        <div className="space-y-4">
          <h3 className="font-medium text-gray-800">¿Cual es tu objetivo?</h3>
          <div className="grid gap-3">
            {GOALS.map((goal) => (
              <button
                key={goal.id}
                onClick={() => {
                  setSelectedGoal(goal.id);
                  setStep("preferences");
                }}
                className={`p-4 text-left border rounded-lg transition-all ${
                  selectedGoal === goal.id
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-gray-200 hover:border-emerald-300 hover:bg-gray-50"
                }`}
              >
                <div className="font-medium text-gray-900">{goal.label}</div>
                <div className="text-sm text-gray-500">{goal.description}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Preferences */}
      {step === "preferences" && (
        <div className="space-y-6">
          <div>
            <button
              onClick={() => setStep("goal")}
              className="text-sm text-gray-500 hover:text-gray-700 flex items-center mb-4"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Cambiar objetivo
            </button>
            <div className="p-3 bg-emerald-50 rounded-lg mb-4">
              <p className="text-sm text-emerald-800">
                <strong>Objetivo:</strong> {GOALS.find((g) => g.id === selectedGoal)?.label}
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-medium text-gray-800 mb-3">Estilo de menu</h3>
            <div className="grid grid-cols-2 gap-3">
              {STYLES.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style.id)}
                  className={`p-3 text-left border rounded-lg transition-all ${
                    selectedStyle === style.id
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-gray-200 hover:border-emerald-300"
                  }`}
                >
                  <div className="font-medium text-gray-900 text-sm">{style.label}</div>
                  <div className="text-xs text-gray-500">{style.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-medium text-gray-800 mb-2">
              Ingredientes a excluir (opcional)
            </label>
            <input
              type="text"
              value={excludedIngredients}
              onChange={(e) => setExcludedIngredients(e.target.value)}
              placeholder="Ej: mariscos, lacteos, gluten"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">Separa con comas</p>
          </div>

          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={includeSnacks}
                onChange={(e) => setIncludeSnacks(e.target.checked)}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-gray-700">Incluir snacks saludables</span>
            </label>
          </div>

          <div>
            <label className="block font-medium text-gray-800 mb-2">
              Notas adicionales (opcional)
            </label>
            <textarea
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Ej: Tengo poco tiempo para cocinar, prefiero comida mediterranea..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
              rows={2}
            />
          </div>

          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={handleStartMenu}
              disabled={isLoading}
              className="w-full py-3 px-4 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Generar Menu
            </button>
            <p className="text-xs text-gray-500 text-center mt-2">
              El menu se generara basado en principios de nutricion extraidos de evidencia cientifica
            </p>
          </div>
        </div>
      )}

      {/* Step 3: Generating */}
      {step === "generating" && (
        <div className="py-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
            <svg
              className="w-8 h-8 text-emerald-600 animate-spin"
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
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Generando tu menu...
          </h3>
          <p className="text-gray-500">
            Extrayendo principios de la evidencia cientifica
          </p>
        </div>
      )}

      {/* Step 4: Complete */}
      {step === "complete" && (
        <div className="py-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
            <svg
              className="w-8 h-8 text-emerald-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Menu generado
          </h3>
          <p className="text-gray-500 mb-4">
            Revisa el resultado abajo
          </p>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
}
