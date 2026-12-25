import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// El frontend solo habla HTTP/JSON con el backend: /api se reenvía a Express.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:3000" } },
});
