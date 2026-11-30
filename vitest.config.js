import { defineConfig } from "vitest/config";

// Configuración solo para los tests (la de la web está en vite.config.js).
export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    environment: "node", // los tests que necesitan DOM lo piden con @vitest-environment jsdom
  },
});
