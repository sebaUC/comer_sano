"use client";

import { useState } from "react";
import {
  Background,
  Navbar,
  CentralPanel,
  PanelHeader,
  PanelContent,
  PanelFooter,
  ModeSwitcher,
} from "@/components/core";
import { MenuView } from "@/components/menu";
import type {
  MenuGenerationRequest,
  MenuGenerationResponse,
  MenuSafetyRejection,
} from "@/lib/pipeline/types";

export default function MenuPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<MenuGenerationResponse | null>(null);
  const [rejection, setRejection] = useState<MenuSafetyRejection | null>(null);

  const handleGenerate = async (request: MenuGenerationRequest) => {
    setIsLoading(true);
    setResult(null);
    setRejection(null);

    try {
      const response = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Menu API error:", data);
        return;
      }

      // Check if it's a safety rejection
      if (data.isRejection) {
        setRejection(data as MenuSafetyRejection);
        return;
      }

      // It's a successful menu response
      setResult(data as MenuGenerationResponse);
    } catch (error) {
      console.error("Menu generation failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setRejection(null);
  };

  return (
    <>
      <Background />
      <Navbar />
      <CentralPanel>
        <PanelHeader>
          <ModeSwitcher />
        </PanelHeader>

        <PanelContent>
          <MenuView
            onGenerate={handleGenerate}
            isLoading={isLoading}
            result={result}
            rejection={rejection}
            onReset={handleReset}
          />
        </PanelContent>

        <PanelFooter />
      </CentralPanel>
    </>
  );
}
