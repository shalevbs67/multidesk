import { cpSync } from 'node:fs';
import { defineConfig } from 'vite';
/** `vite build` makes a standalone dist/. `vite build --mode pages` makes play/, a light build committed for GitHub Pages that reads the art from ../public instead of duplicating it. */
export default defineConfig(({ mode }) => {
  const pages = mode === 'pages';
  return {
    // every path stays relative, so the build works under any sub-path
    base: './', define: { __ART__: JSON.stringify(pages ? '../public/' : './') }, worker: { format: 'es' as const },
    build: { target: 'es2022', outDir: pages ? 'play' : 'dist', emptyOutDir: true, copyPublicDir: !pages, assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 },
    plugins: pages ? [{ name: 'pages-shell', closeBundle() { for (const f of ['sw.js', 'manifest.webmanifest', 'icons']) cpSync(`public/${f}`, `play/${f}`, { recursive: true }); } }] : [],
    test: { include: ['tests/unit/**/*.test.ts'] },
  };
});
