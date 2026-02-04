"use client";

import { useRef, useEffect } from "react";
import { ChatInput } from "./ChatInput";
import { MessageBlock } from "./MessageBlock";
import { ResponseCard } from "./ResponseCard";
import type { SearchResult } from "@/lib/rag/types";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  confidence?: "high" | "medium" | "low";
  sources?: SearchResult[];
  notes?: string;
  isCasual?: boolean;
}

interface ChatViewProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
  mode?: "chat" | "menu";
}

export function ChatView({ messages, onSendMessage, isLoading = false, mode = "chat" }: ChatViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-8 py-6 scroll-smooth"
      >
        {!hasMessages ? (
          <EmptyState />
        ) : (
          <div className="space-y-6">
            {messages.map((message) => (
              <MessageBlock key={message.id} variant={message.role}>
                {message.role === "user" ? (
                  <p className="text-[15px] leading-relaxed">{message.content}</p>
                ) : message.isCasual ? (
                  <p className="text-[15px] leading-7 text-foreground/90">{message.content}</p>
                ) : (
                  <ResponseCard
                    answer={message.content}
                    confidence={message.confidence || "medium"}
                    sources={message.sources}
                    notes={message.notes}
                  />
                )}
              </MessageBlock>
            ))}

            {/* Loading state for pending response */}
            {isLoading && (
              <MessageBlock variant="assistant">
                <ResponseCard
                  answer=""
                  confidence="medium"
                  isLoading={true}
                />
              </MessageBlock>
            )}
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="px-8 pb-6 pt-2">
        <ChatInput onSubmit={onSendMessage} isLoading={isLoading} mode={mode} />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-8">
      <div className="w-16 h-16 mb-6 rounded-2xl bg-accent/10 flex items-center justify-center">
        <svg className="w-8 h-8 text-accent/70" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
        </svg>
      </div>
      <h2 className="text-xl font-medium text-foreground/90 mb-2">
        Consulta basada en evidencia
      </h2>
      <p className="text-foreground-muted/70 max-w-md text-[15px] leading-relaxed">
        Realiza preguntas sobre nutricion y recibe respuestas fundamentadas en investigacion cientifica.
      </p>
    </div>
  );
}
