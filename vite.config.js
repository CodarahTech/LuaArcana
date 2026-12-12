import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { SITE_URL } from './site.config.js';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'lua-arcana-site-url',
      transformIndexHtml(html) {
        return html.replaceAll('%SITE_URL%', SITE_URL);
      },
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
        });
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}/</loc></url>\n</urlset>\n`,
        });
      },
    },
    {
      name: 'lua-arcana-dev-render',
      apply: 'serve',
      transformIndexHtml: {
        order: 'post',
        async handler(html, { server }) {
          const { render } = await server.ssrLoadModule('/src/app/entry-server.tsx');
          return html.replace('<!--app-html-->', () => render());
        },
      },
    },
  ],
  build: { manifest: true },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
});
