
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    port: 5173,
  },

  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/setupTests.js",
  },

  preview: {
    host: "0.0.0.0",
    port: 10000,
    allowedHosts: ["broccoli-frontend-6pwr.onrender.com"],
  },
});

