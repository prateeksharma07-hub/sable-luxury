import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
 plugins: [react()],
 esbuild: {
  legalComments: 'none',
  drop: ['debugger']
 },
 build: {
  target: 'es2020',
  minify: 'esbuild',
  cssMinify: true,
  cssCodeSplit: true,
  rollupOptions: {
   output: {
    manualChunks(id) {
     if (id.includes('node_modules/gsap')) return 'gsap';
     if (id.includes('node_modules/lenis')) return 'lenis';
     if (id.includes('node_modules/react')) return 'react-vendor';
    }
   }
  }
 }
});
