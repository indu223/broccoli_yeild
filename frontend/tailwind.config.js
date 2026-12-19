/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#14532D",
        fresh: "#22C55E",
        cream: "#F8FAF5",
        gold: "#EAB308",
      },
    },
  },
  plugins: [],
};
