import { defineConfig } from 'vite';
// base './' keeps every asset path relative, so the build works under any GitHub Pages sub-path.
export default defineConfig({ base: './', build: { target: 'es2022', outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 }, worker: { format: 'es' } });
