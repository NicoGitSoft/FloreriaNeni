// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  vite: {
    define: { "import.meta.env.NENI_VITRINA": JSON.stringify(process.env.NENI_VITRINA === "true") }
  },
  integrations: [react()]
});
