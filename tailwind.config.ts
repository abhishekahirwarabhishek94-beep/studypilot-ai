import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0B1120",
        secondary: "#171F35",
        surface: "#1E293B",
        accent: {
          DEFAULT: "#8B5CF6",
          hover: "#7C3AED",
          soft: "rgba(139, 92, 246, 0.14)",
        },
        ink: {
          DEFAULT: "#F8FAFC",
          muted: "#94A3B8",
          subtle: "#64748B",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 28px -6px rgba(139, 92, 246, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
