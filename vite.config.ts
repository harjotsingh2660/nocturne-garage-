import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import { handleEngineerRequest } from './api/engineer.ts'

// https://vite.dev/config/
function engineerApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'nocturne-engineer-api',
    configureServer(server) {
      server.middlewares.use('/api/engineer', (req, res, next) => {
        if (req.method !== 'POST' && req.method !== 'OPTIONS') {
          next()
          return
        }
        void handleEngineerRequest(req, res, env)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), engineerApiPlugin(env)],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
