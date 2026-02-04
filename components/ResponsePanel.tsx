"use client";

import type {
  RAGResponse,
  ChatResponse,
  MenuResponse,
  SafetyRejectionResponse,
  isChatResponse,
  isMenuResponse,
  isSafetyRejection,
} from "@/lib/rag/types";

interface ResponsePanelProps {
  response: RAGResponse | null;
}

// Helper to highlight citations in text
function highlightCitations(text: string) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, index) => {
    if (/\[\d+\]/.test(part)) {
      return (
        <span
          key={index}
          className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-blue-700 bg-blue-100 rounded-full mx-0.5"
        >
          {part.replace(/[\[\]]/g, "")}
        </span>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

// Format markdown-like text
function formatText(text: string) {
  // Split by double newlines for paragraphs
  const paragraphs = text.split(/\n\n+/);

  return paragraphs.map((para, pIndex) => {
    // Check for headers
    if (para.startsWith("**") && para.includes(":**")) {
      const headerMatch = para.match(/^\*\*(.+?):\*\*\s*([\s\S]*)/);
      if (headerMatch) {
        return (
          <div key={pIndex} className="mb-3">
            <h3 className="font-semibold text-gray-800 mb-1">{headerMatch[1]}:</h3>
            <div className="text-gray-700">{highlightCitations(headerMatch[2])}</div>
          </div>
        );
      }
    }

    // Check for bullet lists
    if (para.includes("\n- ") || para.startsWith("- ")) {
      const lines = para.split("\n");
      return (
        <ul key={pIndex} className="mb-3 space-y-1">
          {lines.map((line, lIndex) => {
            const cleanLine = line.replace(/^-\s*/, "").trim();
            if (cleanLine) {
              return (
                <li key={lIndex} className="flex items-start text-gray-700">
                  <span className="mr-2 text-gray-400">-</span>
                  <span>{highlightCitations(cleanLine)}</span>
                </li>
              );
            }
            return null;
          })}
        </ul>
      );
    }

    // Regular paragraph
    return (
      <p key={pIndex} className="mb-3 text-gray-700">
        {highlightCitations(para)}
      </p>
    );
  });
}

// Chat Response Component
function ChatResponseView({ response }: { response: ChatResponse }) {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
          <svg
            className="w-5 h-5 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-gray-800">
          Respuesta basada en evidencia
        </h2>
        {response.confidence && (
          <span
            className={`text-xs px-2 py-1 rounded-full ${
              response.confidence === "high"
                ? "bg-green-100 text-green-700"
                : response.confidence === "medium"
                ? "bg-yellow-100 text-yellow-700"
                : "bg-orange-100 text-orange-700"
            }`}
          >
            {response.confidence === "high"
              ? "Alta confianza"
              : response.confidence === "medium"
              ? "Media confianza"
              : "Baja confianza"}
          </span>
        )}
      </div>

      <div className="prose prose-sm max-w-none leading-relaxed">
        {formatText(response.answer)}
      </div>

      {response.safetyWarning && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
          <p className="text-sm text-yellow-800">
            <strong>Nota:</strong> {response.safetyWarning}
          </p>
        </div>
      )}

      {response.notes && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
          <p className="text-sm text-amber-800">
            <strong>Nota:</strong> {response.notes}
          </p>
        </div>
      )}

      {response.citations.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Referencias citadas
          </h3>
          <ul className="space-y-2">
            {response.citations.map((citation) => (
              <li key={citation.number} className="flex items-start space-x-2">
                <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-blue-700 bg-blue-100 rounded-full flex-shrink-0">
                  {citation.number}
                </span>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">{citation.source.title}</span>
                  {citation.source.year && (
                    <span className="text-gray-500"> ({citation.source.year})</span>
                  )}
                  {citation.source.section && (
                    <span className="text-gray-400"> - {citation.source.section}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Menu Response Component
function MenuResponseView({ response }: { response: MenuResponse }) {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
          <svg
            className="w-5 h-5 text-emerald-600"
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
        <h2 className="text-lg font-semibold text-gray-800">
          Menu basado en evidencia
        </h2>
        {response.pipelineStage === "in_progress" && (
          <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
            En progreso
          </span>
        )}
      </div>

      {response.principles.length > 0 && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <h3 className="text-sm font-semibold text-blue-800 mb-2">
            Principios nutricionales aplicados:
          </h3>
          <ul className="text-sm text-blue-700 space-y-1">
            {response.principles.map((principle, index) => (
              <li key={index} className="flex items-start">
                <span className="mr-2">-</span>
                <span>{principle}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="prose prose-sm max-w-none leading-relaxed">
        {formatText(response.answer)}
      </div>

      {response.question && response.needsUserInput && (
        <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 rounded-md">
          <p className="text-sm text-indigo-800">
            <strong>Pregunta:</strong> {response.question}
          </p>
        </div>
      )}

      <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
        <p className="text-sm text-amber-800">
          <strong>Importante:</strong> {response.disclaimer}
        </p>
      </div>

      {response.citations.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Referencias citadas
          </h3>
          <ul className="space-y-2">
            {response.citations.map((citation) => (
              <li key={citation.number} className="flex items-start space-x-2">
                <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-blue-700 bg-blue-100 rounded-full flex-shrink-0">
                  {citation.number}
                </span>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">{citation.source.title}</span>
                  {citation.source.year && (
                    <span className="text-gray-500"> ({citation.source.year})</span>
                  )}
                  {citation.source.section && (
                    <span className="text-gray-400"> - {citation.source.section}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Safety Rejection Response Component
function SafetyRejectionView({ response }: { response: SafetyRejectionResponse }) {
  const icons = {
    clinical_condition: (
      <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    diagnostic_intent: (
      <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    off_topic: (
      <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  };

  const titles = {
    clinical_condition: "Requiere atencion profesional",
    diagnostic_intent: "Fuera de alcance",
    off_topic: "Fuera de mi area",
  };

  const bgColors = {
    clinical_condition: "bg-red-100",
    diagnostic_intent: "bg-orange-100",
    off_topic: "bg-gray-100",
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div className="flex items-center space-x-2 mb-4">
        <div className={`w-8 h-8 ${bgColors[response.reason]} rounded-full flex items-center justify-center`}>
          {icons[response.reason]}
        </div>
        <h2 className="text-lg font-semibold text-gray-800">
          {titles[response.reason]}
        </h2>
      </div>

      <div className="prose prose-sm max-w-none leading-relaxed">
        {formatText(response.answer)}
      </div>

      {response.suggestions.length > 0 && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <h3 className="text-sm font-semibold text-blue-800 mb-2">
            Sugerencias:
          </h3>
          <ul className="text-sm text-blue-700 space-y-1">
            {response.suggestions.map((suggestion, index) => (
              <li key={index} className="flex items-start">
                <span className="mr-2">-</span>
                <span>{suggestion}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Legacy response component (for backwards compatibility)
function LegacyResponseView({
  response,
}: {
  response: { answer: string; citations: any[]; sources: any[] };
}) {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
          <svg
            className="w-5 h-5 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-gray-800">
          Respuesta basada en evidencia
        </h2>
      </div>

      <div className="prose prose-sm max-w-none leading-relaxed">
        {formatText(response.answer)}
      </div>

      {response.citations.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Referencias citadas
          </h3>
          <ul className="space-y-2">
            {response.citations.map((citation) => (
              <li key={citation.number} className="flex items-start space-x-2">
                <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-blue-700 bg-blue-100 rounded-full flex-shrink-0">
                  {citation.number}
                </span>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">{citation.source.title}</span>
                  {citation.source.year && (
                    <span className="text-gray-500"> ({citation.source.year})</span>
                  )}
                  {citation.source.section && (
                    <span className="text-gray-400"> - {citation.source.section}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function ResponsePanel({ response }: ResponsePanelProps) {
  if (!response) {
    return null;
  }

  // Check for new response types with 'mode' field
  if ("mode" in response) {
    // Check for safety rejection first
    if ("isRejection" in response && response.isRejection) {
      return <SafetyRejectionView response={response as SafetyRejectionResponse} />;
    }

    // Chat mode response
    if (response.mode === "chat") {
      return <ChatResponseView response={response as ChatResponse} />;
    }

    // Menu mode response
    if (response.mode === "menu") {
      return <MenuResponseView response={response as MenuResponse} />;
    }
  }

  // Check for legacy response types with 'intent' field
  if ("intent" in response) {
    const legacyResponse = response as any;
    if (legacyResponse.intent === "OFF_TOPIC") {
      return (
        <SafetyRejectionView
          response={{
            mode: "chat",
            isRejection: true,
            reason: "off_topic",
            detectedConditions: [],
            answer: legacyResponse.answer,
            suggestions: legacyResponse.suggestions || [],
            citations: [],
            sources: [],
          }}
        />
      );
    }
  }

  // Fallback for legacy responses without mode/intent field
  return <LegacyResponseView response={response as any} />;
}
