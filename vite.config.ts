import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// base './' => rutas relativas: el mismo build funciona en Vercel (raíz)
// y en GitHub Pages (https://usuario.github.io/CotizAlum/).
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
  },
});
