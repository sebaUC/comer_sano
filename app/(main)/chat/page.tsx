"use client";

import { useState, useRef, useCallback } from "react";
import {
  Background,
  Navbar,
  CentralPanel,
  PanelHeader,
  PanelContent,
  PanelFooter,
  ModeSwitcher,
} from "@/components/core";
import { ChatView } from "@/components/chat";
import type { SearchResult } from "@/lib/rag/types";

// Cap messages to prevent unbounded DOM growth
const MAX_MESSAGES = 200;

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  confidence?: "high" | "medium" | "low";
  sources?: SearchResult[];
  notes?: string;
  isCasual?: boolean;
}

// Casual greetings and short messages that don't need the RAG pipeline
const CASUAL_PATTERNS = [
  /^(hola|hey|hi|hello|buenas|buenos?\s*d[ií]as?|buenas?\s*(tardes?|noches?))\s*[.!?]*$/i,
  /^(gracias|muchas\s*gracias|thanks?|thank\s*you)\s*[.!?]*$/i,
  /^(adios|adi[oó]s|bye|chao|chau|hasta\s*luego)\s*[.!?]*$/i,
  /^(ok|vale|genial|perfecto|entendido|de\s*acuerdo|bien)\s*[.!?]*$/i,
  /^(si|no|claro|exacto|correcto)\s*[.!?]*$/i,
  /^(como\s*est[aá]s?|que\s*tal|c[oó]mo\s*te\s*va)\s*[.!?]*$/i,
  /^(quien\s*eres|que\s*eres|qu[eé]\s*haces)\s*[.!?]*$/i,
];

const CASUAL_RESPONSES: Record<string, string[]> = {
  greeting: [
    "Hola! Soy Comer Sano, tu asistente de nutricion basada en evidencia. ¿En que puedo ayudarte hoy?",
    "Hola! Estoy aqui para responder tus preguntas sobre nutricion con base cientifica. ¿Que te gustaria saber?",
  ],
  thanks: [
    "De nada! Si tienes mas preguntas sobre nutricion, no dudes en consultarme.",
    "Con gusto! Estoy aqui para ayudarte con cualquier consulta sobre alimentacion saludable.",
  ],
  bye: [
    "Hasta luego! Recuerda que puedes volver cuando tengas dudas sobre nutricion.",
  ],
  acknowledge: [
    "Entendido. ¿Hay algo mas sobre nutricion en lo que pueda ayudarte?",
  ],
  identity: [
    "Soy Comer Sano, un asistente de nutricion basado en evidencia cientifica. Puedo responder preguntas sobre alimentacion saludable, principios nutricionales, y generar menus personalizados basados en investigacion. ¿En que puedo ayudarte?",
  ],
  howAreYou: [
    "Estoy listo para ayudarte con tus consultas sobre nutricion. ¿Que te gustaria saber?",
  ],
};

function getCasualResponse(message: string): string | null {
  const trimmed = message.trim();

  if (/^(hola|hey|hi|hello|buenas|buenos?\s*d[ií]as?|buenas?\s*(tardes?|noches?))\s*[.!?]*$/i.test(trimmed)) {
    const r = CASUAL_RESPONSES.greeting;
    return r[Math.floor(Math.random() * r.length)];
  }
  if (/^(gracias|muchas\s*gracias|thanks?|thank\s*you)\s*[.!?]*$/i.test(trimmed)) {
    const r = CASUAL_RESPONSES.thanks;
    return r[Math.floor(Math.random() * r.length)];
  }
  if (/^(adios|adi[oó]s|bye|chao|chau|hasta\s*luego)\s*[.!?]*$/i.test(trimmed)) {
    return CASUAL_RESPONSES.bye[0];
  }
  if (/^(ok|vale|genial|perfecto|entendido|de\s*acuerdo|bien|si|no|claro|exacto|correcto)\s*[.!?]*$/i.test(trimmed)) {
    return CASUAL_RESPONSES.acknowledge[0];
  }
  if (/^(quien\s*eres|que\s*eres|qu[eé]\s*haces)\s*[.!?]*$/i.test(trimmed)) {
    return CASUAL_RESPONSES.identity[0];
  }
  if (/^(como\s*est[aá]s?|que\s*tal|c[oó]mo\s*te\s*va)\s*[.!?]*$/i.test(trimmed)) {
    return CASUAL_RESPONSES.howAreYou[0];
  }
  return null;
}

function isCasualMessage(message: string): boolean {
  const trimmed = message.trim();
  return CASUAL_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function appendMessage(prev: Message[], msg: Message): Message[] {
  const next = [...prev, msg];
  // Keep only the most recent messages to prevent unbounded growth
  if (next.length > MAX_MESSAGES) {
    return next.slice(next.length - MAX_MESSAGES);
  }
  return next;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleSendMessage = useCallback(async (content: string) => {
    // Cancel any in-flight request
    abortRef.current?.abort();

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };
    setMessages((prev) => appendMessage(prev, userMessage));
    setIsLoading(true);

    try {
      // Handle casual messages locally (no API call needed)
      if (isCasualMessage(content)) {
        const casualReply = getCasualResponse(content) || "¿En que puedo ayudarte con nutricion?";
        await new Promise((r) => setTimeout(r, 400));
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: casualReply,
          isCasual: true,
        };
        setMessages((prev) => appendMessage(prev, assistantMessage));
        setIsLoading(false);
        return;
      }

      // Call the RAG API for actual questions
      const controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch("/api/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: content }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Error ${response.status}`);
      }

      const data = await response.json();

      // Handle rejection responses (off-topic, safety)
      if (data.isRejection) {
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer || "No puedo responder a esa consulta.",
          isCasual: true,
        };
        setMessages((prev) => appendMessage(prev, assistantMessage));
      } else {
        // Normal chat response with evidence
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer,
          confidence: data.confidence || "medium",
          sources: data.sources || [],
          notes: data.notes || data.safetyWarning,
        };
        setMessages((prev) => appendMessage(prev, assistantMessage));
      }
    } catch (error) {
      // Don't show error message if request was intentionally aborted
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      console.error("Chat error:", error);
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Lo siento, hubo un error al procesar tu consulta. Por favor, intenta de nuevo.",
        isCasual: true,
      };
      setMessages((prev) => appendMessage(prev, errorMessage));
    } finally {
      abortRef.current = null;
      setIsLoading(false);
    }
  }, []);

  return (
    <>
      <Background />
      <Navbar />
      <CentralPanel>
        <PanelHeader>
          <ModeSwitcher />
        </PanelHeader>

        <PanelContent>
          <ChatView
            messages={messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
          />
        </PanelContent>

        <PanelFooter />
      </CentralPanel>
    </>
  );
}
