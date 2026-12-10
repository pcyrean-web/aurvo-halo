import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    css: { include: [/tokens\.css/] },
    coverage: { provider: "v8", include: ["src/lib/**/*.ts"], reporter: ["text", "json-summary"] },
  },
});
