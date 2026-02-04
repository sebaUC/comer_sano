"use client";

import { useState } from "react";
import type { SearchResult } from "@/lib/rag/types";

interface EvidencePanelProps {
  sources: SearchResult[];
}

export default function EvidencePanel({ sources }: EvidencePanelProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (sources.length === 0) {
    return null;
  }

  const toggleExpand = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  const formatSimilarity = (similarity: number) => {
    return (similarity * 100).toFixed(1) + "%";
  };

  return (
    <div className="bg-gray-50 rounded-lg p-6">
      <div className="flex items-center space-x-2 mb-4">
        <svg
          className="w-5 h-5 text-amber-600"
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
        <h3 className="text-lg font-semibold text-gray-800">
          Evidencia consultada ({sources.length} fragmentos)
        </h3>
      </div>

      <div className="space-y-3">
        {sources.map((source, index) => (
          <div
            key={source.chunk_id}
            className="bg-white rounded-lg border border-gray-200 overflow-hidden"
          >
            <button
              onClick={() => toggleExpand(index)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-gray-700 bg-gray-200 rounded-full">
                  {index + 1}
                </span>
                <div>
                  <span className="font-medium text-gray-800">
                    {source.section || "General"}
                  </span>
                  <span className="ml-2 text-sm text-gray-500">
                    {source.paper_title}
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <span className="px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded">
                  {formatSimilarity(source.similarity)} relevante
                </span>
                <svg
                  className={`w-5 h-5 text-gray-400 transform transition-transform ${
                    expandedIndex === index ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </button>

            {expandedIndex === index && (
              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                <div className="mb-2">
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    Topic:
                  </span>
                  <span className="ml-2 text-sm text-gray-700">
                    {source.topic || source.section || "N/A"}
                  </span>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {source.content}
                </p>
                <div className="mt-3 pt-2 border-t border-gray-200 flex flex-wrap gap-2 text-xs text-gray-500">
                  {source.paper_year && (
                    <span className="px-2 py-1 bg-gray-100 rounded">
                      Year: {source.paper_year}
                    </span>
                  )}
                  {source.paper_journal && (
                    <span className="px-2 py-1 bg-gray-100 rounded">
                      {source.paper_journal}
                    </span>
                  )}
                  {source.paper_doi && (
                    <a
                      href={`https://doi.org/${source.paper_doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      DOI: {source.paper_doi}
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
