import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './src/app',
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --strictPort', port: 4173 },
});
