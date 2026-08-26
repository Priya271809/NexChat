/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        sans: ["'Inter'", "sans-serif"],
      },
      colors: {
        base: {
          950: "#05070C",
          900: "#0B0F17",
          800: "#121826",
          700: "#1A2233",
          600: "#242E44",
        },
        violet: {
          400: "#8B7CF6",
          500: "#6C5CE7",
          600: "#5849C4",
        },
        coral: {
          400: "#FF8A7A",
          500: "#FF6B5B",
          600: "#E85444",
        },
        mist: {
          100: "#F4F5F9",
          300: "#C7CCDA",
          400: "#8891A5",
          500: "#5F6779",
        },
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(108, 92, 231, 0.45)",
      },
      keyframes: {
        "pop-in": {
          "0%": { opacity: 0, transform: "scale(0.92) translateY(6px)" },
          "100%": { opacity: 1, transform: "scale(1) translateY(0)" },
        },
        blink: {
          "0%, 80%, 100%": { opacity: 0.25 },
          "40%": { opacity: 1 },
        },
      },
      animation: {
        "pop-in": "pop-in 0.18s ease-out",
        blink: "blink 1.4s infinite",
      },
    },
  },
  plugins: [],
};
