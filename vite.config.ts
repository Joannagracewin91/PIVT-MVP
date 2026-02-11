import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: '/',
  server: {
    host: "0.0.0.0",
    port: 5000,
    allowedHosts: true,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Aggressive chunk splitting for minimal initial bundle
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Core React - always needed, cached well
          if (id.includes('node_modules/react/') || 
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router')) {
            return 'vendor-react';
          }
          
          // UI Components - load when UI renders
          if (id.includes('@radix-ui') || 
              id.includes('class-variance-authority') ||
              id.includes('tailwind-merge') ||
              id.includes('clsx')) {
            return 'vendor-ui';
          }
          
          // Charts - only for visualization pages
          if (id.includes('recharts') || 
              id.includes('chart.js') ||
              id.includes('d3-')) {
            return 'vendor-charts';
          }
          
          // Animation - only when needed
          if (id.includes('framer-motion')) {
            return 'vendor-motion';
          }
          
          // Icons - separate chunk
          if (id.includes('lucide-react')) {
            return 'vendor-icons';
          }
          
          // Utilities
          if (id.includes('date-fns') || 
              id.includes('zustand') ||
              id.includes('lodash')) {
            return 'vendor-utils';
          }
          
          // Form handling
          if (id.includes('react-hook-form') || 
              id.includes('@hookform') ||
              id.includes('zod')) {
            return 'vendor-forms';
          }
          
          // Tanstack/React Query
          if (id.includes('@tanstack')) {
            return 'vendor-query';
          }
          
          // Sentry - separate chunk (heavy)
          if (id.includes('@sentry')) {
            return 'vendor-sentry';
          }
          
          // PDF/Document processing
          if (id.includes('pdfjs') || id.includes('pdf-lib') || id.includes('jspdf')) {
            return 'vendor-pdf';
          }
          
          // Markdown/Editor
          if (id.includes('marked') || id.includes('highlight') || id.includes('prism')) {
            return 'vendor-editor';
          }
          
          // Sonner/Toast
          if (id.includes('sonner') || id.includes('toast')) {
            return 'vendor-toast';
          }
          
          // Next-themes
          if (id.includes('next-themes')) {
            return 'vendor-themes';
          }
          
          // All other node_modules - split by first package name
          if (id.includes('node_modules')) {
            const parts = id.split('node_modules/');
            if (parts.length > 1) {
              const pkgPath = parts[1].split('/');
              const pkgName = pkgPath[0].startsWith('@') 
                ? `${pkgPath[0]}_${pkgPath[1]}` 
                : pkgPath[0];
              // Group smaller packages together
              return `vendor-${pkgName.replace(/[^a-zA-Z0-9]/g, '_')}`;
            }
            return 'vendor-misc';
          }
        },
      },
    },
    // Lower chunk size warning to catch issues early
    chunkSizeWarningLimit: 500,
    // Enable source maps for production debugging
    sourcemap: mode === 'development',
    // Minification settings
    minify: 'esbuild',
    target: 'es2020',
    // CSS code splitting
    cssCodeSplit: true,
  },
  // Optimize dependencies
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
    ],
    // Exclude heavy deps from pre-bundling to allow better splitting
    exclude: [
      'recharts',
      'framer-motion',
    ],
  },
}));
