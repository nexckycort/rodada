import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://rodada.nyv.app',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'always' },
})
