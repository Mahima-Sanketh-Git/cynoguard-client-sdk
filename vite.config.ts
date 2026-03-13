import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
     plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
    build:{
        lib:{
            entry:"./src/v1/bot-management.ts",
            name:"CynoShield",
            fileName: () => `v1/bot-management.js`,
            formats:["iife"],
        },
        outDir:"dist",
    }
})