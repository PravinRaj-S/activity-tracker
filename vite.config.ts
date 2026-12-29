import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base path matches the GitHub Pages URL: https://pravinraj-s.github.io/activity-tracker/
export default defineConfig({
  base: '/activity-tracker/',
  plugins: [react()],
});
