import { defineConfig } from "vite";

export default defineConfig({
  // The PDF entry loads on demand. Discover its dependencies before the first export in dev.
  optimizeDeps: { include: ["pdf-lib","@pdf-lib/fontkit"] },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:8000" },
  },
});
