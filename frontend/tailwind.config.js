/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Carbon black base (F1 inspired)
        carbon: {
          50:  "#f2f2f2",
          100: "#e6e6e6",
          200: "#cccccc",
          300: "#b3b3b3",
          400: "#808080",
          500: "#666666",
          600: "#4d4d4d",
          700: "#333333",
          800: "#1a1a1a",
          900: "#0d0d0d",
          950: "#080808",
        },
        // Racing red accent
        pitred: {
          50:  "#fff0f0",
          100: "#ffd9d9",
          200: "#ffaaaa",
          300: "#ff7777",
          400: "#ff4444",
          500: "#e10600",  // F1 official red
          600: "#c20000",
          700: "#9e0000",
          800: "#7a0000",
          900: "#560000",
        },
        // Gold for ratings
        gold: {
          300: "#fbbf24",
          400: "#f59e0b",
          500: "#d97706",
        },
      },
      fontFamily: {
        display: ["'Barlow Condensed'", "sans-serif"],
        body: ["'DM Sans'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      backgroundImage: {
        "hero-grid": "linear-gradient(rgba(225,6,0,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(225,6,0,0.1) 1px, transparent 1px)",
        "carbon-texture": "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 8px)",
      },
      backgroundSize: {
        "grid-sm": "20px 20px",
        "grid-lg": "40px 40px",
      },
      animation: {
        "slide-up": "slideUp 0.4s ease-out",
        "fade-in": "fadeIn 0.3s ease-out",
        "pulse-red": "pulseRed 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        slideUp: { from: { transform: "translateY(20px)", opacity: 0 }, to: { transform: "translateY(0)", opacity: 1 } },
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        pulseRed: { "0%, 100%": { opacity: 1 }, "50%": { opacity: 0.5 } },
      },
    },
  },
  plugins: [],
};
