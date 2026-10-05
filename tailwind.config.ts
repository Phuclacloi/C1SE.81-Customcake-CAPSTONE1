import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/layouts/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFF8F4",
        foreground: "#1D1B19",
        brand: {
          burgundy: "#4C0816",
          dark: "#280006",
          gold: "#C9A45C",
          terracotta: "#7A3E2D",
          cream: "#FFF8F4",
          surface: "#F3EDE9",
          card: "#FFFFFF",
        },
        primary: {
          DEFAULT: "#4C0816",
          foreground: "#FFFFFF",
          dark: "#280006",
          light: "#6B1426",
        },
        secondary: {
          DEFAULT: "#71594D",
          foreground: "#FFFFFF",
          light: "#F3EDE9",
        },
        accent: {
          DEFAULT: "#C9A45C",
          foreground: "#280006",
          gold: "#C9A45C",
          amber: "#B45309",
        },
        status: {
          success: "#2D6A4F",
          warning: "#B45309",
          error: "#BA1A1A",
          info: "#1E40AF",
        },
        border: {
          DEFAULT: "#7A3E2D",
          light: "rgba(122, 62, 45, 0.2)",
          accent: "#C9A45C",
        },
      },
      fontFamily: {
        headline: ["'Playfair Display'", "serif"],
        sans: ["'Plus Jakarta Sans'", "sans-serif"],
        body: ["'Plus Jakarta Sans'", "sans-serif"],
      },
      borderRadius: {
        "xl": "12px",
        "2xl": "16px",
        "3xl": "24px",
      },
    },
  },
  plugins: [],
};

export default config;
