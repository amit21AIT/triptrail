import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const cartoKey = env.CARTO_API_KEY || env.VITE_CARTO_API_KEY || process.env.CARTO_API_KEY || process.env.VITE_CARTO_API_KEY || '';
  const groqKey = env.GROQ_API_KEY || env.VITE_GROQ_API_KEY || process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY || '';

  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_CARTO_API_KEY': JSON.stringify(cartoKey),
      'import.meta.env.VITE_GROQ_API_KEY': JSON.stringify(groqKey)
    }
  };
});
