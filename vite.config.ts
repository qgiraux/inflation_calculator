import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Chemins relatifs : le site marche sous github.io/<repo>/ comme sur un domaine propre.
export default defineConfig({ base: './', plugins: [react()] });
