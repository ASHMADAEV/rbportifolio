import { defineConfig } from 'vite';
import { secoes } from './build/secoes.js';

export default defineConfig({
  plugins: [secoes()],
  build: { rolldownOptions: { input: ['index.html', 'fr/index.html', 'pt/index.html'] }, target: 'es2022', assetsInlineLimit: 0 },
});
