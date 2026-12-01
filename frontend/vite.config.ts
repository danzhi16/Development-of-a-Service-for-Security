/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

// The UI calls /api/...; in "real" mode the dev server forwards it to the FastAPI backend.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_URL || 'http://127.0.0.1:8000'
  return {
    plugins: [vue()],
    server: {
      proxy: {
        '/api': { target: backend, rewrite: (path) => path.replace(/^\/api/, '') },
      },
    },
    test: { environment: 'jsdom' },
  }
})
