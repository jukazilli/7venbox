import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://tic.satortenet.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [react()],
  build: {
    format: 'directory',
  },
});
