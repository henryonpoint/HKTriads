import { defineConfig } from 'vite';
// base './' keeps every asset path relative, so the build works from any GitHub Pages sub-path.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 }, server: { port: 5173, strictPort: true } });
