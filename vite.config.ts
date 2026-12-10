import { defineConfig } from "vite";
import { lucideInline } from "./tools/vite-lucide";

export default defineConfig({
  plugins: [lucideInline()],
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
  build: { target: "es2022", sourcemap: false },
});
