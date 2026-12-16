import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'build-out',
    rollupOptions: { input: { main: 'index.html', map: 'map.html' } },
  },
});
