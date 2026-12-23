import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    port: 5174,
    host: "127.0.0.1",
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:8792", changeOrigin: true },
    },
  },
  build: {
    target: "es2022",
    outDir: "dist",
  },
});
