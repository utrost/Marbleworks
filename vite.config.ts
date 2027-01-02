import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { documentation, documentationEntries } from './scripts/documentation'

export default defineConfig({
  publicDir: 'static',
  plugins: [react(), documentation()],
  worker: { format: 'es' },
  build: { rollupOptions: { input: ['index.html', ...documentationEntries] } },
})
