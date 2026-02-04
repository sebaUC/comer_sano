"use client";

import { cn } from "@/lib/utils/cn";

interface CentralPanelProps {
  children: React.ReactNode;
  className?: string;
}

export function CentralPanel({ children, className }: CentralPanelProps) {
  return (
    <div className="min-h-screen ml-[240px] flex items-center justify-center p-8">
      <div
        className={cn(
          "relative w-full max-w-[1060px] min-h-[500px] h-[calc(100vh-48px)]",
          "bg-[#090d0c] rounded-2xl",
          "border border-white/[0.04]",
          "flex flex-col overflow-hidden",
          "animate-in fade-in duration-500",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

interface PanelHeaderProps {
  children?: React.ReactNode;
}

export function PanelHeader({ children }: PanelHeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-white/[0.04]">
      {children || <div />}
    </header>
  );
}

interface PanelContentProps {
  children: React.ReactNode;
  className?: string;
}

export function PanelContent({ children, className }: PanelContentProps) {
  return (
    <div className={cn("flex-1 overflow-y-auto", className)}>
      {children}
    </div>
  );
}

interface PanelFooterProps {
  children?: React.ReactNode;
}

export function PanelFooter({ children }: PanelFooterProps) {
  return (
    <footer className="px-6 py-3 border-t border-white/[0.04]">
      {children || (
        <p className="text-[10px] text-foreground-muted/40 text-center">
          No reemplaza el consejo de profesionales de la salud
        </p>
      )}
    </footer>
  );
}
