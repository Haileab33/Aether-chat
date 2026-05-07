/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'DM Sans'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
        display: ["'Fraunces'", "serif"],
      },
      colors: {
        night: {
          50: "#f0f0f4",
          100: "#e0e0ea",
          200: "#c2c2d5",
          300: "#9595b5",
          400: "#6e6e96",
          500: "#52527a",
          600: "#3e3e62",
          700: "#2a2a4a",
          800: "#1a1a30",
          900: "#0e0e1e",
          950: "#07070f",
        },
        aurora: {
          purple: "#9b5de5",
          pink: "#f15bb5",
          cyan: "#00bbf9",
          green: "#00f5d4",
          yellow: "#fee440",
        },
      },
      animation: {
        "bounce-slow": "bounce 1.4s infinite",
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
        "pulse-dot": "pulseDot 1.5s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: {
          from: { opacity: 0, transform: "translateY(12px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
        pulseDot: {
          "0%,100%": { transform: "scale(1)", opacity: 0.6 },
          "50%": { transform: "scale(1.4)", opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
