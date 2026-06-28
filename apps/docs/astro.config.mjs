import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import vue from '@astrojs/vue'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  integrations: [react(), vue()],
  vite: {
    resolve: {
      alias: {
        'web-responsive': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
      },
    },
  },
})
