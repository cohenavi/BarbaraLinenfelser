import { defineConfig } from 'vite';

export default defineConfig({
  // Use relative asset paths so the static dist/ output works on GitHub Pages,
  // Netlify, Cloudflare Pages, or any subpath without extra configuration.
  base: './',
  // Explicitly include .jfif so Vite bundles Main Photo.jfif and any .jfif gallery images.
  assetsInclude: ['**/*.jfif', '**/*.JFIF'],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
