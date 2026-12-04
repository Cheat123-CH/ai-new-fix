// Vite serves the existing dashboard and forwards assistant API calls to the separate local Node server.
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Read environment variables for the active Vite mode, including ASSISTANT_PORT from .env.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const assistantPort = env.ASSISTANT_PORT || '8787';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
    server: {
      proxy: {
        '/api/ai': {
          target: `http://127.0.0.1:${assistantPort}`,
          changeOrigin: false,
        },
      },
    },
  };
});
