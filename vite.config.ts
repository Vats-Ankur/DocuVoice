import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
 base: './', plugins: [react()], clearScreen: false,
 server: { port: 1420, strictPort: true },
 build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
 test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] }
});
