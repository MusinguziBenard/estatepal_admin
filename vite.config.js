import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// SPA hosts MUST rewrite all paths to index.html (vercel.json + public/_redirects).
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
})
