import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/@xyflow/')) {
            return 'vendor-graph';
          }
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router') ||
            id.includes('/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (
            id.includes('/motion') ||
            id.includes('/framer-motion/')
          ) {
            return 'vendor-motion';
          }
          if (
            id.includes('/recharts/') ||
            id.includes('/d3-') ||
            id.includes('/victory-vendor/') ||
            id.includes('/lodash/') ||
            id.includes('/decimal.js-light/') ||
            id.includes('/react-smooth/') ||
            id.includes('/eventemitter3/') ||
            id.includes('/recharts-scale/')
          ) {
            return 'vendor-charts';
          }
          if (
            id.includes('/lucide-react/') ||
            id.includes('/clsx/') ||
            id.includes('/tailwind-merge/') ||
            id.includes('/class-variance-authority/')
          ) {
            return 'vendor-ui';
          }
          return undefined;
        },
      },
    },
  },
});
