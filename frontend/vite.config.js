import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Em dev, /api é redirecionado para o backend (evita problemas de CORS)
    proxy: { '/api': 'http://localhost:3333' },
  },
});
