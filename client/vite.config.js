import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In production the API server hosts this website, so no API address is needed.
// For local development the site calls http://localhost:8080 (see src/lib/api.js).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  preview: { port: 4173 },
});
