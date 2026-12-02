import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  envPrefix: ['VITE_API_URL', 'VITE_GOOGLE_CLIENT_ID'],
});
