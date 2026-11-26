import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const target = process.env.VITE_PROXY_TARGET || 'http://localhost:4100'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5273,
    strictPort: true,
    proxy: {
      '/api': { target, changeOrigin: true }
    }
  },
  preview: {
    host: '0.0.0.0',
    port: 5273
  }
})
