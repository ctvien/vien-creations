import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Two pages: the coaster designer (index.html) and the cost/profit/
    // market calculator (calculator.html).
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        calculator: resolve(import.meta.dirname, 'calculator.html'),
      },
    },
  },
  server: {
    proxy: {
      // Design storage backend (see /server). Proxying avoids needing CORS
      // config for local dev; production deploys would front both with a
      // real reverse proxy or set an absolute API base URL instead.
      '/api': 'http://localhost:3001',
      '/storage': 'http://localhost:3001',
    },
  },
})
