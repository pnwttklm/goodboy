import { defineConfig } from 'vite';

// The team's item lab must never write over the single-file story build.
export default defineConfig({ base: './', build: { outDir: 'qa/lab-dist' } });
