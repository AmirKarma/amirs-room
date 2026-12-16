import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { isPublishableSupabaseKey } from './src/features/memories/supabaseKey.ts';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { VITE_SUPABASE_PUBLISHABLE_KEY: key } = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_');
  if (key && !isPublishableSupabaseKey(key)) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY must be a Supabase publishable or legacy anon key.');
  }
  return {
    base: "./",
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three/')) return 'vendor-three';
            if (id.includes('node_modules/@supabase/')) return 'vendor-supabase';
          },
        },
      },
    },
    server: {
      proxy: {
        '/api/letterboxd-rss': {
          target: 'https://letterboxd.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/letterboxd-rss/, ''),
        },
      },
    },
  };
});
