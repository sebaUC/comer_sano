import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Base
        background: "#080B0A",
        surface: {
          DEFAULT: "#0D1211",
          subtle: "#0A0E0D",
        },
        border: "rgba(255,255,255,0.06)",
        // Text
        foreground: {
          DEFAULT: "rgba(255,255,255,0.92)",
          secondary: "rgba(255,255,255,0.70)",
          muted: "rgba(255,255,255,0.45)",
        },
        // Accent (Cyan Glow)
        accent: {
          DEFAULT: "#6BFFF0",
          secondary: "#2DD4BF",
          foreground: "#080B0A",
        },
        // Status
        success: "#2ECC71",
        warning: "#FFB020",
        error: "#FF5C5C",
      },
      borderRadius: {
        card: "16px",
        input: "12px",
        button: "12px",
        pill: "999px",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        subtle: "0 0 0 1px rgba(255,255,255,0.03)",
        glow: "0 0 30px rgba(107,255,240,0.12)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
      maxWidth: {
        content: "1100px",
      },
      spacing: {
        sidebar: "220px",
        topbar: "56px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
