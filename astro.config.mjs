// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// 部署到自定义域名后，请同步修改下方的 site 与 src/config/site.ts 中的 SITE.url
export default defineConfig({
  output: 'static',
  site: 'https://digital-garden-demo01.pages.dev',
  integrations: [react(), mdx(), sitemap()],
  build: {
    inlineStylesheets: 'always',
  },
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-dimmed',
      },
      defaultColor: false,
    },
  },
});
