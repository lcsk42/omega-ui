import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import path from 'node:path';

// https://vite.dev/config/
export default defineConfig({
  // 前端统一部署在 /omega-ui/ 前缀下，兼容 80 端口已有 Nginx 配置
  base: '/omega-ui/',
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    // 开发时由 Nginx 监听 3000 统一转发，Vite 仅作为内网开发服务器
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    allowedHosts: ['localhost', '127.0.0.1'],
    hmr: {
      clientPort: 3000,
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules\/(react|react-dom|react-router|scheduler)\//,
            },
            {
              name: 'data-vendor',
              test: /node_modules\/(@tanstack|axios|zustand|react-hook-form|zod|@hookform)\//,
            },
            {
              name: 'ui-vendor',
              test: /node_modules\/(@base-ui|@floating-ui|lucide-react|class-variance-authority|cn)\//,
            },
          ],
        },
      },
    },
  },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
});
