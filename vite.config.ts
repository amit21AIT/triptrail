import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['CARTO_API_KEY', 'VITE_CARTO_API_KEY']);
  return {
    plugins: [react()],
    envPrefix: ['VITE_API_URL', 'VITE_GOOGLE_CLIENT_ID'],
    define: {
      // Only the public basemap key belongs in browser tile requests.
      'import.meta.env.VITE_CARTO_API_KEY': JSON.stringify(
        env.CARTO_API_KEY?.trim() || env.VITE_CARTO_API_KEY?.trim() || ''
      )
    }
  };
});
