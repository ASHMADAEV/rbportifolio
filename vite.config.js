import { defineConfig } from 'vite';
import { secoes } from './build/secoes.js';

export default defineConfig({
  plugins: [secoes()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
