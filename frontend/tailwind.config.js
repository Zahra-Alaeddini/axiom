/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Silicon Valley / Elon-inspired dark palette
        axiom: {
          bg: "#0a0a0b",
          surface: "#111113",
          elevated: "#18181b",
          border: "#27272a",
          muted: "#71717a",
          accent: "#3b82f6",       // electric blue
          accentHover: "#2563eb",
          success: "#22c55e",
          warning: "#f59e0b",
          danger: "#ef4444",
        },
      },
      fontFamily: {
        sans: ["Inter", "SF Pro Display", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
    },
  },
  plugins: [],
};
