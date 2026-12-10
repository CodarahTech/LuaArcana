import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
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
