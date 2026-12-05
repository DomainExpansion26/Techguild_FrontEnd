// [TechGuild Update: 30-09-2026] Single upfront CSS bundle (cssCodeSplit:false) so post-login navigation never refetches styles (no visual change).
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import svgr from 'vite-plugin-svgr'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Universal SPA fallback plugin: generates 404.html from index.html on build
// Enables client-side routing on any static host (GitHub Pages, Netlify, Render, Vercel, S3, etc.)
// without requiring host-specific configuration files.
const universalSpaFallbackPlugin = () => ({
  name: 'universal-spa-fallback',
  closeBundle() {
    const distDir = path.resolve(__dirname, 'dist')
    const indexPath = path.join(distDir, 'index.html')
    const fallbackPath = path.join(distDir, '404.html')
    if (fs.existsSync(indexPath)) {
      fs.copyFileSync(indexPath, fallbackPath)
    }
  },
})

const createProxyRoute = (backendTarget) => ({
  target: backendTarget,
  changeOrigin: true,
  secure: false,
  bypass: (req) => {
    // If the browser is requesting an HTML page (SPA navigation), bypass proxy and serve index.html
    if (req.headers.accept && req.headers.accept.includes('text/html')) {
      return '/index.html';
    }
  },
  headers: {
    origin: backendTarget,
    referer: backendTarget,
  },
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.setHeader('origin', backendTarget);
      proxyReq.setHeader('referer', backendTarget);
    });
  },
});

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, '');
  const backendTarget =
    env.VITE_API_BASE_URL ||
    env.VITE_API_URL ||
    env.NEXT_PUBLIC_API_URL ||
    'https://techguild-backend.onrender.com';

  return {
    plugins: [react(), svgr(), universalSpaFallbackPlugin()],
    resolve: {
      alias: [
        { find: '@/services', replacement: path.resolve(__dirname, './src/services') },
        { find: '@/Services', replacement: path.resolve(__dirname, './src/services') },
        { find: '@/components', replacement: path.resolve(__dirname, './src/Components') },
        { find: '@/Components', replacement: path.resolve(__dirname, './src/Components') },
        { find: '@', replacement: path.resolve(__dirname, './src') },
      ],
    },
    server: {
      proxy: {
        '/auth': createProxyRoute(backendTarget),
        '/v1': createProxyRoute(backendTarget),
        '/contracts': createProxyRoute(backendTarget),
        '/milestones': createProxyRoute(backendTarget),
        '/oauth': createProxyRoute(backendTarget),
      },
    },
    build: {
      // Single CSS bundle: every lazy route currently ships its own CSS chunk,
      // so navigating after sign-in flashes unstyled HTML until that chunk
      // arrives. One upfront stylesheet removes the per-page CSS waterfall.
      cssCodeSplit: false,
      assetsInlineLimit: 4096,
      chunkSizeWarningLimit: 1000,
    },
  };
});
