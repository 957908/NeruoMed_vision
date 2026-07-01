/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: "#0b0f19",
          card: "rgba(17, 24, 39, 0.7)",
          accent: "#38bdf8",
          secondary: "#14b8a6",
          border: "rgba(255, 255, 255, 0.08)"
        }
      }
    },
  },
  plugins: [],
}
