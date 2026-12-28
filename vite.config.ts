import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Custom SW so we can layer Workbox runtime caching + the SPA app-shell
      // navigation fallback PLUS our own push event handlers in one file.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon-32.png', 'favicon-16.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Catalog by Cyrus',
        short_name: 'Catalog',
        description: 'Discover Amazing Products Brought to you By Cyrus',
        theme_color: '#0f0a05',
        background_color: '#0f0a05',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
      devOptions: {
        enabled: false
      }
    })
  ],
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter(dep => !dep.includes('/motion-'))
      },
    },
    rolldownOptions: {
      output: {
        // Vendor chunks. includeDependenciesRecursively must stay false: when it
        // was on (the manualChunks default) the charts group pulled React and
        // friends into itself, so every shopper page downloaded the 520 KB
        // charting library that only the admin dashboard uses.
        // There is deliberately no catch-all "vendor" or icon group: those put
        // every icon the whole site uses (admin pages included) into one file
        // that every shopper downloaded. Without them each page carries only
        // its own icons, cutting the home page's code by about a third.
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: 'react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-is|use-sync-external-store)[\\/]/, priority: 100 },
            { name: 'supabase', test: /[\\/]node_modules[\\/]@supabase[\\/]/, priority: 90 },
            { name: 'react-query', test: /[\\/]node_modules[\\/]@tanstack[\\/]/, priority: 90 },
            { name: 'router', test: /[\\/]node_modules[\\/](react-router|react-router-dom|@remix-run)[\\/]/, priority: 90 },
            { name: 'motion', test: /[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/, priority: 90 },
            { name: 'charts', test: /[\\/]node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|@reduxjs|redux|react-redux|reselect|immer|es-toolkit|decimal\.js-light)[\\/]/, priority: 80 },
            { name: 'quill', test: /[\\/]node_modules[\\/](react-quill|quill|parchment)[\\/]/, priority: 80 },
          ],
        },
      },
    },
  },
})

