import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import zaloMiniApp from "zmp-vite-plugin";

export default defineConfig({
  root: "./src",
  base: "",
  plugins: [zaloMiniApp(), react()],
  server: { port: 3001 },
  build: { outDir: "../www", emptyOutDir: true },
});
