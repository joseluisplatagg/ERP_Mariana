import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  return {
    plugins: [
      tanstackRouter({ target: 'react', autoCodeSplitting: true }),
      react(),
      tailwindcss(), // Add the Tailwind CSS plugin here
    ],
    server: {
      // El proxy evita depender de CORS, que la API tiene desactivado.
      proxy: { '/api': env.VITE_API_PROXY || 'http://localhost:5024' },
    },
  }
})
