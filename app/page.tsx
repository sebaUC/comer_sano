"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleStart = () => {
    setIsExiting(true);
    setTimeout(() => {
      router.push("/chat");
    }, 500);
  };

  return (
    <div
      className={cn(
        "relative h-screen w-screen overflow-hidden bg-[#040606] transition-opacity duration-500",
        isExiting && "opacity-0"
      )}
    >
      {/* Static background gradient — no animation, no blur filter */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Primary glow - top right (static, GPU-friendly) */}
        <div
          className={cn(
            "absolute -top-[20%] -right-[10%] w-[60%] h-[60%] rounded-full transition-opacity duration-1000",
            mounted ? "opacity-100" : "opacity-0"
          )}
          style={{
            background: "radial-gradient(circle, rgba(107,255,240,0.07) 0%, transparent 60%)",
          }}
        />

        {/* Secondary glow - bottom left (static) */}
        <div
          className={cn(
            "absolute -bottom-[20%] -left-[10%] w-[50%] h-[50%] rounded-full transition-opacity duration-1000 delay-300",
            mounted ? "opacity-100" : "opacity-0"
          )}
          style={{
            background: "radial-gradient(circle, rgba(45,212,191,0.05) 0%, transparent 60%)",
          }}
        />
      </div>

      {/* Decorative lines — static SVG, no filter, no animation loop */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="line-gradient-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(107,255,240,0)" />
            <stop offset="50%" stopColor="rgba(107,255,240,0.25)" />
            <stop offset="100%" stopColor="rgba(107,255,240,0)" />
          </linearGradient>
          <linearGradient id="line-gradient-2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(45,212,191,0)" />
            <stop offset="50%" stopColor="rgba(45,212,191,0.15)" />
            <stop offset="100%" stopColor="rgba(45,212,191,0)" />
          </linearGradient>
        </defs>

        {/* Line 1 - draw-in on mount, then static */}
        <path
          d="M -100 200 Q 400 150 700 250 T 1200 200 T 1700 280 T 2100 180"
          fill="none"
          stroke="url(#line-gradient-1)"
          strokeWidth="1"
          className={cn(
            "transition-opacity duration-1000",
            mounted ? "opacity-100" : "opacity-0"
          )}
          style={{
            strokeDasharray: "2000",
            strokeDashoffset: mounted ? "0" : "2000",
            transition: "stroke-dashoffset 2.5s ease-out, opacity 0.8s ease-out",
          }}
        />

        {/* Line 2 - draw-in on mount, then static */}
        <path
          d="M -100 540 Q 300 480 600 560 T 1000 500 T 1400 580 T 1800 520 T 2100 560"
          fill="none"
          stroke="url(#line-gradient-2)"
          strokeWidth="1.5"
          className={cn(
            "transition-opacity duration-1000 delay-200",
            mounted ? "opacity-100" : "opacity-0"
          )}
          style={{
            strokeDasharray: "2500",
            strokeDashoffset: mounted ? "0" : "2500",
            transition: "stroke-dashoffset 3s ease-out 0.2s, opacity 0.8s ease-out 0.2s",
          }}
        />

        {/* Line 3 - draw-in on mount, then static */}
        <path
          d="M -100 880 Q 350 820 650 900 T 1100 850 T 1500 920 T 2100 870"
          fill="none"
          stroke="url(#line-gradient-1)"
          strokeWidth="1"
          className={cn(
            "transition-opacity duration-1000 delay-500",
            mounted ? "opacity-100" : "opacity-0"
          )}
          style={{
            strokeDasharray: "2200",
            strokeDashoffset: mounted ? "0" : "2200",
            transition: "stroke-dashoffset 3.5s ease-out 0.4s, opacity 0.8s ease-out 0.4s",
          }}
        />
      </svg>

      {/* Main content */}
      <div
        className={cn(
          "relative z-10 h-full flex flex-col items-center justify-center px-6 transition-all duration-500",
          isExiting && "scale-95 opacity-0"
        )}
      >
        {/* Logo mark */}
        <div
          className={cn(
            "mb-8 transition-all duration-700",
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}
        >
          <div className="w-3 h-3 rounded-full bg-accent" />
        </div>

        {/* Title */}
        <h1
          className={cn(
            "text-5xl md:text-7xl font-semibold text-foreground tracking-tight text-center mb-4 transition-all duration-700 delay-150",
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}
        >
          Comer Sano
        </h1>

        {/* Subtitle */}
        <p
          className={cn(
            "text-lg md:text-xl text-foreground-secondary text-center max-w-md mb-12 transition-all duration-700 delay-300",
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}
        >
          Nutricion basada en evidencia cientifica.
          <br />
          <span className="text-foreground-muted">Consultas inteligentes, respuestas fundamentadas.</span>
        </p>

        {/* CTA Button */}
        <button
          onClick={handleStart}
          className={cn(
            "group relative px-8 py-4 rounded-2xl font-medium text-accent-foreground transition-all duration-700 delay-500",
            "overflow-hidden",
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}
        >
          {/* Button background */}
          <div className="absolute inset-0 bg-accent rounded-2xl transition-shadow duration-300 group-hover:shadow-[0_0_30px_-5px_rgba(107,255,240,0.4)]" />

          <span className="relative flex items-center gap-3">
            Comenzar consulta
            <svg className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
            </svg>
          </span>
        </button>

        {/* Feature pills */}
        <div
          className={cn(
            "flex flex-wrap justify-center gap-3 mt-16 transition-all duration-700 delay-700",
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}
        >
          {["Evidencia cientifica", "Respuestas citadas", "Menu personalizado"].map((feature) => (
            <div
              key={feature}
              className="px-4 py-2 rounded-full border border-white/[0.06] bg-white/[0.02] text-sm text-foreground-muted"
            >
              {feature}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#040606] to-transparent pointer-events-none" />
    </div>
  );
}
