
// [TechGuild Update: 30-09-2026] Single upfront CSS bundle (cssCodeSplit:false) so post-login navigation never refetches styles (no visual change).
// [TechGuild Update: 07-12-2026] Fix Google/GitHub OAuth redirects by disabling SPA HTML bypass for /oauth proxy routes.

import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import process from 'node:process'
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

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const BACKEND_TARGET = (
    env.VITE_API_BASE_URL ||
    env.VITE_API_URL ||
    'https://techguild-backend.onrender.com'
  ).replace(/\/+$/, '')

  const createProxyRoute = ({ bypassHtml = true } = {}) => ({
    target: BACKEND_TARGET,
    changeOrigin: true,
    secure: false,

    // Keep SPA fallback for normal API routes.
    // OAuth must reach the backend even when the browser requests text/html.
    ...(bypassHtml && {
      bypass: (req) => {
        if (
          req.headers.accept &&
          req.headers.accept.includes('text/html')
        ) {
          return '/index.html'
        }
      },
    }),

    headers: {
      origin: BACKEND_TARGET,
      referer: BACKEND_TARGET,
    },

    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('origin', BACKEND_TARGET)
        proxyReq.setHeader('referer', BACKEND_TARGET)
      })
    },
  })

  return {
    plugins: [react(), svgr(), universalSpaFallbackPlugin()],

    resolve: {
      alias: [
        {
          find: '@/services',
          replacement: path.resolve(__dirname, './src/services'),
        },
        {
          find: '@/Services',
          replacement: path.resolve(__dirname, './src/services'),
        },
        {
          find: '@/components',
          replacement: path.resolve(__dirname, './src/Components'),
        },
        {
          find: '@/Components',
          replacement: path.resolve(__dirname, './src/Components'),
        },
        {
          find: '@',
          replacement: path.resolve(__dirname, './src'),
        },
      ],
    },

    server: {
      proxy: {
        '/auth': createProxyRoute(),
        '/api': createProxyRoute(),
        '/v1': createProxyRoute(),
        '/contracts': createProxyRoute(),
        '/milestones': createProxyRoute(),

        // OAuth redirects must be forwarded directly to the backend.
        '/oauth': createProxyRoute({ bypassHtml: false }),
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
  }
})
