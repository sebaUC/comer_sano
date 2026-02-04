"use client";

import { useState } from "react";

interface Restrictions {
  onlyFromReviews: boolean;
  excludeObservational: boolean;
  requireRCT: boolean;
}

interface ChatFormProps {
  onSubmit: (question: string, restrictions: Restrictions) => void;
  isLoading: boolean;
}

export default function ChatForm({ onSubmit, isLoading }: ChatFormProps) {
  const [question, setQuestion] = useState("");
  const [restrictions, setRestrictions] = useState<Restrictions>({
    onlyFromReviews: false,
    excludeObservational: false,
    requireRCT: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim() && !isLoading) {
      onSubmit(question, restrictions);
    }
  };

  const toggleRestriction = (key: keyof Restrictions) => {
    setRestrictions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="question"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Tu consulta sobre nutrición
        </label>
        <textarea
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ej: ¿Qué dice la evidencia sobre limitar azúcares libres?"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          rows={4}
          disabled={isLoading}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-gray-700">
          Restricciones de evidencia (opcional)
        </p>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center space-x-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={restrictions.onlyFromReviews}
              onChange={() => toggleRestriction("onlyFromReviews")}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              disabled={isLoading}
            />
            <span>Solo revisiones sistemáticas</span>
          </label>
          <label className="flex items-center space-x-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={restrictions.excludeObservational}
              onChange={() => toggleRestriction("excludeObservational")}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              disabled={isLoading}
            />
            <span>Excluir estudios observacionales</span>
          </label>
          <label className="flex items-center space-x-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={restrictions.requireRCT}
              onChange={() => toggleRestriction("requireRCT")}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              disabled={isLoading}
            />
            <span>Priorizar ensayos clínicos (RCT)</span>
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={!question.trim() || isLoading}
        className="w-full py-3 px-4 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? (
          <span className="flex items-center justify-center">
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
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
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            Consultando evidencia...
          </span>
        ) : (
          "Consultar evidencia científica"
        )}
      </button>
    </form>
  );
}
