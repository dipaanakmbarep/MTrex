import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      colors: {
        background: "#08070d",
        surface: "#15121f",
        primary: {
          DEFAULT: "#8b5cf6",
          foreground: "#ffffff",
        },
        "violet-glow": "#a78bfa",
        lavender: "#c4b5fd",
        success: "#34d399",
        danger: "#fb7185",
      },
      borderRadius: {
        glass: "22px",
        "glass-lg": "24px",
      },
      keyframes: {
        "glass-shimmer-sweep": {
          "0%": { transform: "translateX(-130%) skewX(-18deg)" },
          "50%, 100%": { transform: "translateX(240%) skewX(-18deg)" },
        },
        "ambient-violet-pulse": {
          "0%, 100%": { opacity: "0.42", transform: "scale(1)" },
          "50%": { opacity: "0.72", transform: "scale(1.06)" },
        },
        "sync-pulse-ring": {
          "0%": { transform: "scale(0.95)", opacity: "0.75" },
          "70%, 100%": { transform: "scale(1.9)", opacity: "0" },
        },
        "progress-tip-shimmer": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(220%)" },
        },
      },
      animation: {
        "glass-shimmer": "glass-shimmer-sweep 6.5s ease-in-out infinite",
        "ambient-pulse": "ambient-violet-pulse 8s ease-in-out infinite",
        "sync-pulse": "sync-pulse-ring 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
        "progress-sheen": "progress-tip-shimmer 2.8s ease-in-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
