import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function resolvePyqChunkName(moduleId: string): string | null {
  const normalized = moduleId.replace(/\\/g, '/');
  if (!normalized.includes('/src/data/pyqs/')) return null;

  const classMatch = normalized.match(/class(9|10|11|12)(?:_|\/)/);
  if (!classMatch) return null;
  const cls = classMatch[1];

  if (normalized.includes('/science/') || normalized.includes(`class${cls}_sci`)) return `pyq-c${cls}-science`;
  if (normalized.includes('/math/') || normalized.includes(`class${cls}_math`)) return `pyq-c${cls}-math`;
  if (normalized.includes('/sst/') || normalized.includes(`class${cls}_sst`)) return `pyq-c${cls}-sst`;
  if (normalized.includes('/english/') || normalized.includes(`class${cls}_eng`)) return `pyq-c${cls}-english`;
  if (normalized.includes('/hindi/') || normalized.includes(`class${cls}_hindi`)) return `pyq-c${cls}-hindi`;
  if (normalized.includes('/physics/') || normalized.includes(`class${cls}_phy`)) return `pyq-c${cls}-physics`;
  if (normalized.includes('/chemistry/') || normalized.includes(`class${cls}_chem`)) return `pyq-c${cls}-chemistry`;
  if (normalized.includes('/biology/') || normalized.includes(`class${cls}_bio`)) return `pyq-c${cls}-biology`;
  return null;
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 25,
            },
            {
              name: 'vendor-motion',
              test: /[\\/]node_modules[\\/]framer-motion[\\/]/,
              priority: 24,
            },
            {
              name: 'vendor-charts',
              test: /[\\/]node_modules[\\/](recharts|d3-|victory-vendor)[\\/]/,
              priority: 23,
            },
            {
              name: 'vendor-markdown',
              test: /[\\/]node_modules[\\/](react-markdown|remark-|rehype-|unified|mdast-|hast-|micromark|unist-|vfile)[\\/]/,
              priority: 22,
            },
            {
              name: 'vendor-ui',
              test: /[\\/]node_modules[\\/](@radix-ui|lucide-react|cmdk|sonner|class-variance-authority|clsx|tailwind-merge)[\\/]/,
              priority: 21,
            },
            {
              name: 'vendor-query',
              test: /[\\/]node_modules[\\/](@tanstack[\\/]react-query|axios|zod|date-fns|react-hook-form)[\\/]/,
              priority: 20,
            },
            {
              name: resolvePyqChunkName,
              priority: 15,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        secure: false,
      }
    }
  }
});
