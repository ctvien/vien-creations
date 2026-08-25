import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Lets a tunnel (cloudflared/ngrok) reach this dev server for testing
    // against a remote WordPress site before a real deploy exists. Vite
    // otherwise rejects requests whose Host header isn't localhost.
    allowedHosts: true,
    proxy: {
      // Design storage backend (see /server). Proxying avoids needing CORS
      // config for local dev; production deploys would front both with a
      // real reverse proxy or set an absolute API base URL instead.
      '/api': 'http://localhost:3001',
      '/storage': 'http://localhost:3001',
    },
  },
})
