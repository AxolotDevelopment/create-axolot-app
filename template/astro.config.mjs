// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import axolot from '@axolot-ai/sdk';

// https://astro.build/config
export default defineConfig({
  integrations: [axolot()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@axolot/sdk': '@axolot-ai/sdk'
      }
    },
    ssr: {
      noExternal: ['@axolot-ai/sdk']
    }
  }
});