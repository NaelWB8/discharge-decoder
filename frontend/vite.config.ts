import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": resolve(import.meta.dirname, "./src") } },
  // Lists the licence of every library in the build. app.py serves it from the footer link.
  build: { license: { fileName: "LICENSES.txt" } },
  // While developing, app.py answers the API calls.
  server: { proxy: { "/api": "http://localhost:8765" } },
})
