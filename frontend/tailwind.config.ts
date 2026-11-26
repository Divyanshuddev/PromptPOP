import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        electric: "#8B5CF6",
        hotpink: "#FF4FD8",
        neonblue: "#38BDF8",
        navy: "#101027",
        offwhite: "#FFF9F0",
        lavender: "#DCCBFF",
        acid: "#C7FF6B",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
        pixel: ["var(--font-silkscreen)", "monospace"],
      },
      boxShadow: {
        retro: "4px 4px 0px #101027",
        "retro-lg": "6px 6px 0px #101027",
        "retro-pink": "4px 4px 0px #FF4FD8",
        "retro-purple": "4px 4px 0px #8B5CF6",
        "retro-blue": "4px 4px 0px #38BDF8",
        "retro-acid": "4px 4px 0px #C7FF6B",
        "neon-purple": "0 0 20px rgba(139, 92, 246, 0.45)",
        "neon-pink": "0 0 20px rgba(255, 79, 216, 0.45)",
        "neon-blue": "0 0 20px rgba(56, 189, 248, 0.45)",
      },
      keyframes: {
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "float-slow": "floatSlow 4s ease-in-out infinite",
        marquee: "marquee 24s linear infinite",
        "pulse-glow": "pulseGlow 2.5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
