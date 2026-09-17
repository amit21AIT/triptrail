import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const cartoKey = env.CARTO_API_KEY || env.VITE_CARTO_API_KEY || process.env.CARTO_API_KEY || process.env.VITE_CARTO_API_KEY || '';

  return {
    plugins: [react()],
    // Do not expose the legacy VITE_GROQ_API_KEY still present in some local env files.
    envPrefix: ['VITE_API_URL', 'VITE_CARTO_API_KEY', 'VITE_GOOGLE_CLIENT_ID'],
    define: {
      'import.meta.env.VITE_CARTO_API_KEY': JSON.stringify(cartoKey)
    }
  };
});
