import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Фронтенд збирається в dist/, а сервер (server/index.js) віддає його разом з API.
// У режимі розробки Vite перенаправляє /api на локальний сервер.
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false },
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
